import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { DEPARTMENT_SLUGS } from '@saotech/shared';
import type { CommerceService } from '../services/commerce.js';
import type { PaymentService } from '../services/payments.js';
import { verifyWebhook } from '../services/saspay.js';
import { AppError } from '../errors.js';

const header = (req: FastifyRequest, name: string): string | undefined => { const v = req.headers[name]; return Array.isArray(v) ? v[0] : v; };
import { TARGETS, type TranslateService } from '../services/translate.js';

const phone = z.string().trim().regex(/^\+[1-9][0-9]{6,14}$/, 'phone_e164');
const text = (max: number) => z.string().trim().min(1).max(max);
const list = z.array(z.string().trim().min(1).max(60)).max(20).default([]);
const imageUrl = z.string().trim().max(500).refine((u) => /^\/api\/v1\/images\/[0-9A-Za-z]{26}$/.test(u) || (u.startsWith('https://') && z.string().url().safeParse(u).success), 'https_or_uploaded_required');
const UploadBody = z.object({ data: z.string().min(16).max(2_100_000) });

const OrderBody = z.object({
  items: z.array(z.object({ id: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(100), color: z.string().max(60).optional(), size: z.string().max(60).optional() })).min(1).max(50),
  shippingPhone: phone, shippingCity: text(80), shippingAddress: text(500),
  paymentMethod: z.enum(['cod', 'mobile_money']).default('cod'),
  paymentProvider: z.enum(['M-Pesa', 'Airtel Money', 'Orange Money', 'Afrimoney']).optional(), paymentPhone: phone.optional(),
});
const AddressBody = z.object({ label: z.string().trim().max(60).optional(), city: text(80), address: text(500), phone });
const ShopBody = z.object({ name: text(100), phone: phone.optional(), whatsapp: phone.optional(), description: z.string().trim().max(1000).optional(), citySlug: z.string().max(100).optional(), countryCode: z.string().length(2).toUpperCase().optional() });
const ShopPatch = z.object({ name: text(100).optional(), phone: phone.optional(), whatsapp: phone.nullable().optional(), notifyWhatsapp: z.boolean().optional(), description: z.string().trim().max(1000).optional(),
  delivery: z.object({ zones: z.string().trim().max(500).nullable(), daysMin: z.number().int().min(0).max(90).nullable(), daysMax: z.number().int().min(0).max(90).nullable(), feeUsd: z.number().min(0).max(1000).nullable(), note: z.string().trim().max(500).nullable() }).optional() });
const ProductBody = z.object({
  name: text(200), description: text(5000), priceUsd: z.number().positive().max(1_000_000), originalPriceUsd: z.number().positive().max(1_000_000).nullable().optional(),
  department: z.enum(DEPARTMENT_SLUGS), category: text(80), colors: list, sizes: list, inStock: z.boolean().default(true), images: z.array(imageUrl).max(5).default([]),
}).refine((p) => p.originalPriceUsd == null || p.originalPriceUsd > p.priceUsd, { message: 'original_price_must_exceed_price', path: ['originalPriceUsd'] });
const NewsletterBody = z.object({ email: z.string().trim().toLowerCase().email().max(254), locale: z.enum(['fr', 'en', 'sw', 'zh', 'es']).default('fr') });
const SlugParam = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,120}$/) });
const TokenBody = z.object({ token: z.string().regex(/^[0-9a-f]{32}$/) });
const IdParam = z.object({ id: z.string().regex(/^[0-9A-Za-z]{1,26}$/) });
const ConvId = z.object({ id: z.coerce.number().int().positive() });

type Parse = <T extends z.ZodTypeAny>(schema: T, data: unknown) => z.infer<T>;
interface Ctx { payments?: PaymentService; webhookSecret?: string; svc: CommerceService; translator?: TranslateService; authenticate: (req: FastifyRequest) => Promise<void>; parse: Parse }

const TranslateBody = z.object({ lang: z.enum(TARGETS), texts: z.array(z.string().max(2000)).min(1).max(40) });

export function commerceRoutes(r: FastifyInstance, { svc, translator, authenticate, parse, payments, webhookSecret }: Ctx): void {
  r.get('/translate', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req) => {
    const b = parse(z.object({ lang: z.enum(TARGETS), q: z.string().trim().min(1).max(300) }), req.query);
    return { translations: translator ? await translator.translate(b.lang, [b.q]) : [null] };
  });
  r.post('/translate', { config: { rateLimit: { max: 40, timeWindow: '1 minute' } } }, async (req) => {
    const b = parse(TranslateBody, req.body);
    if (!translator) return { translations: b.texts.map(() => null) };
    return { translations: await translator.translate(b.lang, b.texts) };
  });

  r.get('/products', async (_req, reply) => { reply.header('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300'); return { products: await svc.listPublicProducts() }; });
  r.get('/products/:id/reviews', async (req, reply) => { reply.header('cache-control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=120'); return svc.listReviews(Number(parse(IdParam, req.params).id)); });
  r.get('/products/:id', async (req, reply) => { reply.header('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300'); return { product: await svc.getPublicProduct(Number(parse(IdParam, req.params).id)) }; });

  r.get('/shops', async (req, reply) => {
    const b = parse(z.object({ q: z.string().trim().max(80).default(''), limit: z.coerce.number().int().min(1).max(100).default(60) }), req.query);
    if (!b.q) reply.header('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300');
    return { shops: await svc.listPublicShops(b.q, b.limit) };
  });
  r.get('/shops/:slug', async (req, reply) => { reply.header('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300'); return svc.getPublicShop(parse(SlugParam, req.params).slug); });
  r.post('/newsletter', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req) => { const b = parse(NewsletterBody, req.body); await svc.subscribeNewsletter(b.email, b.locale); return { ok: true }; });
  r.post('/newsletter/unsubscribe', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req) => ({ ok: true, done: await svc.unsubscribeNewsletter(parse(TokenBody, req.body).token) }));

  r.get('/images/:id', async (req, reply) => {
    const img = await svc.getImage(parse(IdParam, req.params).id);
    if ('redirect' in img) return reply.header('cache-control', 'public, max-age=86400').redirect(img.redirect, 302);
    return reply.header('content-type', img.type).header('cache-control', 'public, max-age=31536000, immutable').header('x-content-type-options', 'nosniff').send(img.bytes);
  });

  const pre = { preHandler: authenticate };
  const user = (req: FastifyRequest) => req.auth!.user;

  r.get('/me/favorites', pre, async (req) => ({ ids: await svc.listFavorites(user(req).id) }));
  r.post('/me/favorites', pre, async (req) => ({ ids: await svc.addFavorites(user(req).id, parse(z.object({ ids: z.array(z.coerce.number().int().positive()).max(200) }), req.body).ids) }));
  r.delete('/me/favorites/:id', pre, async (req) => { await svc.removeFavorite(user(req).id, parse(ConvId, req.params).id); return { ok: true }; });

  r.get('/me/addresses', pre, async (req) => ({ addresses: await svc.listAddresses(user(req).id) }));
  r.post('/me/addresses', pre, async (req) => { await svc.addAddress(user(req).id, parse(AddressBody, req.body)); return { ok: true }; });
  r.delete('/me/addresses/:id', pre, async (req) => { await svc.deleteAddress(user(req).id, parse(IdParam, req.params).id); return { ok: true }; });

  r.post('/orders', pre, async (req, reply) => {
    const b = parse(OrderBody, req.body);
    const order = await svc.placeOrder(user(req), b.items, b);
    // Mobile Money : page de paiement hébergée. Si elle ne peut pas être créée, la commande existe et se repaie via /orders/:number/pay.
    let checkoutUrl: string | null = null;
    let paymentError: string | null = null;
    if (b.paymentMethod === 'mobile_money' && payments?.enabled) {
      checkoutUrl = await payments.startCheckout(order.number, user(req).id).then((x) => x.checkoutUrl, (e: unknown) => {
        paymentError = e instanceof Error ? e.message : 'payment_error';
        req.log.error({ err: e, order: order.number }, `checkout creation failed: ${paymentError}`);
        return null;
      });
    }
    return reply.code(201).send({ order: { ...order, checkoutUrl, paymentError } });
  });
  r.post('/orders/:number/pay', { ...pre, config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req) => {
    if (!payments) throw new AppError(503, 'payment_unavailable', 'Le paiement en ligne n’est pas encore disponible.');
    return payments.startCheckout(parse(Number_, req.params).number, user(req).id);
  });
  /** État de paiement à jour (revérifié auprès de l'agrégateur) : appelé au retour de la page de paiement. */
  r.get('/orders/:number/payment', { ...pre, config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req) => {
    if (!payments) throw new AppError(503, 'payment_unavailable', 'Le paiement en ligne n’est pas encore disponible.');
    return payments.reconcileOrder(parse(Number_, req.params).number, user(req).id);
  });
  /** Webhook SaaSpay : signature vérifiée sur le corps brut ; l'événement ne sert que de déclencheur, le statut vient de l'API. */
  r.register(async (w) => {
    w.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_req, body, done) => done(null, body));
    w.post('/webhooks/saspay', { config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (req, reply) => {
      const raw = req.body as Buffer;
      if (!webhookSecret || !Buffer.isBuffer(raw) || !verifyWebhook(raw, header(req, 'x-webhook-signature'), header(req, 'x-webhook-timestamp'), webhookSecret)) throw new AppError(401, 'invalid_signature', 'Signature invalide.');
      let event = ''; try { event = String((JSON.parse(raw.toString('utf8')) as { event?: unknown }).event ?? ''); } catch { throw new AppError(400, 'invalid_body', 'Corps invalide.'); }
      if (event.startsWith('transaction.') && payments) await payments.reconcilePending();
      return reply.code(200).send({ received: true });
    });
  });
  r.get('/orders', pre, async (req) => ({ orders: await svc.listOrders(user(req).id) }));
  const Number_ = z.object({ number: z.string().regex(/^STM-[0-9]{1,12}$/) });
  r.get('/orders/:number/tracking', pre, async (req) => svc.trackOrder(user(req).id, parse(Number_, req.params).number));
  r.post('/orders/:number/cancel', pre, async (req) => svc.buyerOrderAction(user(req).id, parse(Number_, req.params).number, 'cancel'));
  r.post('/orders/:number/receive', pre, async (req) => svc.buyerOrderAction(user(req).id, parse(Number_, req.params).number, 'receive'));
  r.get('/plans', async (_req, reply) => { reply.header('cache-control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600'); return { plans: await svc.listPlans() }; });

  r.get('/seller/shop', pre, async (req) => ({ shop: await svc.getShop(user(req).id) }));
  r.post('/seller/shop', pre, async (req, reply) => reply.code(201).send({ shop: await svc.createShop(user(req), parse(ShopBody, req.body)) }));
  r.patch('/seller/shop', pre, async (req) => ({ shop: await svc.updateShop(user(req).id, parse(ShopPatch, req.body)) }));
  r.post('/seller/plan', pre, async (req) => svc.requestPlan(user(req).id, parse(z.object({ plan: z.string().regex(/^[a-z][a-z0-9-]{1,19}$/) }), req.body).plan));
  r.get('/seller/stats', pre, async (req) => ({ stats: await svc.shopStats(user(req).id) }));
  r.post('/seller/orders/:number/tracking', pre, async (req) => svc.addTracking(user(req).id, parse(Number_, req.params).number, parse(z.object({ location: z.string().trim().min(2).max(120), note: z.string().trim().max(300).optional() }), req.body)));
  r.post('/seller/orders/:number/:action', pre, async (req) => {
    const p = parse(Number_.extend({ action: z.enum(['confirm', 'ship', 'cancel']) }), req.params);
    return svc.shopOrderAction(user(req).id, p.number, ({ confirm: 'confirmed', ship: 'shipped', cancel: 'cancelled' } as const)[p.action]);
  });
  r.get('/seller/wallet', pre, async (req) => svc.wallet(user(req).id));
  r.post('/seller/withdrawals', pre, async (req, reply) => reply.code(201).send(await svc.requestWithdrawal(user(req).id, parse(z.object({
    amountUsd: z.number().positive().max(1_000_000), method: z.enum(['mobile_money', 'bank']), provider: text(60), accountName: text(120), accountNumber: text(60),
  }), req.body))));
  r.get('/seller/products', pre, async (req) => ({ products: await svc.listMyProducts(user(req).id) }));
  r.post('/seller/products', pre, async (req, reply) => reply.code(201).send(await svc.createProduct(user(req).id, parse(ProductBody, req.body))));
  r.put('/seller/products/:id', pre, async (req) => { await svc.updateProduct(user(req).id, Number(parse(IdParam, req.params).id), parse(ProductBody, req.body)); return { ok: true }; });
  r.delete('/seller/products/:id', pre, async (req) => { await svc.archiveProduct(user(req).id, Number(parse(IdParam, req.params).id)); return { ok: true }; });
  r.post('/seller/images', { preHandler: authenticate, bodyLimit: 2_300_000 }, async (req, reply) => reply.code(201).send(await svc.uploadImage(user(req).id, parse(UploadBody, req.body).data)));
  r.get('/products/:id/review-eligibility', pre, async (req) => svc.reviewEligibility(user(req).id, Number(parse(IdParam, req.params).id)));
  r.put('/products/:id/review', { ...pre, config: { rateLimit: { max: 20, timeWindow: '1 hour' } } }, async (req) => svc.saveReview(user(req).id, Number(parse(IdParam, req.params).id), parse(z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') }), req.body)));
  r.get('/products/suggest', async (req) => ({ suggestions: await svc.suggest(parse(z.object({ q: z.string().trim().min(2).max(80) }), req.query).q) }));
  r.post('/conversations', pre, async (req, reply) => {
    const b = parse(z.object({ productId: z.coerce.number().int().positive(), message: text(1000) }), req.body);
    return reply.code(201).send(await svc.startConversation(user(req).id, b.productId, b.message));
  });
  r.get('/conversations/lookup', pre, async (req) => svc.findConversation(user(req).id, parse(z.object({ productId: z.coerce.number().int().positive() }), req.query).productId));
  r.get('/conversations', pre, async (req) => ({ conversations: await svc.listConversations(user(req).id, parse(z.object({ as: z.enum(['buyer', 'seller']).default('buyer') }), req.query).as) }));
  r.get('/conversations/:id/messages', pre, async (req) => svc.listMessages(user(req).id, parse(ConvId, req.params).id));
  r.post('/conversations/:id/messages', pre, async (req) => svc.postMessage(user(req).id, parse(ConvId, req.params).id, parse(z.object({ message: text(1000) }), req.body).message));
  r.get('/seller/orders', pre, async (req) => ({ orders: await svc.listShopOrders(user(req).id) }));
}
