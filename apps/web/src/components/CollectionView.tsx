'use client';
import { countryName } from '../i18n/translate';
import { useI18n } from './I18n';
import { useMemo, useState } from 'react';
import type { Product } from '../data/catalogue';
import { collectionHref, formatUsd } from '../lib';
import { useLocale } from './Locale';
import { ProductCard } from './ProductCard';
import { NavButton } from './NavButton';
import { CategorySidebar } from './CategorySidebar';
import { MobileCatStrip } from './MobileCatStrip';

interface Pill { label: string; href: string; active: boolean }
interface Props {
  products: Product[];
  now: number;
  pills: Pill[];
  breadcrumbLabel: string;
  query: string;
  clearHref: string;
  inStockCount: number;
  activeDep?: string;
  places: { code: string; name: string; count: number; cities: { slug: string; name: string; count: number }[] }[];
  place: { pays: string; ville: string };
  baseDep: string;
  baseCat: string;
}

/** Page catalogue : même structure que l'ancien site (les filtres de la barre latérale n'y étaient qu'indicatifs). */
export function CollectionView({ products, now, pills, breadcrumbLabel, query, clearHref, inStockCount, activeDep, places, place, baseDep, baseCat }: Props) {
  const { code: myCountry } = useLocale();
  const { lang, t } = useI18n();
  const href = (pays?: string, ville?: string) => collectionHref(baseDep, baseCat, query, { pays, ville });
  const nearMe = places.find((c) => c.code === myCountry);
  const open = places.find((c) => c.code === place.pays);
  const priceMax = useMemo(() => Math.max(1, Math.ceil(products.reduce((m, p) => Math.max(m, p.price), 0))), [products]);
  const [price, setPrice] = useState<number | null>(null);
  const [sort, setSort] = useState(0);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [onlyStock, setOnlyStock] = useState(false);
  const [onlyPromo, setOnlyPromo] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [shopsSel, setShopsSel] = useState<string[]>([]);
  const [colorsSel, setColorsSel] = useState<string[]>([]);
  const sorts = ['Vedette', 'Nouveautés', 'Mieux notés', 'Prix croissant', 'Prix décroissant', 'A-Z'];
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const shopOptions = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) if (p.shopName) m.set(p.shopName, (m.get(p.shopName) ?? 0) + 1);
    return [...m.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 12);
  }, [products]);
  const colorOptions = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) for (const c of p.colors) m.set(c, (m.get(c) ?? 0) + 1);
    return [...m.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 14);
  }, [products]);
  const activeFilters = (price !== null && price < priceMax ? 1 : 0) + (onlyStock ? 1 : 0) + (onlyPromo ? 1 : 0) + (minRating ? 1 : 0) + shopsSel.length + colorsSel.length;
  const reset = () => { setPrice(null); setOnlyStock(false); setOnlyPromo(false); setMinRating(0); setShopsSel([]); setColorsSel([]); };
  const shown = useMemo(() => {
    const cap = price ?? priceMax;
    const l = products.filter((p) => p.price <= cap
      && (!onlyStock || p.inStock)
      && (!onlyPromo || (p.originalPrice != null && p.originalPrice > p.price))
      && (!minRating || p.rating >= minRating)
      && (shopsSel.length === 0 || shopsSel.includes(p.shopName ?? ''))
      && (colorsSel.length === 0 || p.colors.some((c) => colorsSel.includes(c))));
    if (sort === 1) l.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    else if (sort === 2) l.sort((x, y) => y.rating - x.rating || y.reviews - x.reviews);
    else if (sort === 3) l.sort((x, y) => x.price - y.price);
    else if (sort === 4) l.sort((x, y) => y.price - x.price);
    else if (sort === 5) l.sort((x, y) => x.name.localeCompare(y.name, 'fr'));
    return l;
  }, [products, price, priceMax, sort, onlyStock, onlyPromo, minRating, shopsSel, colorsSel]);

  return (
    <div className="container collection-container">
      <h1 className="m-page-title">{query ? `« ${query} »` : 'Catégories'}</h1>
      <MobileCatStrip active={activeDep} withAll />
      <div className="breadcrumb">
        <NavButton to="/">Accueil</NavButton>
        <i className="fas fa-chevron-right" />
        <span>{breadcrumbLabel}</span>
        {query && <NavButton to={clearHref} className="link-btn">✕ Effacer la recherche</NavButton>}
      </div>

      <div className={`filter-tabs${baseDep === 'All' ? ' m-hide' : ''}`} style={{ marginBottom: '1.5rem' }}>
        {pills.map((p) => <NavButton key={p.label} to={p.href} className={`tab-btn ${p.active ? 'active' : ''}`}>{p.label}</NavButton>)}
      </div>

      <div className="m-fsbar">
        <button type="button" onClick={() => setSidebarOpen(true)}><i className="fas fa-sliders-h" /> Filtrer{activeFilters > 0 ? ` (${activeFilters})` : ''}</button>
        <label><i className="fas fa-sort-amount-down" /> Trier
          <select value={sort} onChange={(e) => setSort(Number(e.target.value))} aria-label="Trier">{sorts.map((x, i) => <option key={x} value={i}>{x}</option>)}</select>
        </label>
      </div>
      <button type="button" className="filter-toggle-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
        <i className="fas fa-sliders-h" /> Filtres et localisation
      </button>
      {sidebarOpen && <div className="m-backdrop m-filter-backdrop" onClick={() => setSidebarOpen(false)} />}

      <div className="collection-layout">
        <aside className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
          <div className="m-sheet-head m-filter-head"><b>Filtres</b><button type="button" onClick={() => setSidebarOpen(false)} aria-label="Fermer"><i className="fas fa-times" /></button></div>
          <div className="collection-cats"><CategorySidebar active={activeDep} /></div>
          <div className="filter-group location-filter">
            <h4>Localisation de la boutique</h4>
            {nearMe && place.pays !== myCountry && <NavButton to={href(nearMe.code)} className="near-me-btn"><i className="fas fa-location-arrow" /> {`Boutiques de mon pays (${nearMe.count})`}</NavButton>}
            {places.length === 0 ? <p className="loc-empty">Aucune localisation pour cette sélection.</p> : (
              <ul className="loc-list">
                <li><NavButton to={href()} className={`loc-link${!place.pays ? ' active' : ''}`}>Tous les pays</NavButton></li>
                {places.map((c) => (
                  <li key={c.code}>
                    <NavButton to={href(c.code)} className={`loc-link${place.pays === c.code && !place.ville ? ' active' : ''}`}><span className={`fi fi-${c.code.toLowerCase()} country-flag`} /> {countryName(lang, c.name, c.code)} <em>{c.count}</em></NavButton>
                    {open?.code === c.code && c.cities.length > 0 && (
                      <ul className="loc-cities">{c.cities.map((ci) => <li key={ci.slug}><NavButton to={href(c.code, ci.slug)} className={`loc-link${place.ville === ci.slug ? ' active' : ''}`}>{ci.name} <em>{ci.count}</em></NavButton></li>)}</ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="filter-group">
            <h4>Disponibilité</h4>
            <label className="checkbox-label"><input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} /><span>{`En stock (${inStockCount})`}</span></label>
            <label className="checkbox-label"><input type="checkbox" checked={onlyPromo} onChange={(e) => setOnlyPromo(e.target.checked)} /><span>En promotion</span></label>
          </div>
          <div className="filter-group">
            <h4>Prix</h4>
            <div className="price-range">
              <p><span>{formatUsd(0)}</span> — <span>{formatUsd(price ?? priceMax)}</span></p>
              <input type="range" min={0} max={priceMax} value={price ?? priceMax} onChange={(e) => setPrice(Number(e.target.value))} aria-label="Prix maximum" />
            </div>
          </div>
          <div className="filter-group">
            <h4>Note</h4>
            <label className="checkbox-label"><input type="checkbox" checked={minRating === 4} onChange={(e) => setMinRating(e.target.checked ? 4 : 0)} /><span>4 étoiles et plus</span></label>
          </div>
          {shopOptions.length > 1 && (
            <div className="filter-group">
              <h4>Boutique</h4>
              {shopOptions.map(([name, n]) => <label key={name} className="checkbox-label"><input type="checkbox" checked={shopsSel.includes(name)} onChange={() => toggle(shopsSel, setShopsSel, name)} /><span>{name} ({n})</span></label>)}
            </div>
          )}
          {colorOptions.length > 0 && (
            <div className="filter-group">
              <h4>Couleur</h4>
              <div className="color-options">
                {colorOptions.map(([c, n]) => <button key={c} type="button" aria-pressed={colorsSel.includes(c)} className={`color-chip${colorsSel.includes(c) ? ' active' : ''}`} onClick={() => toggle(colorsSel, setColorsSel, c)}>{c} <small>{n}</small></button>)}
              </div>
            </div>
          )}
          {activeFilters > 0 && <button type="button" className="link-btn filter-reset" onClick={reset}>{t('Réinitialiser les filtres ({0})', activeFilters)}</button>}
          <div className="m-filter-foot"><button type="button" className="btn btn-primary" onClick={() => setSidebarOpen(false)}>{shown.length > 1 ? `Voir ${shown.length} produits` : `Voir ${shown.length} produit`}</button></div>
        </aside>

        <div className="products-area">
          <div className="products-toolbar">
            <div className="sort-options">
              <span>Trier :</span>
              {sorts.map((s, i) => <button type="button" key={s} className={`sort-btn${sort === i ? ' active' : ''}`} onClick={() => setSort(i)}>{s}</button>)}
            </div>
            <div className="view-options">
              <button type="button" className={`view-btn${view === 'grid' ? ' active' : ''}`} onClick={() => setView('grid')}><i className="fas fa-th" /></button>
              <button type="button" className={`view-btn${view === 'list' ? ' active' : ''}`} onClick={() => setView('list')}><i className="fas fa-list" /></button>
            </div>
          </div>
          <div className="products-grid">
            {shown.length === 0
              ? <p className="empty-collection">{activeFilters > 0 ? 'Aucun produit ne correspond à ces filtres.' : query ? `Aucun résultat pour « ${query} ». Essayez un autre mot-clé.` : 'Aucun produit dans cette catégorie pour le moment.'}{activeFilters > 0 && <> <button type="button" className="link-btn" onClick={reset}>Réinitialiser les filtres</button></>}</p>
              : shown.map((p) => <ProductCard key={p.id} product={p} now={now} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
