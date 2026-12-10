import type { Metadata } from 'next';
import { LegalPage } from '../../components/LegalPage';
import { getLegalPage } from '../../data/source';

export const metadata: Metadata = { title: 'Conditions générales boutique - Mwinda Market', description: 'Conditions générales applicables aux boutiques de Mwinda Market : inscription, commissions, livraison, paiements et responsabilités.', alternates: { canonical: '/conditions-vendeur' } };
export const revalidate = 30;

export default async function Page() {
  return <LegalPage page={await getLegalPage('conditions-vendeur')} />;
}
