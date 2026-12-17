#!/usr/bin/env node
import { createHash, randomBytes } from 'node:crypto';
import { statSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const usage = `Usage:
  matana-cli sessions list
  matana-cli sessions show <round-id>
  matana-cli sessions restore-admin <round-id> --yes
  matana-cli sessions delete <round-id> --yes

Reads DATABASE_PATH (default: data/matana.sqlite).
The restore-admin command uses ORIGIN and replaces the current admin link.
The delete command permanently removes the round and its participant data.`;

const roundSummary = `
  SELECT groups.id, groups.name, groups.budget_min AS budgetMinCents,
         groups.budget_max AS budgetMaxCents, groups.event_date AS eventDate,
         groups.drawn_at AS drawnAt,
         (SELECT COUNT(*) FROM participants WHERE group_id = groups.id) AS participantCount
  FROM groups
`;

function showSession(db, id) {
  const round = db.prepare(roundSummary + ' WHERE groups.id = ?').get(id);
  if (!round) throw new Error('Round not found.');

  const participants = db.prepare(
    'SELECT name FROM participants WHERE group_id = ? ORDER BY rowid'
  ).all(id).map(({ name }) => name);
  const exclusions = db.prepare(`
    SELECT first.name AS firstName, second.name AS secondName
    FROM excluded_pairs AS pair
    JOIN participants AS first ON first.group_id = pair.group_id AND first.id = pair.first_id
    JOIN participants AS second ON second.group_id = pair.group_id AND second.id = pair.second_id
    WHERE pair.group_id = ?
    ORDER BY first.rowid, second.rowid
  `).all(id);

  return { ...round, participants, exclusions };
}

function restoreAdminLink(db, id) {
  const origin = URL.parse(process.env.ORIGIN ?? '');
  if (!origin || !['http:', 'https:'].includes(origin.protocol) ||
      origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('Set ORIGIN to the public HTTP or HTTPS origin before restoring an admin link.');
  }

  const key = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(key).digest('hex');
  const adminUrl = new URL('/round/' + encodeURIComponent(id), origin);
  adminUrl.searchParams.set('key', key);
  const result = db.prepare(`
    UPDATE groups SET admin_key_hash = ?, legacy_admin_session_id = NULL WHERE id = ?
  `).run(hash, id);
  if (!result.changes) throw new Error('Round not found.');
  return { adminUrl: adminUrl.href };
}

function deleteSession(db, id) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM assignments WHERE group_id = ?').run(id);
    // Participant deletion also cascades to excluded pairs.
    db.prepare('DELETE FROM participants WHERE group_id = ?').run(id);
    const result = db.prepare('DELETE FROM groups WHERE id = ?').run(id);
    if (!result.changes) throw new Error('Round not found.');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { deleted: id };
}

function run(args) {
  if (!args.length || (args.length === 1 && args[0] === '--help')) {
    console.log(usage);
    return;
  }

  const [resource, command, id, flag] = args;
  const list = command === 'list' && args.length === 2;
  const show = command === 'show' && id && args.length === 3;
  const confirmed = Boolean(id && flag === '--yes' && args.length === 4);
  const restore = command === 'restore-admin' && confirmed;
  const remove = command === 'delete' && confirmed;
  if (resource !== 'sessions' || !(list || show || restore || remove)) throw new Error(usage);

  const path = process.env.DATABASE_PATH ?? 'data/matana.sqlite';
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Database file not found. Set DATABASE_PATH to an initialized matana database.');
  }
  using db = new DatabaseSync(path, { readOnly: !(restore || remove), enableForeignKeyConstraints: true });
  db.exec('PRAGMA busy_timeout = 5000');
  if (db.prepare('PRAGMA user_version').get().user_version < 5) {
    throw new Error('Start matana to initialize or upgrade the database before running this command.');
  }

  const result = list
    ? db.prepare(roundSummary + ' ORDER BY groups.rowid DESC').all()
    : show ? showSession(db, id)
      : restore ? restoreAdminLink(db, id) : deleteSession(db, id);
  console.log(JSON.stringify(result, null, 2));
}

try {
  run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
