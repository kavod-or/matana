CREATE TABLE browser_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE groups (
  id TEXT PRIMARY KEY NOT NULL,
  admin_session_id TEXT NOT NULL REFERENCES browser_sessions (id),
  name TEXT NOT NULL,
  budget_min INTEGER NOT NULL CHECK (budget_min >= 0),
  budget_max INTEGER NOT NULL CHECK (budget_max > 0 AND budget_max >= budget_min),
  event_date TEXT,
  drawn_at INTEGER
) STRICT;

CREATE TABLE participants (
  id TEXT PRIMARY KEY NOT NULL,
  group_id TEXT NOT NULL REFERENCES groups (id),
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  UNIQUE (group_id, name_key),
  UNIQUE (group_id, id)
) STRICT;

CREATE TABLE assignments (
  group_id TEXT NOT NULL,
  giver_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  PRIMARY KEY (group_id, giver_id),
  UNIQUE (group_id, recipient_id),
  FOREIGN KEY (group_id, giver_id) REFERENCES participants (group_id, id),
  FOREIGN KEY (group_id, recipient_id) REFERENCES participants (group_id, id),
  CHECK (giver_id <> recipient_id)
) STRICT;
