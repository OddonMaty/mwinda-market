# Déploiement de l'API (Hostinger)

- Application Node.js dédiée sur l'hébergement Hostinger, déployée depuis GitHub (`main`) : racine du dépôt, gestionnaire `pnpm`, script de build `build:api`, fichier d'entrée `apps/api/dist/server.js`, Node 22.
- Variables (hPanel, Node.js, variables d'environnement) : `DATABASE_URL` (Neon, URL poolée), `API_SECRET`, `WEB_ORIGIN` (origines du site, séparées par des virgules), `NODE_ENV=production`, `SMTP_URL`, `MAIL_FROM`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, optionnel : Google, WhatsApp, Twilio.
- Les migrations ne s'exécutent pas au démarrage en production : les appliquer à part (dossier `migrations/`).
- Au démarrage, les photos encore hébergées à l'extérieur sont rapatriées dans la base (sans effet s'il n'y en a plus).
- Le site relaie `/api/*` vers cette API via la variable `API_URL` du projet web (lue à la compilation : relancer une compilation après l'avoir changée).
