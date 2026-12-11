import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';
import { createPgliteDb, type Db } from './db/client.js';
import { migrate } from './db/migrate.js';
import { MemoryMailer } from './mail/mailer.js';
import { MemoryRateLimiter } from './lib/ratelimit.js';
import { verifyWebhook, decimal } from './services/saspay.js';

const ORIGIN = 'http://localhost:3000';
const PWD = 'Un-bon-mot-de-passe-42';
const SECRET = 'whsec_test_secret';
let app: FastifyInstance; let db: Db; let seq = 0;

/** Faux SaaSpay : sessions de paiement en mémoire. */
const sessions = new Map<string, { status: string; amount: string; currency: string; txStatus: string | null; reqAmount: string }>();
const calls: { method: string; url: string; auth: string | null; body: Record<string, unknown> | null }[] = [];
const fakeFetch = (async (url: string, init: RequestInit = {}) => {
  const u = String(url);
  const body = init.body ? JSON.parse(String(init.body)) as Record<string, unknown> : null;
  calls.push({ method: String(init.method), url: u, auth: (init.headers as Record<string, string>).authorization ?? null, body });
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(status < 400 ? { success: true, data: o, code: status } : { success: false, error: { message: 'introuvable', code: 'not_found' }, code: status }), { status, headers: { 'content-type': 'application/json' } });
  if (u.endsWith('/checkout-sessions/') && init.method === 'POST') {
    const id = `sess-${sessions.size + 1}`;
    sessions.set(id, { status: 'PENDING', amount: String(body!.amount), currency: String(body!.currency), txStatus: null, reqAmount: String(body!.amount) });
    return json({ id, checkout_url: `https://pay.saspay.me/checkout/${id}`, status: 'PENDING' }, 201);
  }
  const st = /\/checkout-sessions\/([^/]+)\/status\/$/.exec(u);
  if (st) { const s = sessions.get(st[1]!); return s ? json({ id: st[1], status: s.status, transaction_id: s.txStatus ? `tx-${st[1]}` : null, transaction_status: s.txStatus }) : json({}, 404); }
  const vf = /\/payments\/tx-([^/]+)\/verify\/$/.exec(u);
  if (vf) { const s = sessions.get(vf[1]!)!; return json({ id: `tx-${vf[1]}`, reference: `TXN-${vf[1]}`, status: s.txStatus, currency: s.currency, requested_amount: s.reqAmount, debited_amount: s.reqAmount, net_amount: s.reqAmount }); }
  return json({}, 404);
}) as unknown as typeof fetch;

async function call(method: 'GET' | 'POST' | 'PATCH', url: string, opts: { body?: unknown; cookie?: string } = {}) {
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.cookie = opts.cookie;
  if (method !== 'GET' && opts.cookie) headers.origin = ORIGIN;
  const res = await app.inject({ method, url: `/v1${url}`, headers, payload: opts.body as object | undefined, remoteAddress: `10.6.0.${(seq % 250) + 1}` });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test
  return { status: res.statusCode, json: (res.body ? JSON.parse(res.body) : {}) as Record<string, any>, cookies: res.cookies };
}
async function user() {
  const email = `sp${++seq}@example.com`;
  await call('POST', '/auth/register', { body: { email, password: PWD, firstName: 'Ada', lastName: 'L', phone: '+243907261113', countryCode: 'CD' } });
  const r = await call('POST', '/auth/login', { body: { identifier: email, password: PWD, client: 'web' } });
  return `stm_session=${r.cookies.find((c) => c.name === 'stm_session')!.value}`;
}
function webhook(event: string, opts: { secret?: string; ts?: number; tamper?: boolean } = {}) {
  const raw = JSON.stringify({ event, data: { id: 'x' } });
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', opts.secret ?? SECRET).update(`${ts}.${raw}`).digest('hex');
  return app.inject({ method: 'POST', url: '/v1/webhooks/saspay', headers: { 'content-type': 'application/json', 'x-webhook-signature': sig, 'x-webhook-timestamp': ts }, payload: opts.tamper ? raw.replace('x', 'y') : raw });
}
const P = { name: 'Radio', description: 'Une radio.', priceUsd: 25, department: 'electronique', category: 'Audio', colors: [], sizes: [], inStock: true, images: [] };
const SHIP = { shippingPhone: '+243907261113', shippingCity: 'Bukavu', shippingAddress: 'Avenue du Lac', paymentMethod: 'mobile_money', paymentProvider: 'M-Pesa', paymentPhone: '+243812345678' };

describe('Encaissement SaaSpay', () => {
  before(async () => {
    db = createPgliteDb(new PGlite());
    await migrate(db, fileURLToPath(new URL('../migrations', import.meta.url)));
    app = await buildApp({ NODE_ENV: 'test', PORT: 4006, HOST: '127.0.0.1', WEB_ORIGIN: ORIGIN, DATABASE_URL: 'unused', API_SECRET: 'test_secret_must_be_at_least_16_chars', MAIL_FROM: 'test@x',
      SASPAY_API_KEY: 'sk_test_abc', SASPAY_WEBHOOK_SECRET: SECRET, SASPAY_CURRENCY: 'XAF', SASPAY_COUNTRY: 'CM', SASPAY_USD_RATE: 600 },
    { db, mailer: new MemoryMailer(), limiter: new MemoryRateLimiter(() => Date.now()), fetch: fakeFetch });
  });
  after(async () => { await app.close(); await db.close(); });

  it('signature : corps brut, horodatage et secret', () => {
    const raw = Buffer.from('{"event":"transaction.success"}');
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = createHmac('sha256', 's').update(`${ts}.`).update(raw).digest('hex');
    assert.equal(verifyWebhook(raw, sig, ts, 's'), true);
    assert.equal(verifyWebhook(raw, sig, ts, 'autre'), false);
    assert.equal(verifyWebhook(Buffer.from('{"event":"x"}'), sig, ts, 's'), false);
    assert.equal(verifyWebhook(raw, sig, String(Number(ts) - 301), 's'), false);
    assert.equal(verifyWebhook(raw, undefined, ts, 's'), false);
    assert.equal(decimal(0.1 + 0.2), '0.30');
  });

  async function newOrder() {
    const seller = await user();
    await call('POST', '/seller/shop', { cookie: seller, body: { name: `Boutique Pay ${++seq}` } });
    const shop = (await call('GET', '/seller/shop', { cookie: seller })).json.shop;
    await db.query("UPDATE shops SET status = 'active' WHERE id = $1", [shop.id]);
    const pid = (await call('POST', '/seller/products', { cookie: seller, body: P })).json.id as number;
    const buyer = await user();
    const r = await call('POST', '/orders', { cookie: buyer, body: { items: [{ id: pid, quantity: 2 }], ...SHIP } });
    return { seller, buyer, number: r.json.order.number as string, checkoutUrl: r.json.order.checkoutUrl as string | null };
  }

  it('commande : page de paiement créée (montant en texte, devise locale), payée seulement après vérification, une seule fois', async () => {
    const { seller, buyer, number, checkoutUrl } = await newOrder();
    assert.match(checkoutUrl!, /^https:\/\/pay\.saspay\.me\/checkout\/sess-/);
    const create = calls.filter((c) => c.url.endsWith('/checkout-sessions/') && (c.body?.metadata as { order?: string })?.order === number)[0]!;
    assert.match(create.url, /^https:\/\/sandbox-api\.saspay\.me/); // clé sk_test → bac à sable
    assert.equal(create.auth, 'Bearer sk_test_abc');
    assert.deepEqual([create.body!.amount, create.body!.currency, create.body!.country], ['30000.00', 'XAF', 'CM']); // 50 $ × 600
    assert.match(String(create.body!.return_url), new RegExp(`/compte\\?paiement=${number}$`));
    // pas encore payé : rien ne bouge, la boutique ne peut pas confirmer
    assert.equal((await call('GET', `/orders/${number}/payment`, { cookie: buyer })).json.paymentStatus, 'unpaid');
    assert.equal((await call('POST', `/seller/orders/${number}/confirm`, { cookie: seller })).status, 409);
    // le client paie chez l'opérateur ; webhook sans signature valide → rien
    const sid = checkoutUrl!.split('/').pop()!;
    Object.assign(sessions.get(sid)!, { status: 'PAID', txStatus: 'SUCCESS' });
    assert.equal((await webhook('transaction.success', { secret: 'faux' })).statusCode, 401);
    assert.equal((await webhook('transaction.success', { tamper: true })).statusCode, 401);
    assert.equal((await webhook('transaction.success', { ts: Math.floor(Date.now() / 1000) - 600 })).statusCode, 401);
    assert.equal((await db.query<{ payment_status: string }>('SELECT payment_status FROM orders WHERE number = $1', [number]))[0]!.payment_status, 'unpaid');
    // signature valide → vérifié auprès de SaaSpay, puis payé
    assert.equal((await webhook('transaction.success')).statusCode, 200);
    assert.equal((await webhook('transaction.success')).statusCode, 200); // livré deux fois : sans effet de plus
    const o = (await db.query<{ payment_status: string; payment_ref: string }>('SELECT payment_status, payment_ref FROM orders WHERE number = $1', [number]))[0]!;
    assert.deepEqual([o.payment_status, o.payment_ref], ['paid', `TXN-${sid}`]);
    assert.equal((await db.query('SELECT 1 FROM payments WHERE status = \'paid\' AND order_id = (SELECT id FROM orders WHERE number = $1)', [number])).length, 1);
    assert.equal((await call('POST', `/seller/orders/${number}/confirm`, { cookie: seller })).status, 200);
  });

  it('retour de la page de paiement : statut revérifié sans webhook ; commande d\'un autre refusée', async () => {
    const { buyer, number, checkoutUrl } = await newOrder();
    const sid = checkoutUrl!.split('/').pop()!;
    Object.assign(sessions.get(sid)!, { status: 'PAID', txStatus: 'SUCCESS' });
    assert.equal((await call('GET', `/orders/${number}/payment`, { cookie: await user() })).status, 404);
    assert.equal((await call('GET', `/orders/${number}/payment`, { cookie: buyer })).json.paymentStatus, 'paid');
    assert.equal((await call('POST', `/orders/${number}/pay`, { cookie: buyer })).status, 409); // déjà payée
  });

  it('montant inattendu : mis en contrôle manuel, commande non payée', async () => {
    const { buyer, number, checkoutUrl } = await newOrder();
    const sid = checkoutUrl!.split('/').pop()!;
    Object.assign(sessions.get(sid)!, { status: 'PAID', txStatus: 'SUCCESS', reqAmount: '10.00' });
    assert.equal((await call('GET', `/orders/${number}/payment`, { cookie: buyer })).json.paymentStatus, 'unpaid');
    assert.equal((await db.query<{ status: string }>("SELECT status FROM payments WHERE session_id = $1", [sid]))[0]!.status, 'review');
  });

  it('paiement après annulation : jamais « payée », à rembourser ; nouvelle page possible sur commande non payée', async () => {
    const { buyer, number, checkoutUrl } = await newOrder();
    const sid = checkoutUrl!.split('/').pop()!;
    assert.equal((await call('POST', `/orders/${number}/cancel`, { cookie: buyer })).status, 200);
    assert.equal((await call('POST', `/orders/${number}/pay`, { cookie: buyer })).status, 409); // annulée : pas de nouvelle page
    Object.assign(sessions.get(sid)!, { status: 'PAID', txStatus: 'SUCCESS' });
    assert.equal((await call('GET', `/orders/${number}/payment`, { cookie: buyer })).json.paymentStatus, 'unpaid');
    assert.equal((await db.query<{ status: string }>("SELECT status FROM payments WHERE session_id = $1", [sid]))[0]!.status, 'review');
    const again = await newOrder();
    const second = await call('POST', `/orders/${again.number}/pay`, { cookie: again.buyer });
    assert.equal(second.status, 200);
    assert.match(second.json.checkoutUrl, /sess-/);
  });
});
