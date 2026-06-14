create table google_sync_state (
  profile_id          uuid primary key references profiles(id) on delete cascade,
  organization_id     uuid not null references organizations(id) on delete cascade,
  unreplied_count     int not null default 0,
  unreplied_threads   jsonb,
  calendar_events     jsonb,
  tasks_imported      int not null default 0,
  synced_at           timestamptz not null default now()
);

alter table google_sync_state enable row level security;

create policy "self google sync state"
  on google_sync_state for all
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
