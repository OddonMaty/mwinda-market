/** Données structurées (schema.org) lues par Google : prix, disponibilité, avis… Le « < » est échappé pour éviter toute injection. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
