import { getConfig } from './config/env.js';
import { buildApp } from './app.js';
import { createPgDb } from './db/client.js';
import { migrate } from './db/migrate.js';
import { buildDeps } from './bootstrap.js';
import { fileURLToPath } from 'node:url';
import { copyRemoteImages } from './services/image-copy.js';

async function main(): Promise<void> {
  const config = getConfig();
  const db = createPgDb(config.DATABASE_URL);
  if (config.NODE_ENV !== 'production') await migrate(db, fileURLToPath(new URL('../migrations', import.meta.url)));
  const app = await buildApp(config, buildDeps(config, db));

  try {
    const address = await app.listen({
      port: config.PORT,
      host: config.HOST,
    });
    app.log.info({ address }, `Server running at ${address}`);
    // Rapatrie en base les photos restées sur un stockage externe (ne fait rien s'il n'y en a plus).
    void copyRemoteImages(db).then((r) => { if (r.copied || r.failed) app.log.info(r, 'Photos rapatriées en base'); }).catch((e) => app.log.error(e, 'Rapatriement des photos impossible'));
  } catch (err) {
    app.log.error(err, 'Failed to start server');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

