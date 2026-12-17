import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATABASE_PATH } from '$app/env/private';
import initial from './migrations/001_initial.sql?raw';
import giftIdeas from './migrations/002_gift_ideas.sql?raw';
import adminLinks from './migrations/003_admin_links.sql?raw';
import adminLinkIssuer from './migrations/004_admin_link_issuer.sql?raw';
import excludedPairs from './migrations/005_excluded_pairs.sql?raw';
import invitationTemplate from './migrations/006_invitation_template.sql?raw';

let database: DatabaseSync | undefined;
const migrations = [initial, giftIdeas, adminLinks, adminLinkIssuer, excludedPairs, invitationTemplate];

export function transaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = run();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function db(): DatabaseSync {
  if (database) return database;

  const path = resolve(DATABASE_PATH);
  mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  try {
    connection.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    transaction(connection, () => {
      const row = connection.prepare('PRAGMA user_version').get();
      const version = Number(row?.user_version);
      if (version > migrations.length) throw new Error('The database schema is newer than the application.');
      for (let index = version; index < migrations.length; index += 1) {
        connection.exec(migrations[index]);
        connection.exec('PRAGMA user_version = ' + (index + 1));
      }
      if (!connection.prepare('SELECT 1 FROM admin_link_issuer WHERE id = 1').get()) {
        connection.prepare('INSERT INTO admin_link_issuer (id, secret) VALUES (1, ?)').run(randomBytes(32));
      }
    });
  } catch (error) {
    connection.close();
    throw error;
  }

  database = connection;
  return connection;
}
