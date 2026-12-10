import type { Metadata } from 'next';
import { LegalPage } from '../../components/LegalPage';
import { getLegalPage } from '../../data/source';

export const metadata: Metadata = { title: 'Politique de confidentialité - Mwinda Market', description: 'Comment Mwinda Market collecte, utilise et protège vos données personnelles, et comment exercer vos droits.', alternates: { canonical: '/confidentialite' } };
export const revalidate = 30;

export default async function Page() {
  return <LegalPage page={await getLegalPage('confidentialite')} />;
}
