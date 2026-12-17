import { randomInt, randomUUID } from 'node:crypto';
import { MATANA_PARTICIPANT_LIMIT, MATANA_ROUND_LIMIT } from '$app/env/private';
import { db, transaction } from './db';
import { hashLinkKey, isLinkKey, newLinkKey } from './link-keys';

type Round = {
  id: string;
  name: string;
  budget_min: number;
  budget_max: number;
  event_date: string | null;
  invitation_template: string | null;
  drawn_at: number | null;
};

type Participant = { id: string; name: string };
type ExcludedPair = { first_id: string; second_id: string };
type RestoredRound = Pick<Round, 'id' | 'name' | 'drawn_at'>;
type LinkRow = { name: string; token: string };
type Ticket = Pick<Round, 'budget_min' | 'budget_max'> & {
  recipient_name: string;
  recipient_gift_ideas: string;
  own_gift_ideas: string;
  own_name: string;
};

export function createRound(
  id: string, key: string, name: string, min: number, max: number, date: string | null
) {
  return transaction(db(), () => {
    if (adminRound(id, key)) return 'created';
    if (MATANA_ROUND_LIMIT > 0) {
      const count = db().prepare('SELECT COUNT(*) AS count FROM groups').get()?.count;
      if (Number(count) >= MATANA_ROUND_LIMIT) return 'full';
    }

    const result = db().prepare(`
      INSERT INTO groups (id, admin_key_hash, name, budget_min, budget_max, event_date)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `).run(id, hashLinkKey(key), name, min, max, date);
    return result.changes > 0 ? 'created' : 'conflict';
  });
}

export function listLegacyRounds(session: string) {
  return db().prepare(`
    SELECT id, name, drawn_at FROM groups WHERE legacy_admin_session_id = ? ORDER BY rowid DESC
  `).all(session) as RestoredRound[];
}

export function legacyRoundName(id: string, session: string) {
  return db().prepare('SELECT name FROM groups WHERE id = ? AND legacy_admin_session_id = ?')
    .get(id, session)?.name as string | undefined;
}

export function claimLegacyRound(id: string, session: string, key: string) {
  return db().prepare(`
    UPDATE OR IGNORE groups SET admin_key_hash = ?, legacy_admin_session_id = NULL
    WHERE id = ? AND legacy_admin_session_id = ?
  `).run(hashLinkKey(key), id, session).changes > 0;
}

export function adminRound(id: string, key: string) {
  if (!isLinkKey(key)) return undefined;
  return db().prepare(`
    SELECT id, name, budget_min, budget_max, event_date, drawn_at, invitation_template
    FROM groups WHERE id = ? AND admin_key_hash = ?
  `).get(id, hashLinkKey(key)) as Round | undefined;
}

export function participants(round: string) {
  return db().prepare(
    'SELECT id, name FROM participants WHERE group_id = ? ORDER BY rowid'
  ).all(round) as Participant[];
}

function isOpen(round: string) {
  return Boolean(db().prepare(
    'SELECT 1 FROM groups WHERE id = ? AND drawn_at IS NULL'
  ).get(round));
}

export function saveInvitationTemplate(round: string, template: string | null) {
  return db().prepare('UPDATE groups SET invitation_template = ? WHERE id = ?')
    .run(template, round).changes > 0;
}

export function setBudget(round: string, min: number, max: number) {
  const result = db().prepare(`
    UPDATE groups SET budget_min = ?, budget_max = ? WHERE id = ? AND drawn_at IS NULL
  `).run(min, max, round);
  return result.changes ? undefined : 'budgetLocked' as const;
}

export function saveParticipant(round: string, name: string, id?: string) {
  const nameKey = name.normalize('NFKC').toLocaleLowerCase('de');
  if (!name || name.length > 80) return 'invalidParticipantName' as const;

  return transaction(db(), () => {
    if (!isOpen(round)) return 'participantsLocked' as const;

    const duplicate = db().prepare(`
      SELECT 1 FROM participants WHERE group_id = ? AND name_key = ? AND id <> ?
    `).get(round, nameKey, id ?? '');
    if (duplicate) return 'duplicateParticipant' as const;

    if (id === undefined) {
      if (MATANA_PARTICIPANT_LIMIT > 0) {
        const count = db().prepare('SELECT COUNT(*) AS count FROM participants WHERE group_id = ?')
          .get(round)?.count;
        if (Number(count) >= MATANA_PARTICIPANT_LIMIT) return 'participantLimit' as const;
      }

      db().prepare(
        'INSERT INTO participants (id, group_id, name, name_key) VALUES (?, ?, ?, ?)'
      ).run(randomUUID(), round, name, nameKey);
    } else {
      const result = db().prepare(
        'UPDATE participants SET name = ?, name_key = ? WHERE group_id = ? AND id = ?'
      ).run(name, nameKey, round, id);
      if (!result.changes) return 'participantUnavailable' as const;
    }
  });
}

export function removeParticipant(round: string, id: string) {
  return transaction(db(), () => {
    if (!isOpen(round)) return 'participantsLocked' as const;
    db().prepare('DELETE FROM participants WHERE group_id = ? AND id = ?').run(round, id);
  });
}

export function excludedPairs(round: string) {
  return db().prepare(`
    SELECT first_id, second_id FROM excluded_pairs WHERE group_id = ? ORDER BY first_id, second_id
  `).all(round) as ExcludedPair[];
}

export function changeExcludedPair(round: string, first: string, second: string, add: boolean) {
  const [firstId, secondId] = [first, second].sort();
  return transaction(db(), () => {
    if (!isOpen(round)) return 'exclusionsLocked' as const;
    const count = db().prepare(
      'SELECT COUNT(*) AS count FROM participants WHERE group_id = ? AND id IN (?, ?)'
    ).get(round, firstId, secondId)?.count;
    if (count !== 2) return 'invalidExclusion' as const;

    if (add) {
      db().prepare(`
        INSERT INTO excluded_pairs (group_id, first_id, second_id) VALUES (?, ?, ?)
        ON CONFLICT DO NOTHING
      `).run(round, firstId, secondId);
    } else {
      db().prepare(
        'DELETE FROM excluded_pairs WHERE group_id = ? AND first_id = ? AND second_id = ?'
      ).run(round, firstId, secondId);
    }
  });
}

function shuffle<T>(values: T[]) {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1);
    [values[index], values[swap]] = [values[swap], values[index]];
  }
  return values;
}

function drawRecipients(ids: string[], exclusions: ExcludedPair[]) {
  const recipients = [...ids];
  if (!exclusions.length) {
    do {
      shuffle(recipients);
    } while (recipients.some((recipient, index) => recipient === ids[index]));
    return recipients;
  }

  const blocked = new Map(ids.map((id) => [id, new Set([id])]));
  for (const { first_id, second_id } of exclusions) {
    blocked.get(first_id)!.add(second_id);
    blocked.get(second_id)!.add(first_id);
  }

  // Try random permutations before searching for a valid matching.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    shuffle(recipients);
    if (recipients.every((recipient, index) => !blocked.get(ids[index])!.has(recipient))) {
      return recipients;
    }
  }

  const recipientByGiver = new Map<string, string>();
  const giverByRecipient = new Map<string, string>();
  for (const start of shuffle([...ids])) {
    shuffle(recipients);
    const queue = [start];
    const previousGiver = new Map<string, string>();
    let freeRecipient: string | undefined;

    // Find a path to a free recipient, rerouting existing matches when necessary.
    for (let index = 0; index < queue.length && freeRecipient === undefined; index += 1) {
      const giver = queue[index];
      for (const recipient of recipients) {
        if (previousGiver.has(recipient) || blocked.get(giver)!.has(recipient)) continue;
        previousGiver.set(recipient, giver);
        const assignedGiver = giverByRecipient.get(recipient);
        if (assignedGiver === undefined) {
          freeRecipient = recipient;
          break;
        }
        queue.push(assignedGiver);
      }
    }
    if (freeRecipient === undefined) return;

    while (freeRecipient !== undefined) {
      const giver = previousGiver.get(freeRecipient)!;
      const previousRecipient = recipientByGiver.get(giver);
      recipientByGiver.set(giver, freeRecipient);
      giverByRecipient.set(freeRecipient, giver);
      freeRecipient = previousRecipient;
    }
  }
  return ids.map((id) => recipientByGiver.get(id)!);
}

export function drawRound(round: string) {
  return transaction(db(), () => {
    if (!isOpen(round)) return;

    const givers = participants(round);
    if (givers.length < 3) return 'minimumParticipants' as const;

    const recipients = drawRecipients(givers.map(({ id }) => id), excludedPairs(round));
    if (!recipients) return 'impossibleDraw' as const;

    const addAssignment = db().prepare(`
      INSERT INTO assignments (group_id, giver_id, recipient_id, token) VALUES (?, ?, ?, ?)
    `);
    for (const [index, giver] of givers.entries()) {
      addAssignment.run(round, giver.id, recipients[index], newLinkKey());
    }
    db().prepare('UPDATE groups SET drawn_at = ? WHERE id = ?').run(Date.now(), round);
  });
}

export function ticketLinks(round: string, origin: string) {
  const rows = db().prepare(`
    SELECT giver.name, assignments.token
    FROM assignments JOIN participants AS giver ON giver.id = assignments.giver_id
    WHERE assignments.group_id = ? ORDER BY giver.rowid
  `).all(round) as LinkRow[];
  return rows.map(({ name, token }) => ({
    name,
    url: new URL('/ticket?' + new URLSearchParams({ name, key: token }), origin).href
  }));
}

export function ticketFor(token: string) {
  if (!isLinkKey(token)) return undefined;
  return db().prepare(`
    SELECT recipient.name AS recipient_name, recipient.gift_ideas AS recipient_gift_ideas,
           giver.name AS own_name, giver.gift_ideas AS own_gift_ideas,
           groups.budget_min, groups.budget_max
    FROM assignments
    JOIN participants AS giver ON giver.id = assignments.giver_id
    JOIN participants AS recipient ON recipient.id = assignments.recipient_id
    JOIN groups ON groups.id = assignments.group_id
    WHERE assignments.token = ? AND groups.drawn_at IS NOT NULL
  `).get(token) as Ticket | undefined;
}

export function saveGiftIdeas(token: string, giftIdeas: string) {
  if (!isLinkKey(token)) return false;
  const result = db().prepare(`
    UPDATE participants SET gift_ideas = ?
    WHERE id = (
      SELECT assignments.giver_id FROM assignments
      JOIN groups ON groups.id = assignments.group_id
      WHERE assignments.token = ? AND groups.drawn_at IS NOT NULL
    )
  `).run(giftIdeas, token);
  return result.changes > 0;
}
