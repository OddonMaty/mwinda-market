import type { Metadata } from 'next';
import { LegalPage } from '../../components/LegalPage';
import { getLegalPage } from '../../data/source';

export const metadata: Metadata = { title: 'Retours et remboursements - Mwinda Market', description: 'Retours et remboursements sur Mwinda Market : conditions, délais de 30 jours et marche à suivre pour être remboursé.', alternates: { canonical: '/remboursement' } };
export const revalidate = 30;

export default async function Page() {
  return <LegalPage page={await getLegalPage('remboursement')} />;
}
