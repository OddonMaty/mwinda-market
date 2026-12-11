import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header, Footer } from '../../../components/Chrome';
import { ProductDetail } from '../../../components/ProductDetail';
import { JsonLd } from '../../../components/JsonLd';
import { getProducts } from '../../../data/source';
import { departmentLabels, productImageUrl } from '../../../lib';
import { SITE, SITE_NAME, abs, snippet } from '../../../seo';

export const dynamic = 'force-dynamic';

type Params = Promise<{ id: string }>;
const place = (p: { city?: string | null; countryName?: string | null }) => (p.city ? `à ${p.city}` : p.countryName ? `en ${p.countryName}` : '');

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const p = (await getProducts()).find((x) => x.id === Number(id));
  if (!p) return { title: 'Produit introuvable - Mwinda Market', robots: { index: false } };
  const where = place(p);
  const title = `${p.name}${p.category ? ` - ${p.category}` : ''} | ${SITE_NAME}`;
  const description = snippet(`${p.name} à ${p.price} $${p.shopName ? `, vendu par ${p.shopName}` : ''}${where ? ` ${where}` : ''}. ${p.description}`);
  const image = abs(productImageUrl(p.image, 1200, 630));
  return {
    title, description, alternates: { canonical: `/produit/${p.id}` },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'fr_FR', title, description, url: `${SITE}/produit/${p.id}`, images: [{ url: image, alt: p.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const products = await getProducts();
  const product = products.find((p) => p.id === Number(id));
  if (!product) notFound();
  const score = (p: typeof product) =>
    (p.category === product.category ? 6 : 0) + (p.department === product.department ? 3 : 0)
    + p.tags.filter((t) => product.tags.includes(t)).length + (p.shopSlug && p.shopSlug === product.shopSlug ? 1 : 0)
    + (1 - Math.min(1, Math.abs(p.price - product.price) / Math.max(product.price, 1))) + (p.inStock ? 0.5 : -5);
  const others = products.filter((p) => p.id !== product.id);
  const related = others.filter((p) => p.department === product.department || p.category === product.category).sort((a, b) => score(b) - score(a) || b.rating - a.rating).slice(0, 4);
  const relatedIds = new Set(related.map((p) => p.id));
  const fromShop = product.shopSlug ? others.filter((p) => p.shopSlug === product.shopSlug && !relatedIds.has(p.id) && p.inStock).slice(0, 4) : [];
  const images = [product.image, ...(product.images ?? [])].filter(Boolean).map((i) => abs(productImageUrl(i, 1200, 1200)));
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: product.name, description: snippet(product.description, 500), sku: product.sku, category: departmentLabels[product.department] ?? product.department,
    ...(images.length ? { image: images } : {}),
    ...(product.shopName ? { brand: { '@type': 'Brand', name: product.shopName } } : {}),
    ...(product.reviews > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviews } } : {}),
    offers: {
      '@type': 'Offer', url: `${SITE}/produit/${product.id}`, priceCurrency: 'USD', price: product.price.toFixed(2),
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition',
      ...(product.shopName ? { seller: { '@type': 'Organization', name: product.shopName, ...(product.shopSlug ? { url: `${SITE}/boutique/${product.shopSlug}` } : {}) } } : {}),
    },
  };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE },
    { '@type': 'ListItem', position: 2, name: departmentLabels[product.department] ?? 'Produits', item: `${SITE}/collection?dep=${encodeURIComponent(product.department)}` },
    { '@type': 'ListItem', position: 3, name: product.name, item: `${SITE}/produit/${product.id}` },
  ] };
  return (
    <>
      <JsonLd data={ld} />
      <JsonLd data={crumbs} />
      <Header active="collection" />
      <ProductDetail product={product} related={related} fromShop={fromShop} now={Date.now()} />
      <Footer />
    </>
  );
}
