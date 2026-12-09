import type { Db } from '../db/client.js';

const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Rapatrie dans la base les photos encore hébergées sur un stockage externe (Vercel Blob).
 * Idempotent : ne traite que les photos sans contenu en base, et n'efface l'adresse externe qu'une fois la copie réussie.
 */
export async function copyRemoteImages(db: Db, fetchFn: typeof fetch = fetch): Promise<{ copied: number; failed: number }> {
  const rows = await db.query<{ id: string; url: string; content_type: string }>('SELECT id, url, content_type FROM uploaded_images WHERE bytes IS NULL AND url IS NOT NULL');
  let copied = 0;
  let failed = 0;
  for (const r of rows) {
    try {
      const res = await fetchFn(r.url, { signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0 || buf.length > MAX_BYTES) throw new Error('taille invalide');
      const type = res.headers.get('content-type')?.split(';')[0]?.trim() || r.content_type;
      await db.query('UPDATE uploaded_images SET bytes = $2, size = $3, content_type = $4, url = NULL WHERE id = $1 AND bytes IS NULL', [r.id, buf, buf.length, type]);
      copied++;
    } catch {
      failed++;
    }
  }
  return { copied, failed };
}
