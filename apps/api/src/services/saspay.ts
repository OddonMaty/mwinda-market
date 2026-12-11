import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../errors.js';

export interface SaspayConfig { apiKey?: string; webhookSecret?: string; currency: string; country?: string; usdRate: number }
export interface CheckoutInput { amount: string; currency: string; country?: string; email: string; name: string; phone?: string; description: string; returnUrl: string; metadata: Record<string, string> }
export interface CheckoutSession { id: string; checkout_url: string; status: string }
export interface CheckoutStatus { id: string; status: string; transaction_id: string | null; transaction_status: string | null }
export interface PaymentTx { id: string; reference: string; status: string; currency: string; requested_amount: string; debited_amount: string; net_amount: string }

const LIVE = 'https://api.saspay.me/api/v1';
const SANDBOX = 'https://sandbox-api.saspay.me/api/v1';
const MAX_AGE_S = 300;

/** Montant décimal en chaîne (« 2500.00 ») : jamais de flottant envoyé à l'API. */
export const decimal = (n: number): string => (Math.round(n * 100) / 100).toFixed(2);

/** Signature d'un webhook : HMAC-SHA256 hexadécimal de « timestamp.corps brut », horodatage de moins de 5 minutes. */
export function verifyWebhook(raw: Buffer, signature: string | undefined, timestamp: string | undefined, secret: string, nowMs = Date.now()): boolean {
  if (!signature || !timestamp || !/^[0-9]{9,12}$/.test(timestamp)) return false;
  if (Math.abs(Math.floor(nowMs / 1000) - Number(timestamp)) > MAX_AGE_S) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(raw).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Client SaaSpay : toutes les requêtes partent du serveur, la clé ne quitte jamais l'environnement. */
export class Saspay {
  constructor(readonly cfg: SaspayConfig, private fetchFn: typeof fetch = fetch) {}
  get enabled(): boolean { return !!this.cfg.apiKey && !!this.cfg.webhookSecret; }
  private get base(): string { return this.cfg.apiKey?.startsWith('sk_test_') ? SANDBOX : LIVE; }

  private async call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    if (!this.cfg.apiKey) throw new AppError(503, 'payment_unavailable', 'Le paiement en ligne n’est pas encore disponible.');
    let res: Response;
    try {
      res = await this.fetchFn(`${this.base}${path}`, {
        method, headers: { authorization: `Bearer ${this.cfg.apiKey}`, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(15_000),
      });
    } catch { throw new AppError(502, 'payment_provider_unreachable', 'Le service de paiement ne répond pas, réessayez.'); }
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const err = (json.error && typeof json.error === 'object' ? json.error : {}) as Record<string, unknown>;
    if (!res.ok || json.success === false) {
      const code = typeof err.code === 'string' ? err.code : typeof json.code === 'string' ? json.code : `http_${res.status}`;
      const msg = typeof err.message === 'string' ? err.message : '';
      throw new AppError(res.status === 429 ? 503 : 502, 'payment_provider_error', `Paiement refusé par le service (${code}${msg ? ` : ${msg}` : ''}).`);
    }
    // Les réponses réelles sont enveloppées dans { success, data } ; on accepte aussi un corps brut.
    const data = json.success === true && json.data && typeof json.data === 'object' ? json.data : json;
    return data as T;
  }

  createCheckout(i: CheckoutInput) {
    return this.call<CheckoutSession>('POST', '/checkout-sessions/', {
      amount: i.amount, currency: i.currency, ...(i.country ? { country: i.country } : {}), description: i.description,
      customer_email: i.email, customer_name: i.name, ...(i.phone ? { customer_phone: i.phone } : {}), return_url: i.returnUrl, metadata: i.metadata,
    });
  }
  checkoutStatus(id: string) { return this.call<CheckoutStatus>('GET', `/checkout-sessions/${encodeURIComponent(id)}/status/`); }
  verifyPayment(id: string) { return this.call<PaymentTx>('GET', `/payments/${encodeURIComponent(id)}/verify/`); }
}
