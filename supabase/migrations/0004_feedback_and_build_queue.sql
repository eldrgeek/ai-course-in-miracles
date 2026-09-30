-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ soma-app-template — 0004_feedback_and_build_queue.sql                    ║
-- ║ SOMA-APP-STANDARD §8 (feedback lifecycle) + §15 (privilege-routed        ║
-- ║ feedback queue + admin review page) + §15a (build-request lifecycle,     ║
-- ║ dedupe guard, and Rigg). Ported from Playmaker's                         ║
-- ║ 0025_feedback_widget_queue.sql / 0026-0027/0030_build_requests*.sql,     ║
-- ║ simplified: this template folds Playmaker's separate `changelog` table   ║
-- ║ into build_requests.status='reviewed' (one fewer entity; a forked app    ║
-- ║ with richer changelog needs — release notes, per-entry verdicts — should ║
-- ║ split it back out, same as Playmaker's reference impl).                  ║
-- ║                                                                            ║
-- ║ All writes to `feedback` and `build_requests` go through service-role    ║
-- ║ Netlify functions (never client-direct), so RLS below is a read gate     ║
-- ║ (admin-only), not a write gate.                                          ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

create table if not exists feedback (
  id           uuid primary key default gen_random_uuid(),
  app          text not null,                 -- APP_ID, §15b federation tag
  text         text not null,
  page         text,
  area         text,                          -- data-area origin context, §8 item 3
  name         text,
  email        text,
  element_hint text,
  url          text,
  is_admin     boolean not null default false, -- server-verified at submit time, never client-supplied
  source       text not null default 'widget',
  status       text not null default 'new'
                 check (status in ('new','queued','dismissed','shipped')),
  created_at   timestamptz not null default now()
);

create index if not exists feedback_app_status_idx on feedback (app, status);

alter table feedback enable row level security;

create policy feedback_admin_select on feedback for select
  using (is_app_admin());

create table if not exists build_requests (
  id                uuid primary key default gen_random_uuid(),
  app               text not null,
  requested_by      uuid references auth.users(id),
  requested_at      timestamptz not null default now(),
  feedback_ids      uuid[] not null default '{}',
  item_count        int not null default 0,
  status            text not null default 'requested'
                       check (status in ('requested','in_progress','completed','reviewed','cancelled')),
  started_at        timestamptz,
  completed_at      timestamptz,
  reviewed_at       timestamptz,
  reviewed_by       uuid references auth.users(id),
  last_escalated_at timestamptz,
  notes             text
);

create index if not exists build_requests_app_status_idx on build_requests (app, status);

alter table build_requests enable row level security;

create policy build_requests_admin_select on build_requests for select
  using (is_app_admin());
