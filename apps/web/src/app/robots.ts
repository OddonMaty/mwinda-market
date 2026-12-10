import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mwindamarket.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/compte', '/vendeur', '/commande', '/suivi', '/favoris', '/verifier-email', '/reinitialiser-mot-de-passe', '/connexion-google', '/desabonnement'] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
