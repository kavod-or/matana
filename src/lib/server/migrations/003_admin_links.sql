ALTER TABLE groups ADD COLUMN legacy_admin_session_id TEXT REFERENCES browser_sessions (id);
UPDATE groups SET legacy_admin_session_id = admin_session_id;
ALTER TABLE groups DROP COLUMN admin_session_id;

ALTER TABLE groups ADD COLUMN admin_key_hash TEXT CHECK (
  (admin_key_hash IS NOT NULL AND legacy_admin_session_id IS NULL)
  OR (admin_key_hash IS NULL AND legacy_admin_session_id IS NOT NULL)
);
CREATE UNIQUE INDEX groups_admin_key_hash ON groups (admin_key_hash);
