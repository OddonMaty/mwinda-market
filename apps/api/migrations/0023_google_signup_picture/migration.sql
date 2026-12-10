-- Photo du compte Google, reprise à la création du compte.
ALTER TABLE google_signups ADD COLUMN IF NOT EXISTS picture TEXT;
