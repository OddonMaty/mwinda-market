import type { Metadata } from 'next';
import { LegalPage } from '../../components/LegalPage';
import { getLegalPage } from '../../data/source';

export const metadata: Metadata = { title: 'Conditions générales d’utilisation - Mwinda Market', description: "Conditions générales d'utilisation de Mwinda Market : règles d'achat, de paiement, de livraison et de retour pour les clients.", alternates: { canonical: '/conditions' } };
export const revalidate = 30;

export default async function Page() {
  return <LegalPage page={await getLegalPage('conditions')} />;
}
