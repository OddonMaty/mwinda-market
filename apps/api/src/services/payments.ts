import type { Db } from '../db/client.js';
import { AppError } from '../errors.js';
import { newId } from '../lib/crypto.js';
import { decimal, type Saspay } from './saspay.js';

interface OrderForPay { id: string; number: string; status: string; payment_method: string; payment_status: string; subtotal_usd: string; email: string | null; phone: string | null; first_name: string; last_name: string; shipping_phone: string }

/** Encaissement des commandes Mobile Money : session hébergée SaaSpay, puis passage à « payée » uniquement après vérification auprès de l'agrégateur. */
export class PaymentService {
  constructor(private db: Db, private saspay: Saspay, private webUrl: string) {}
  get enabled() { return this.saspay.enabled; }

  private async order(number: string, userId?: string) {
    const o = (await this.db.query<OrderForPay>(
      `SELECT o.id, o.number, o.status, o.payment_method, o.payment_status, o.subtotal_usd, o.shipping_phone, u.email, u.phone, u.first_name, u.last_name
         FROM orders o JOIN users u ON u.id = o.user_id WHERE o.number = $1 AND ($2::text IS NULL OR o.user_id = $2)`, [number, userId ?? null]))[0];
    if (!o) throw new AppError(404, 'not_found', 'Commande introuvable.');
    return o;
  }

  /** Crée (ou recrée) la page de paiement d'une commande Mobile Money non payée. */
  async startCheckout(number: string, userId: string): Promise<{ checkoutUrl: string }> {
    if (!this.enabled) throw new AppError(503, 'payment_unavailable', 'Le paiement en ligne n’est pas encore disponible.');
    const o = await this.order(number, userId);
    if (o.payment_method !== 'mobile_money') throw new AppError(409, 'not_mobile_money', 'Cette commande se paie à la livraison.');
    if (o.payment_status === 'paid') throw new AppError(409, 'already_paid', 'Cette commande est déjà payée.');
    if (o.status === 'cancelled') throw new AppError(409, 'order_cancelled', 'Cette commande est annulée.');
    const cfg = this.saspay.cfg;
    const amount = decimal(Number(o.subtotal_usd) * cfg.usdRate);
    const s = await this.saspay.createCheckout({
      amount, currency: cfg.currency, country: cfg.country, email: o.email ?? `commande-${o.number.toLowerCase()}@mwindamarket.com`,
      name: `${o.first_name} ${o.last_name}`.trim() || 'Client', phone: o.phone ?? o.shipping_phone, description: `Commande ${o.number} — Mwinda Market`,
      returnUrl: `${this.webUrl}/compte?paiement=${encodeURIComponent(o.number)}`, metadata: { order: o.number },
    });
    await this.db.query('INSERT INTO payments(id, order_id, session_id, checkout_url, amount, currency) VALUES ($1,$2,$3,$4,$5,$6)', [newId(), o.id, s.id, s.checkout_url, amount, cfg.currency]);
    return { checkoutUrl: s.checkout_url };
  }

  /** Interroge SaaSpay pour chaque session en attente de la commande ; renvoie l'état de paiement à jour. */
  async reconcileOrder(number: string, userId?: string): Promise<{ paymentStatus: string }> {
    const o = await this.order(number, userId);
    if (o.payment_status !== 'paid' && this.enabled) {
      for (const p of await this.db.query<{ id: string; session_id: string; amount: string; currency: string }>("SELECT id, session_id, amount, currency FROM payments WHERE order_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 5", [o.id])) await this.settle(o.id, p);
    }
    return { paymentStatus: (await this.order(number, userId)).payment_status };
  }

  /** Après un webhook signé : revérifie les sessions encore en attente (récentes). */
  async reconcilePending(limit = 50): Promise<number> {
    if (!this.enabled) return 0;
    const rows = await this.db.query<{ id: string; order_id: string; session_id: string; amount: string; currency: string }>("SELECT id, order_id, session_id, amount, currency FROM payments WHERE status = 'pending' AND created_at > now() - interval '3 days' ORDER BY created_at DESC LIMIT $1", [limit]);
    let paid = 0;
    for (const p of rows) { try { if (await this.settle(p.order_id, p)) paid++; } catch { /* une session en erreur ne bloque pas les autres */ } }
    return paid;
  }

  /** Vrai si cette session vient de faire passer la commande à « payée » (une seule fois, même si l'événement est livré plusieurs fois). */
  private async settle(orderId: string, p: { id: string; session_id: string; amount: string; currency: string }): Promise<boolean> {
    const st = await this.saspay.checkoutStatus(p.session_id);
    if (st.status === 'EXPIRED' || st.status === 'CANCELLED') { await this.db.query("UPDATE payments SET status = $2 WHERE id = $1 AND status = 'pending'", [p.id, st.status.toLowerCase()]); return false; }
    if (st.status !== 'PAID' || st.transaction_status !== 'SUCCESS' || !st.transaction_id) return false;
    const tx = await this.saspay.verifyPayment(st.transaction_id); // statut réel auprès de la passerelle : seul SUCCESS compte
    if (tx.status !== 'SUCCESS') return false;
    if (tx.currency !== p.currency || Math.abs(Number(tx.requested_amount) - Number(p.amount)) > 0.005) {
      await this.db.query("UPDATE payments SET status = 'review', transaction_id = $2 WHERE id = $1 AND status = 'pending'", [p.id, tx.id]); // montant ou devise inattendus : contrôle humain
      return false;
    }
    return this.db.transaction(async (t) => {
      const u = await t.query("UPDATE payments SET status = 'paid', transaction_id = $2, charged = $3, net_amount = $4, paid_at = now() WHERE id = $1 AND status = 'pending' RETURNING id", [p.id, tx.id, tx.debited_amount, tx.net_amount]);
      if (!u[0]) return false;
      const live = await t.query("SELECT 1 FROM orders WHERE id = $1 AND status <> 'cancelled'", [orderId]);
      if (!live[0]) { await t.query("UPDATE payments SET status = 'review' WHERE id = $1", [p.id]); return false; } // payée après annulation : à rembourser
      const o = await t.query("UPDATE orders SET payment_status = 'paid', paid_at = now(), payment_ref = $2 WHERE id = $1 AND payment_status = 'unpaid' RETURNING id", [orderId, tx.reference || tx.id]);
      return !!o[0];
    });
  }
}
