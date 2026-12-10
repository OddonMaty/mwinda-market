/** Aides pour les titres, descriptions et données structurées (référencement). */
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mwindamarket.com';
export const SITE_NAME = 'Mwinda Market';
export const DEFAULT_DESCRIPTION = "Mwinda Market, la marketplace africaine : achetez auprès de boutiques locales, avec livraison dans votre ville. Lancement en République démocratique du Congo, bientôt partout en Afrique.";
export const OG_IMAGE = '/images/brand/mwinda-h-light.png';

/** Adresse complète : les moteurs de recherche et les réseaux sociaux n'acceptent pas les adresses relatives. */
export const abs = (u: string): string => (/^https?:\/\//.test(u) ? u : `${SITE}${u.startsWith('/') ? '' : '/'}${u}`);

/** Texte court pour une description (environ 155 caractères, coupé proprement). */
export function snippet(text: string | null | undefined, max = 155): string {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 60))}…`;
}
