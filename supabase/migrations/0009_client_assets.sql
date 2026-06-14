-- Client bookmarks: logins, SaaS, project URLs
create table client_assets (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid not null references clients(id) on delete cascade,
  label            text not null,
  url              text,
  username         text,
  password_hint    text,
  category         text not null default 'login',
  notes            text,
  created_at       timestamptz not null default now()
);

create index client_assets_client_idx on client_assets (client_id);

alter table client_assets enable row level security;

create policy "org members can read client_assets"
  on client_assets for select using (organization_id = auth_org_id());

create policy "org members can insert client_assets"
  on client_assets for insert with check (organization_id = auth_org_id());

create policy "org members can update client_assets"
  on client_assets for update using (organization_id = auth_org_id());

create policy "org members can delete client_assets"
  on client_assets for delete using (organization_id = auth_org_id());
