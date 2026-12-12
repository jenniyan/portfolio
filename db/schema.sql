-- Guestbook notes. Everything guests submit starts as 'pending' and is only
-- served publicly once approved from /admin. Safe to re-run.
create table if not exists guestbook_notes (
  id          integer generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 24),
  message     text not null default '' check (char_length(message) <= 140),
  drawing     text not null default '' check (char_length(drawing) <= 60000),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ip_hash     text not null,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz,
  check (message <> '' or drawing <> '')
);

create index if not exists guestbook_notes_status_created_idx
  on guestbook_notes (status, created_at);
