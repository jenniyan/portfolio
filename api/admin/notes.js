// Admin moderation API. Every request needs the ADMIN_PASSWORD bearer token.
import { db, isAdmin, json, toNote } from '../_lib.js';

const STATUSES = ['pending', 'approved', 'rejected'];
const unauthorized = () => json({ error: 'Wrong password.' }, 401);

// 60 stays under Vercel's 4.5MB response limit at the maximum drawing size.
export async function GET(request) {
  if (!isAdmin(request)) return unauthorized();
  const status = new URL(request.url).searchParams.get('status') || 'pending';
  if (!STATUSES.includes(status)) return json({ error: 'Unknown status.' }, 400);
  const order = status === 'pending' ? 'asc' : 'desc'; // review the oldest first
  const { rows } = await db().query(
    `select * from guestbook_notes where status = $1 order by created_at ${order} limit 60`,
    [status],
  );
  return json(rows.map(toNote), 200, { 'Cache-Control': 'no-store' });
}

export async function PATCH(request) {
  if (!isAdmin(request)) return unauthorized();
  const { id, status } = await request.json().catch(() => ({}));
  if (!Number.isInteger(id) || !['approved', 'rejected'].includes(status)) {
    return json({ error: 'Invalid request.' }, 400);
  }
  const { rowCount } = await db().query(
    'update guestbook_notes set status = $2, reviewed_at = now() where id = $1',
    [id, status],
  );
  return rowCount ? json({ ok: true }) : json({ error: 'Note not found.' }, 404);
}
