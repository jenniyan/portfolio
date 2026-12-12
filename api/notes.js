// Public guestbook API: read approved notes, submit a new one for review.
import { db, json, sha256, toNote } from './_lib.js';

const WALL_SLOTS = 54; // see guestroom.js
const MAX_BODY = 100_000, MAX_DRAWING = 60_000;
const MAX_PER_IP_HOUR = 5, MAX_PENDING = 200;

export async function GET() {
  const { rows } = await db().query(
    `select * from guestbook_notes where status = 'approved' order by created_at desc limit $1`,
    [WALL_SLOTS],
  );
  const notes = rows.reverse().map(toNote).map(({ status, ...note }) => note);
  return json(notes, 200, { 'Cache-Control': 'public, s-maxage=30' });
}

const clean = (value, max) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';

// Guests' drawings end up in <img> tags, so accept only real base64 JPEG data URLs.
function validDrawing(drawing) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(drawing);
  if (!match || drawing.length > MAX_DRAWING) return false;
  const bytes = Buffer.from(match[1], 'base64');
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: 'That drawing is too big.' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'Invalid request.' }, 400); }
  if (!body || typeof body !== 'object') return json({ error: 'Invalid request.' }, 400);

  const name = clean(body.name, 24) || 'anonymous';
  const message = clean(body.message, 140);
  const drawing = typeof body.drawing === 'string' ? body.drawing : '';
  if (!message && !drawing) return json({ error: 'Draw or write something first!' }, 400);
  if (drawing && !validDrawing(drawing)) return json({ error: 'That drawing could not be read.' }, 400);

  // Vercel sets x-forwarded-for itself, so clients can't spoof it. Only a salted hash is stored.
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const ipHash = sha256(`${process.env.ADMIN_PASSWORD}:${ip}`).toString('hex');
  const { rows: [usage] } = await db().query(
    `select count(*) filter (where ip_hash = $1 and created_at > now() - interval '1 hour')::int as mine,
            count(*) filter (where status = 'pending')::int as pending
     from guestbook_notes`,
    [ipHash],
  );
  if (usage.mine >= MAX_PER_IP_HOUR) return json({ error: "You've left a lot of notes! Try again later." }, 429);
  if (usage.pending >= MAX_PENDING) return json({ error: 'The guestbook is full right now. Try again later.' }, 429);

  await db().query(
    'insert into guestbook_notes (name, message, drawing, ip_hash) values ($1, $2, $3, $4)',
    [name, message, drawing, ipHash],
  );
  return json({ ok: true }, 201);
}
