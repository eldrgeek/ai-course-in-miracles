-- SOMA-APP-STANDARD §12 — "resume where you left off." One row per user; see
-- src/lib/lastLocation.ts. Extend `detail` (jsonb) for deeper in-document
-- state (scroll offset, cursor position) rather than adding new columns.

create table if not exists last_location (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  path       text not null,
  label      text,
  detail     jsonb,
  updated_at timestamptz not null default now()
);

alter table last_location enable row level security;

create policy last_location_self on last_location for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
