-- Sign in with Google (parents). The Google account id, once linked; email/password login keeps working.
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS google_sub text UNIQUE;
