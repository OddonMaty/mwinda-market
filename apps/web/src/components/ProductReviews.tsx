'use client';
import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import { api, errorMessage, useAuth } from './AuthProvider';
import { useI18n } from './I18n';
import { LocalDate } from './LocalDate';

interface Summary { average: number; count: number; distribution: number[] }
interface Review { id: string; rating: number; comment: string; createdAt: string; author: string; verified: boolean }
interface Data { summary: Summary; reviews: Review[] }

function StarRow({ value, size = 16 }: { value: number; size?: number }) {
  return <span className="rv-stars" aria-label={`${value} / 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} width={size} height={size} className={i <= Math.round(value) ? 'on' : ''} aria-hidden />)}</span>;
}

/** Avis clients : moyenne, répartition, liste ; seuls les acheteurs d'un produit livré peuvent noter. */
export function ProductReviews({ productId }: { productId: number }) {
  const { t } = useI18n();
  const { user, ready, notify, openLogin } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [elig, setElig] = useState<{ canReview: boolean; mine: { rating: number; comment: string } | null } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await api<Data>(`/products/${productId}/reviews`);
    if (r.ok) setData({ summary: r.data.summary, reviews: r.data.reviews ?? [] });
  }, [productId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!user) { setElig(null); return; }
    void api<{ canReview: boolean; mine: { rating: number; comment: string } | null }>(`/products/${productId}/review-eligibility`).then((r) => {
      if (!r.ok) return;
      setElig(r.data);
      setRating(r.data.mine?.rating ?? 0);
      setComment(r.data.mine?.comment ?? '');
    });
  }, [user, productId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return notify(t('Choisissez une note de 1 à 5 étoiles.'));
    setBusy(true);
    const r = await api<Data>(`/products/${productId}/review`, { method: 'PUT', body: { rating, comment } });
    setBusy(false);
    if (!r.ok) return notify(r.data.message ?? errorMessage(r.data.code));
    setData({ summary: r.data.summary, reviews: r.data.reviews ?? [] });
    setElig((x) => (x ? { ...x, mine: { rating, comment } } : x));
    notify(t('Merci, votre avis est publié.'));
  }

  const s = data?.summary;
  return (
    <section id="avis" className="product-reviews">
      <h2>{t('Avis des clients')}</h2>
      {!data ? <p className="rv-muted">{t('Chargement…')}</p> : s && s.count === 0 ? (
        <p className="rv-muted">{t('Aucun avis pour le moment. Les avis sont publiés par des acheteurs ayant reçu le produit.')}</p>
      ) : s && (
        <div className="rv-summary">
          <div className="rv-score"><b>{s.average.toFixed(1)}</b><StarRow value={s.average} size={18} /><small>{t('{0} avis', s.count)}</small></div>
          <ul className="rv-bars">
            {s.distribution.map((n, i) => (
              <li key={i}><span>{5 - i} ★</span><span className="rv-bar"><span style={{ width: `${s.count ? (n / s.count) * 100 : 0}%` }} /></span><span>{n}</span></li>
            ))}
          </ul>
        </div>
      )}

      {data && data.reviews.length > 0 && (
        <ul className="rv-list" data-ugc>
          {data.reviews.map((r) => (
            <li key={r.id}>
              <div className="rv-head"><StarRow value={r.rating} /><b>{r.author}</b>{r.verified && <span className="rv-verified"><BadgeCheck aria-hidden />{t('Achat vérifié')}</span>}<small><LocalDate iso={r.createdAt} /></small></div>
              {r.comment && <p>{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}

      {ready && (!user ? (
        <p className="rv-muted"><button type="button" className="link-btn" onClick={() => openLogin('signin', typeof window !== 'undefined' ? window.location.pathname : '/')}>{t('Connectez-vous')}</button> {t('pour donner votre avis après achat.')}</p>
      ) : elig?.canReview ? (
        <form className="rv-form" onSubmit={submit}>
          <h3>{elig.mine ? t('Modifier mon avis') : t('Donner mon avis')}</h3>
          <div className="rv-pick" role="radiogroup" aria-label={t('Note')}>
            {[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i}`} onClick={() => setRating(i)}><Star width={26} height={26} className={i <= rating ? 'on' : ''} aria-hidden /></button>)}
          </div>
          <textarea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('Votre expérience avec ce produit (facultatif)')} />
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? t('Un instant…') : t('Publier mon avis')}</button>
        </form>
      ) : elig ? (
        <p className="rv-muted">{t('Seuls les acheteurs ayant reçu ce produit peuvent donner leur avis.')}</p>
      ) : null)}
    </section>
  );
}
