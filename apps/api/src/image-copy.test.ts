import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createPgliteDb, type Db } from './db/client.js';
import { migrate } from './db/migrate.js';
import { copyRemoteImages } from './services/image-copy.js';

let db: Db;
before(async () => { db = createPgliteDb(new PGlite()); await migrate(db, fileURLToPath(new URL('../migrations', import.meta.url))); });
after(async () => { await db.close(); });

describe('Rapatriement des photos externes', () => {
  it('copie les photos en base, garde celles qui échouent, et ne refait rien au second passage', async () => {
    const shop = (await db.query<{ id: string }>('SELECT id FROM shops LIMIT 1'))[0]?.id ?? null;
    await db.query('INSERT INTO uploaded_images(id, shop_id, content_type, url, size) VALUES ($1,$2,$3,$4,$5)', ['img-ok', shop, 'image/jpeg', 'https://blob.example/ok.jpg', 3]);
    await db.query('INSERT INTO uploaded_images(id, shop_id, content_type, url, size) VALUES ($1,$2,$3,$4,$5)', ['img-ko', shop, 'image/jpeg', 'https://blob.example/ko.jpg', 3]);
    const f = (async (u: string | URL | Request) => String(u).includes('ok') ? new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { 'content-type': 'image/png' } }) : new Response('x', { status: 404 })) as typeof fetch;
    assert.deepEqual(await copyRemoteImages(db, f), { copied: 1, failed: 1 });
    const ok = (await db.query<{ bytes: Buffer; url: string | null; size: number; content_type: string }>("SELECT bytes, url, size, content_type FROM uploaded_images WHERE id = 'img-ok'"))[0]!;
    assert.equal(ok.bytes.length, 4); assert.equal(ok.url, null); assert.equal(ok.content_type, 'image/png');
    assert.ok((await db.query<{ url: string | null }>("SELECT url FROM uploaded_images WHERE id = 'img-ko'"))[0]!.url);
    assert.deepEqual(await copyRemoteImages(db, f), { copied: 0, failed: 1 });
  });
});
