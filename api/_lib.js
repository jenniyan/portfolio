// Shared by the API routes. The leading underscore keeps Vercel from exposing
// this file as an endpoint.
import pg from 'pg';
import { createHash, timingSafeEqual } from 'node:crypto';

let pool;
export const db = () => (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 }));

export const sha256 = text => createHash('sha256').update(text).digest();

export const toNote = row => ({
  id: row.id, name: row.name, message: row.message, drawing: row.drawing,
  status: row.status, ts: row.created_at.getTime(),
});

export const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers });

export function isAdmin(request) {
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 16) return false; // fail closed if unset or guessable
  const given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  return timingSafeEqual(sha256(given), sha256(password));
}
