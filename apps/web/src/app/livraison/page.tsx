import type { Metadata } from 'next';
import { LegalPage } from '../../components/LegalPage';
import { getLegalPage } from '../../data/source';

export const metadata: Metadata = { title: 'Livraison - Mwinda Market', description: "Livraison sur Mwinda Market : délais, zones desservies et suivi de commande, de la boutique jusqu'à votre porte.", alternates: { canonical: '/livraison' } };
export const revalidate = 30;

export default async function Page() {
  return <LegalPage page={await getLegalPage('livraison')} />;
}
