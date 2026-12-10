import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyCookie from '@fastify/cookie';
import { z, ZodError } from 'zod';
import {
  ChangePasswordBodySchema, EmailBodySchema, ForgotBodySchema, LoginBodySchema, ResetPhoneBodySchema, VerifyConfirmBodySchema, VerifyStartBodySchema, RegisterBodySchema, ResetPasswordBodySchema, TokenBodySchema, UpdateProfileBodySchema,
} from '@saotech/shared';
import { AppError } from '../errors.js';
import { isAllowedOrigin } from '../config/env.js';
import { AuthService, publicUrl, type AuthDeps, type UserRow } from '../services/auth.js';
import { randomBytes } from 'node:crypto';
import { newPkce } from '../services/google.js';
import { Notifier } from '../services/notify.js';
import { removeSubscription, saveSubscription } from '../services/push.js';
import { CommerceService } from '../services/commerce.js';
import { commerceRoutes } from './commerce.js';
import { TranslateService } from '../services/translate.js';
import { adminRoutes, publicPlatformRoutes } from './admin.js';
import { AdminService } from '../services/admin.js';
import { Saspay } from '../services/saspay.js';
import { PaymentService } from '../services/payments.js';

export const SESSION_COOKIE = 'stm_session';

declare module 'fastify' {
  interface FastifyRequest {
    auth?: { sessionId: string; user: UserRow; expiresAt: Date };
  }
}

const OK = { ok: true } as const;

function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  try {
    return schema.parse(data);
  } catch (e) {
    if (e instanceof ZodError) throw new AppError(400, 'validation_error', e.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
    throw e;
  }
}

export async function authRoutes(app: FastifyInstance, deps: AuthDeps): Promise<void> {
  const svc = new AuthService(deps);
  const secure = deps.config.NODE_ENV === 'production';
  await app.register(fastifyCookie);

  const meta = (req: FastifyRequest) => ({ ip: req.ip, userAgent: req.headers['user-agent'] });
  const bearer = (req: FastifyRequest) => {
    const h = req.headers.authorization;
    return h?.startsWith('Bearer ') ? h.slice(7).trim() : undefined;
  };

  // Protection CSRF : toute requête qui modifie des données et passe par un cookie doit venir du site autorisé.
  app.addHook('onRequest', async (req) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || bearer(req)) return;
    const origin = req.headers.origin;
    const hasCookie = !!req.cookies?.[SESSION_COOKIE] || (req.headers.cookie ?? '').includes(`${SESSION_COOKIE}=`);
    if (origin ? !isAllowedOrigin(deps.config, origin) : hasCookie) throw new AppError(403, 'csrf_rejected', 'Origine non autorisée.');
  });

  const authenticate = async (req: FastifyRequest) => {
    const token = bearer(req) ?? req.cookies?.[SESSION_COOKIE];
    const r = await svc.resolve(token);
    if (!r) throw new AppError(401, 'unauthenticated', 'Connexion requise.');
    req.auth = r;
  };

  const setCookie = (reply: FastifyReply, token: string, expiresAt: Date, admin: boolean) =>
    reply.setCookie(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: 'lax', path: '/', ...(admin ? {} : { expires: expiresAt }) });

  await app.register(async (r) => {
    r.post('/auth/register', async (req) => {
      await svc.register(parse(RegisterBodySchema, req.body), meta(req));
      return OK; // réponse identique que le compte existe ou non
    });

    r.post('/auth/login', async (req, reply) => {
      const body = parse(LoginBodySchema, req.body);
      const s = await svc.login(body, meta(req));
      if (body.client === 'web') {
        setCookie(reply, s.token, s.expiresAt, s.admin);
        return { user: s.user };
      }
      return { user: s.user, token: s.token, expiresAt: s.expiresAt };
    });

    r.get('/auth/providers', async () => ({ google: !!deps.google }));
    r.get('/auth/channels', async () => svc.channels());
    r.post('/auth/verify/start', { preHandler: authenticate }, async (req) => { await svc.startVerification(req.auth!.user, parse(VerifyStartBodySchema, req.body).channel); return OK; });
    r.post('/auth/verify/confirm', { preHandler: authenticate }, async (req) => ({ user: await svc.confirmPhone(req.auth!.user, parse(VerifyConfirmBodySchema, req.body).code) }));
    r.post('/auth/reset-password-phone', async (req) => { const b = parse(ResetPhoneBodySchema, req.body); await svc.resetPasswordByPhone(b.phone, b.code, b.password); return OK; });

    // Connexion Google : /start redirige vers Google, /callback ouvre la session puis renvoie vers le site.
    const GCOOKIE = 'stm_oauth';
    const GSIGNUP = 'stm_gsignup';
    r.get('/auth/google/start', async (req, reply) => {
      if (!deps.google) throw new AppError(404, 'not_found', 'Connexion Google indisponible.');
      const { next } = parse(z.object({ next: z.string().max(200).optional() }), req.query);
      const pk = newPkce();
      const state = randomBytes(16).toString('base64url');
      const dest = next && /^\/(?!\/)[\w\-/.?=&%]*$/.test(next) ? next : '/';
      reply.setCookie(GCOOKIE, `${state}.${pk.verifier}.${Buffer.from(dest).toString('base64url')}`, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 600 });
      return reply.redirect(deps.google.authUrl(state, pk.challenge), 302);
    });
    r.get('/auth/google/callback', async (req, reply) => {
      const fail = (why: string) => { reply.clearCookie(GCOOKIE, { path: '/' }); return reply.redirect(`/?google=${why}`, 302); };
      if (!deps.google) return fail('erreur');
      const q = parse(z.object({ code: z.string().max(2000).optional(), state: z.string().max(200).optional(), error: z.string().max(100).optional() }), req.query);
      const [state, verifier, dest64] = (req.cookies?.[GCOOKIE] ?? '').split('.');
      if (q.error || !q.code || !state || !verifier || q.state !== state) return fail(q.error === 'access_denied' ? 'annule' : 'erreur');
      try {
        const profile = await deps.google.exchange(q.code, verifier);
        const dest64v = dest64 ? Buffer.from(dest64, 'base64url').toString() : '/';
        const dest = dest64v.startsWith('/') && !dest64v.startsWith('//') ? dest64v : '/';
        const res = await svc.googleLogin(profile, meta(req), dest);
        reply.clearCookie(GCOOKIE, { path: '/' });
        if ('pending' in res) {
          // Première inscription : aucun compte ni session tant que le code reçu par e-mail n'est pas saisi.
          reply.setCookie(GSIGNUP, res.pending.token, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 900 });
          return reply.redirect('/connexion-google', 302);
        }
        setCookie(reply, res.session.token, res.session.expiresAt, res.session.admin);
        return reply.redirect(dest, 302);
      } catch (e) {
        return fail(e instanceof AppError && e.code === 'account_suspended' ? 'suspendu' : 'erreur');
      }
    });

    r.get('/auth/google/pending', async (req) => ({ email: await svc.googlePendingEmail(req.cookies?.[GSIGNUP]) }));
    r.post('/auth/google/confirm', async (req, reply) => {
      const { code } = parse(z.object({ code: z.string().regex(/^\d{6}$/) }), req.body);
      const r2 = await svc.googleConfirm(req.cookies?.[GSIGNUP], code, meta(req));
      reply.clearCookie(GSIGNUP, { path: '/' });
      setCookie(reply, r2.session.token, r2.session.expiresAt, r2.session.admin);
      return { user: r2.session.user, dest: r2.dest };
    });
    r.post('/auth/google/resend', async (req) => { await svc.googleResend(req.cookies?.[GSIGNUP], meta(req)); return OK; });

    r.post('/auth/logout', { preHandler: authenticate }, async (req, reply) => {
      await svc.logout(req.auth!.sessionId);
      reply.clearCookie(SESSION_COOKIE, { path: '/' });
      return OK;
    });

    r.post('/me/avatar', { preHandler: authenticate, bodyLimit: 2_300_000 }, async (req) => ({ user: await svc.setAvatar(req.auth!.user, parse(z.object({ data: z.string().min(16).max(2_100_000) }), req.body).data) }));
    r.delete('/me/avatar', { preHandler: authenticate }, async (req) => ({ user: await svc.removeAvatar(req.auth!.user) }));
    r.get('/users/:id/avatar', async (req, reply) => {
      const a = await svc.getAvatar(parse(z.object({ id: z.string().length(26) }), req.params).id);
      return reply.header('content-type', a.type).header('cache-control', 'public, max-age=31536000, immutable').header('x-content-type-options', 'nosniff').send(a.bytes);
    });

    r.get('/auth/me', { preHandler: authenticate }, async (req) => ({ user: await svc.toDto(req.auth!.user), sessionExpiresAt: req.auth!.expiresAt }));

    r.post('/auth/verify-email', async (req) => {
      await svc.verifyEmail(parse(TokenBodySchema, req.body).token);
      return OK;
    });
    r.post('/auth/resend-verification', async (req) => {
      await svc.resendVerification(parse(EmailBodySchema, req.body).email, meta(req));
      return OK;
    });
    r.post('/auth/forgot-password', async (req) => {
      await svc.forgotPassword(parse(ForgotBodySchema, req.body).identifier, meta(req));
      return OK;
    });
    r.post('/auth/reset-password', async (req) => {
      const b = parse(ResetPasswordBodySchema, req.body);
      await svc.resetPassword(b.token, b.password);
      return OK;
    });
    r.post('/auth/change-password', { preHandler: authenticate }, async (req) => {
      const b = parse(ChangePasswordBodySchema, req.body);
      await svc.changePassword(req.auth!.user, req.auth!.sessionId, b.oldPassword, b.newPassword);
      return OK;
    });

    r.patch('/me', { preHandler: authenticate }, async (req) => ({ user: await svc.updateProfile(req.auth!.user, parse(UpdateProfileBodySchema, req.body)) }));
    r.get('/me/sessions', { preHandler: authenticate }, async (req) => ({ sessions: await svc.listSessions(req.auth!.user.id, req.auth!.sessionId) }));
    r.delete('/me/sessions/:id', { preHandler: authenticate }, async (req) => {
      await svc.revokeSession(req.auth!.user.id, parse(z.object({ id: z.string().length(26) }), req.params).id);
      return OK;
    });
    const notify = new Notifier(deps.db, deps.mailer, publicUrl(deps.config), deps.messenger, deps.push);
    r.get('/push/key', async () => ({ publicKey: deps.push?.publicKey() ?? null }));
    const Sub = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });
    r.post('/push/subscribe', { preHandler: authenticate }, async (req) => {
      const b = parse(Sub, req.body);
      await saveSubscription(deps.db, req.auth!.user.id, { endpoint: b.endpoint, p256dh: b.keys.p256dh, auth: b.keys.auth, userAgent: String(req.headers['user-agent'] ?? '') });
      return OK;
    });
    r.post('/push/unsubscribe', { preHandler: authenticate }, async (req) => {
      await removeSubscription(deps.db, req.auth!.user.id, parse(z.object({ endpoint: z.string().max(1000) }), req.body).endpoint);
      return OK;
    });
    const commerce = new CommerceService(deps.db, deps.store, notify);
    const admin = new AdminService(deps.db, commerce, { mailer: deps.mailer, baseUrl: publicUrl(deps.config) }, notify);
    const c = deps.config;
    const payments = new PaymentService(deps.db, new Saspay({ apiKey: c.SASPAY_API_KEY, webhookSecret: c.SASPAY_WEBHOOK_SECRET, currency: c.SASPAY_CURRENCY, country: c.SASPAY_COUNTRY, usdRate: c.SASPAY_USD_RATE }, deps.fetch), publicUrl(c));
    commerceRoutes(r, { payments, webhookSecret: c.SASPAY_WEBHOOK_SECRET, svc: commerce, translator: new TranslateService(deps.db, { GOOGLE_TRANSLATE_API_KEY: deps.config.GOOGLE_TRANSLATE_API_KEY, TRANSLATE_EMAIL: deps.config.TRANSLATE_EMAIL }, deps.fetch), authenticate, parse });
    publicPlatformRoutes(r, admin, parse);
    adminRoutes(r, { svc: admin, authenticate, parse });
  }, { prefix: '/v1' });
}
