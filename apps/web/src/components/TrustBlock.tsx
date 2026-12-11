'use client';
import Link from 'next/link';
import { BadgeCheck, Lock, PackageCheck, RotateCcw, Store } from 'lucide-react';
import { useI18n } from './I18n';

/** Garanties et informations sur le vendeur, affichées près du bouton d'achat. */
export function TrustBlock({ shopName, shopSlug, certified, place }: { shopName?: string; shopSlug?: string; certified?: boolean; place?: string | null }) {
  const { t } = useI18n();
  return (
    <section className="trust-block" aria-label={t('Garanties')}>
      {shopName && (
        <div className="trust-seller">
          <span className="trust-ico"><Store aria-hidden /></span>
          <div>
            <b>{shopSlug ? <Link href={`/boutique/${shopSlug}`}>{shopName}</Link> : shopName}</b>
            <small>{[certified ? t('Boutique certifiée Mwinda') : t('Boutique partenaire'), place].filter(Boolean).join(' · ')}</small>
          </div>
          {certified && <BadgeCheck className="trust-cert" aria-hidden />}
        </div>
      )}
      <ul>
        <li><Lock aria-hidden /><span><b>{t('Paiement sécurisé')}</b> {t('par Mobile Money')}</span></li>
        <li><RotateCcw aria-hidden /><span><b>{t('Retours sous 30 jours')}</b> · <Link href="/remboursement">{t('voir les conditions')}</Link></span></li>
        <li><PackageCheck aria-hidden /><span>{t('Suivi de votre commande dans Mon compte')}</span></li>
      </ul>
    </section>
  );
}
