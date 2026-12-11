import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header, Footer } from '../../../components/Chrome';
import { ShopProfile } from '../../../components/ShopProfile';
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
  const ld = { '@context': 'https://schema.org', '@type': 'Store', name: shop.name, url: `${SITE}/boutique/${(await params).slug}`, ...(shop.description ? { description: snippet(shop.description, 300) } : {}), ...(shop.city || shop.country ? { address: { '@type': 'PostalAddress', ...(shop.city ? { addressLocality: shop.city } : {}), ...(shop.country ? { addressCountry: shop.country } : {}) } } : {}) };
  return (
    <>
      <JsonLd data={ld} />
      <Header active="" />
      <div className="container shop-page" data-ugc>
        <ShopProfile shop={shop} products={products} now={now} />
      </div>
      <Footer />
    </>
  );
}
