-- Business OS initial schema + RLS
create extension if not exists "pgcrypto";

create table organizations (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  plan_type    text not null default 'free',
  created_at   timestamptz not null default now()
);

create table profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  organization_id  uuid not null references organizations(id) on delete cascade,
  display_name     text,
  role             text not null default 'owner',
  created_at       timestamptz not null default now()
);

create table clients (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  name             text not null,
  email            text,
  phone            text,
  contract_status  text default 'active',
  notes            text,
  last_contact_at  timestamptz,
  created_at       timestamptz not null default now()
);

create table tasks (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid references clients(id) on delete set null,
  title            text not null,
  description      text,
  due_date         timestamptz,
  priority         smallint default 2,
  importance       smallint default 2,
  status           text not null default 'inbox',
  is_outsourced    boolean not null default false,
  assigned_to      uuid references profiles(id),
  source           text not null default 'manual',
  external_ref     text,
  created_at       timestamptz not null default now(),
  completed_at     timestamptz
);
create index tasks_org_status_due_idx on tasks (organization_id, status, due_date);

create table documents (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid references clients(id) on delete set null,
  doc_type         text not null,
  status           text not null default 'draft',
  amount           numeric(12,0),
  due_date         date,
  storage_path     text,
  issued_at        date,
  created_at       timestamptz not null default now()
);
create index documents_org_status_due_idx on documents (organization_id, status, due_date);

create table google_integrations (
  id                      uuid primary key default gen_random_uuid(),
  profile_id              uuid not null references profiles(id) on delete cascade,
  provider_refresh_token  text not null,
  provider_access_token   text,
  token_expires_at        timestamptz,
  scopes                  text[],
  connected_at            timestamptz not null default now(),
  unique (profile_id)
);

create table ai_briefings (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  profile_id       uuid not null references profiles(id) on delete cascade,
  briefing_date    date not null,
  summary          text not null,
  payload          jsonb,
  created_at       timestamptz not null default now(),
  unique (profile_id, briefing_date)
);

create or replace function auth_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from profiles where id = auth.uid()
$$;

-- RLS
alter table organizations enable row level security;
alter table profiles enable row level security;
alter table clients enable row level security;
alter table tasks enable row level security;
alter table documents enable row level security;
alter table google_integrations enable row level security;
alter table ai_briefings enable row level security;

create policy "org members can read organizations"
  on organizations for select using (id = auth_org_id());

create policy "self profile read"
  on profiles for select using (id = auth.uid());

create policy "org members can read clients"
  on clients for select using (organization_id = auth_org_id());

create policy "org members can insert clients"
  on clients for insert with check (organization_id = auth_org_id());

create policy "org members can update clients"
  on clients for update using (organization_id = auth_org_id());

create policy "org members can read tasks"
  on tasks for select using (organization_id = auth_org_id());

create policy "org members can insert tasks"
  on tasks for insert with check (organization_id = auth_org_id());

create policy "org members can update tasks"
  on tasks for update using (organization_id = auth_org_id());

create policy "org members can read documents"
  on documents for select using (organization_id = auth_org_id());

create policy "org members can insert documents"
  on documents for insert with check (organization_id = auth_org_id());

create policy "org members can update documents"
  on documents for update using (organization_id = auth_org_id());

create policy "self google integration"
  on google_integrations for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "org members can read ai_briefings"
  on ai_briefings for select using (organization_id = auth_org_id());
