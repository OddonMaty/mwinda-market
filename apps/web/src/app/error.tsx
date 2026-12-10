'use client';

import { useEffect } from 'react';

/** Filet de sécurité : au lieu d'une page blanche, on propose de réessayer ou de revenir à l'accueil. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div style={{ maxWidth: 420 }}>
        <img src="/images/brand/mwinda-h-light.png" alt="Mwinda Market" style={{ height: 40, margin: '0 auto 20px' }} />
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Un problème est survenu</h1>
        <p style={{ color: '#6b7280', marginBottom: 20 }}>La page n’a pas pu s’afficher correctement. Réessayez, ou revenez à l’accueil.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => reset()}>Réessayer</button>
          <a className="btn btn-outline" href="/">Retour à l’accueil</a>
        </div>
        <p style={{ color: '#9ca3af', fontSize: 11, marginTop: 18, wordBreak: 'break-word' }}>{error.message}{error.digest ? ` · ${error.digest}` : ''}</p>
      </div>
    </div>
  );
}
