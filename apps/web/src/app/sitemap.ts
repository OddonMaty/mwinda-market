import type { MetadataRoute } from 'next';
import { getProducts } from '../data/source';

// Lu à chaque demande (et non figé au moment de la construction) : les boutiques et produits changent tout le temps.
export const dynamic = 'force-dynamic';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mwindamarket.com';

const PAGES: { path: string; priority: number; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '', priority: 1, freq: 'daily' },
  { path: '/collection', priority: 0.9, freq: 'daily' },
  { path: '/boutiques', priority: 0.8, freq: 'daily' },
  { path: '/tarifs', priority: 0.6, freq: 'monthly' },
  { path: '/vendeur', priority: 0.6, freq: 'monthly' },
  { path: '/a-propos', priority: 0.5, freq: 'yearly' },
  { path: '/contact', priority: 0.5, freq: 'yearly' },
  { path: '/faq', priority: 0.5, freq: 'monthly' },
  { path: '/livraison', priority: 0.4, freq: 'monthly' },
  { path: '/paiements', priority: 0.4, freq: 'monthly' },
  { path: '/remboursement', priority: 0.4, freq: 'monthly' },
  { path: '/carrieres', priority: 0.3, freq: 'yearly' },
  { path: '/responsabilite-sociale', priority: 0.3, freq: 'yearly' },
  { path: '/conditions', priority: 0.3, freq: 'yearly' },
  { path: '/conditions-vendeur', priority: 0.3, freq: 'yearly' },
  { path: '/confidentialite', priority: 0.3, freq: 'yearly' },
];

async function shopSlugs(): Promise<string[]> {
  const api = process.env.API_URL ?? 'http://localhost:4000';
  try {
    const res = await fetch(`${api}/v1/shops?limit=100`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return [];
    return ((await res.json()) as { shops: { slug: string }[] }).shops.map((s) => s.slug);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [products, shops] = await Promise.all([getProducts(), shopSlugs()]);
  return [
    ...PAGES.map((p) => ({ url: `${SITE}${p.path}`, lastModified: now, changeFrequency: p.freq, priority: p.priority })),
    ...shops.map((slug) => ({ url: `${SITE}/boutique/${encodeURIComponent(slug)}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${SITE}/produit/${p.id}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.6 })),
  ];
}
