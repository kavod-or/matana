import { db } from '#lib/server/db.ts';

export function GET() {
  db().prepare('SELECT 1 FROM groups LIMIT 1').get();
  return Response.json({ status: 'ok' });
}
