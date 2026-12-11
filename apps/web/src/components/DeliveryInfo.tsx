'use client';
import { MapPin, Timer, Truck, Info } from 'lucide-react';
import type { Delivery } from '../data/source';
import { useI18n } from './I18n';
import { Price } from './Locale';

/** Conditions de livraison d'une boutique : zones desservies, délai estimé, frais. */
export function DeliveryInfo({ delivery, compact = false }: { delivery: Delivery | null | undefined; compact?: boolean }) {
  const { t } = useI18n();
  const d = delivery;
  const days = d && (d.daysMin != null || d.daysMax != null)
    ? (d.daysMin != null && d.daysMax != null && d.daysMin !== d.daysMax ? `${d.daysMin} – ${d.daysMax}` : String(d.daysMax ?? d.daysMin))
    : null;
  const rows: { icon: typeof Truck; label: string; value: React.ReactNode }[] = [
    { icon: MapPin, label: t('Zones desservies'), value: d?.zones || t('À convenir avec la boutique') },
    { icon: Timer, label: t('Délai estimé'), value: days ? `${days} ${t('jours')}` : t('À convenir avec la boutique') },
    { icon: Truck, label: t('Frais de livraison'), value: d?.feeUsd == null ? t('À convenir avec la boutique') : d.feeUsd === 0 ? t('Livraison gratuite') : <Price usd={d.feeUsd} /> },
  ];
  return (
    <section className={`delivery-info${compact ? ' delivery-compact' : ''}`} aria-label={t('Livraison')}>
      <h3><Truck aria-hidden /> {t('Livraison')}</h3>
      <dl>
        {rows.map((r) => (
          <div key={r.label}><dt><r.icon aria-hidden />{r.label}</dt><dd>{r.value}</dd></div>
        ))}
      </dl>
      {d?.note && <p className="delivery-note"><Info aria-hidden />{d.note}</p>}
    </section>
  );
}
