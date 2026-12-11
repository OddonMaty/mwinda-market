'use client';
import { useMemo, useState } from 'react';
import { BadgeCheck, Calendar, MapPin, MessageCircle, Package, Star, Tags } from 'lucide-react';
import type { Product } from '../data/catalogue';
import type { PublicShop } from '../data/source';
import { DeliveryInfo } from './DeliveryInfo';
import { useI18n } from './I18n';
import { LocalDate } from './LocalDate';
import { Place } from './Place';
import { ProductCard } from './ProductCard';

/** Page publique d'une boutique : présentation, chiffres clés, livraison, produits filtrables par catégorie. */
export function ShopProfile({ shop, products, now }: { shop: PublicShop['shop']; products: Product[]; now: number }) {
  const { t } = useI18n();
  const [cat, setCat] = useState<string | null>(null);
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) m.set(p.category, (m.get(p.category) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [products]);
  const rated = products.filter((p) => p.reviews > 0);
  const reviews = rated.reduce((s, p) => s + p.reviews, 0);
  const rating = reviews ? rated.reduce((s, p) => s + p.rating * p.reviews, 0) / reviews : 0;
  const shown = cat ? products.filter((p) => p.category === cat) : products;
  const place = [shop.city, shop.country].filter(Boolean).length > 0;

  return (
    <div className="shop-profile">
      <section className="shop-card">
        <div className="shop-card-head">
          <span className="shop-card-avatar" aria-hidden>{shop.name.slice(0, 1).toUpperCase()}</span>
          <div className="shop-card-title">
            <h1>{shop.name}</h1>
            <div className="shop-card-badges">
              {shop.official && <span className="shop-pill official"><BadgeCheck aria-hidden />{t('Boutique officielle')}</span>}
              {shop.certified && <span className="shop-pill"><BadgeCheck aria-hidden />{t('Boutique certifiée Mwinda')}</span>}
            </div>
            <p className="shop-card-meta">
              {place && <span><MapPin aria-hidden /><Place city={shop.city} country={shop.country} /></span>}
              <span><Calendar aria-hidden />{t('Sur Mwinda Market depuis')} <LocalDate iso={shop.since} /></span>
            </p>
          </div>
          {shop.whatsapp && <a className="btn btn-outline shop-card-wa" href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden /> WhatsApp</a>}
        </div>
        {shop.description && <p className="shop-card-desc">{shop.description}</p>}
        <dl className="shop-stats">
          <div><dt><Package aria-hidden />{t('Produits')}</dt><dd>{products.length}</dd></div>
          <div><dt><Tags aria-hidden />{t('Catégories')}</dt><dd>{cats.length}</dd></div>
          <div><dt><Star aria-hidden />{t('Note moyenne')}</dt><dd>{reviews ? `${rating.toFixed(1)} / 5` : '—'}{reviews ? <small> ({reviews})</small> : null}</dd></div>
        </dl>
      </section>

      <DeliveryInfo delivery={shop.delivery} />

      <h2 className="shop-products-title">{t('Produits de la boutique')} ({shown.length})</h2>
      {cats.length > 1 && (
        <div className="shop-cat-chips" role="tablist" aria-label={t('Catégories')}>
          <button type="button" role="tab" aria-selected={cat === null} className={cat === null ? 'active' : ''} onClick={() => setCat(null)}>{t('Tout')} <small>{products.length}</small></button>
          {cats.map(([c, n]) => <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? 'active' : ''} onClick={() => setCat(c)}>{c} <small>{n}</small></button>)}
        </div>
      )}
      {shown.length
        ? <div className="products-grid">{shown.map((p) => <ProductCard key={p.id} product={p} now={now} />)}</div>
        : <p className="empty-collection">{t('Aucun produit publié pour le moment.')}</p>}
    </div>
  );
}
