import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header, Footer } from '../../../components/Chrome';
import { ProductCard } from '../../../components/ProductCard';
import { LocalDate } from '../../../components/LocalDate';
import { Place } from '../../../components/Place';
import { T } from '../../../components/I18n';
import { DeliveryInfo } from '../../../components/DeliveryInfo';
import { JsonLd } from '../../../components/JsonLd';
import { getShop } from '../../../data/source';
import { SITE, SITE_NAME, snippet } from '../../../seo';

export const revalidate = 10;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const d = await getShop(slug);
  if (!d) return { title: 'Boutique introuvable - Mwinda Market', robots: { index: false } };
  const where = [d.shop.city, d.shop.country].filter(Boolean).join(', ');
  const title = `${d.shop.name}${where ? ` - ${where}` : ''} | ${SITE_NAME}`;
  const description = snippet(d.shop.description || `${d.shop.name}${where ? `, boutique à ${where}` : ''} sur Mwinda Market : ${d.products.length} produit${d.products.length > 1 ? 's' : ''} avec livraison dans votre ville.`);
  return {
    title, description, alternates: { canonical: `/boutique/${slug}` },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'fr_FR', title, description, url: `${SITE}/boutique/${slug}` },
  };
}

export default async function ShopPage({ params }: Props) {
  const d = await getShop((await params).slug);
  if (!d) notFound();
  const { shop, products } = d;
  const now = Date.now();
  const place = [shop.city, shop.country].filter(Boolean).join(', ');
  const ld = { '@context': 'https://schema.org', '@type': 'Store', name: shop.name, url: `${SITE}/boutique/${(await params).slug}`, ...(shop.description ? { description: snippet(shop.description, 300) } : {}), ...(shop.city || shop.country ? { address: { '@type': 'PostalAddress', ...(shop.city ? { addressLocality: shop.city } : {}), ...(shop.country ? { addressCountry: shop.country } : {}) } } : {}) };
  return (
    <>
      <JsonLd data={ld} />
      <Header active="" />
      <div className="container shop-page" data-ugc>
        <section className="shop-hero-m" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', padding: '1.2rem', border: '1px solid var(--border, #e5e5e5)', borderRadius: 14, background: '#fff' }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--primary, #e98a2b)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '1.8rem', fontWeight: 800 }} aria-hidden>{shop.name.slice(0, 1).toUpperCase()}</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{shop.name}{shop.certified && <span className="badge-certified-inline" style={{ marginLeft: 8 }}><i className="fas fa-check-circle" /> <T>Boutique certifiée Mwinda</T></span>}</h1>
            <p style={{ margin: '0.3rem 0 0', color: '#666', fontSize: '0.9rem' }}>
              {place && <><i className="fas fa-map-marker-alt" /> <Place city={shop.city} country={shop.country} /> · </>}
              <T>Sur Mwinda Market depuis</T> <LocalDate iso={shop.since} />
            </p>
            {shop.description && <p style={{ margin: '0.5rem 0 0' }}>{shop.description}</p>}
          </div>
          {shop.whatsapp && <a className="btn btn-outline" href={`https://wa.me/${shop.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"><i className="fab fa-whatsapp" /> WhatsApp</a>}
        </section>
        <DeliveryInfo delivery={shop.delivery} />
        <h2 style={{ margin: '1.4rem 0 0.8rem', fontSize: '1.15rem' }}><T>Produits de la boutique</T> ({products.length})</h2>
        {products.length
          ? <div className="products-grid">{products.map((p) => <ProductCard key={p.id} product={p} now={now} />)}</div>
          : <p className="empty-collection"><T>Aucun produit publié pour le moment.</T></p>}
      </div>
      <Footer />
    </>
  );
}
