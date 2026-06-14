-- Client hub: contacts, domains, services (renamed from client_assets or created fresh)
-- Safe to re-run in Supabase SQL Editor (idempotent)

alter table clients
  add column if not exists legal_name text,
  add column if not exists primary_website text,
  add column if not exists billing_notes text;

create table if not exists client_contacts (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid not null references clients(id) on delete cascade,
  name             text not null,
  role             text,
  email            text,
  phone            text,
  line_id          text,
  is_primary       boolean not null default false,
  is_billing       boolean not null default false,
  notes            text,
  created_at       timestamptz not null default now()
);

create index if not exists client_contacts_client_idx on client_contacts (client_id);
create unique index if not exists client_contacts_one_primary_idx
  on client_contacts (client_id) where is_primary = true;

alter table client_contacts enable row level security;

drop policy if exists "org members can read client_contacts" on client_contacts;
drop policy if exists "org members can insert client_contacts" on client_contacts;
drop policy if exists "org members can update client_contacts" on client_contacts;
drop policy if exists "org members can delete client_contacts" on client_contacts;

create policy "org members can read client_contacts"
  on client_contacts for select using (organization_id = auth_org_id());
create policy "org members can insert client_contacts"
  on client_contacts for insert with check (organization_id = auth_org_id());
create policy "org members can update client_contacts"
  on client_contacts for update using (organization_id = auth_org_id());
create policy "org members can delete client_contacts"
  on client_contacts for delete using (organization_id = auth_org_id());

create table if not exists client_domains (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  client_id        uuid not null references clients(id) on delete cascade,
  hostname         text not null,
  environment      text not null default 'production',
  registrar        text,
  expires_at       date,
  ssl_expires_at   date,
  dns_managed_by   text,
  status           text not null default 'active',
  notes            text,
  created_at       timestamptz not null default now()
);

create index if not exists client_domains_client_idx on client_domains (client_id);
create unique index if not exists client_domains_hostname_client_idx
  on client_domains (client_id, hostname);

alter table client_domains enable row level security;

drop policy if exists "org members can read client_domains" on client_domains;
drop policy if exists "org members can insert client_domains" on client_domains;
drop policy if exists "org members can update client_domains" on client_domains;
drop policy if exists "org members can delete client_domains" on client_domains;

create policy "org members can read client_domains"
  on client_domains for select using (organization_id = auth_org_id());
create policy "org members can insert client_domains"
  on client_domains for insert with check (organization_id = auth_org_id());
create policy "org members can update client_domains"
  on client_domains for update using (organization_id = auth_org_id());
create policy "org members can delete client_domains"
  on client_domains for delete using (organization_id = auth_org_id());

-- client_assets (0009) may never have been applied: rename OR create client_services
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'client_assets'
  ) then
    alter table client_assets rename to client_services;
  elsif not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'client_services'
  ) then
    create table client_services (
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
  end if;
end $$;

alter table client_services
  add column if not exists provider text,
  add column if not exists service_type text not null default 'other',
  add column if not exists account_name text,
  add column if not exists admin_url text,
  add column if not exists login_url text,
  add column if not exists plan text,
  add column if not exists monthly_cost numeric(12,0),
  add column if not exists renews_at date,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'client_services'
      and column_name = 'related_domain_id'
  ) then
    alter table client_services
      add column related_domain_id uuid references client_domains(id) on delete set null;
  end if;
end $$;

update client_services set login_url = url where url is not null and login_url is null;
update client_services set service_type = case category
  when 'login' then 'login'
  when 'saas'  then 'saas'
  else 'other'
end where service_type = 'other' and category is not null;
update client_services set provider = 'other' where provider is null;

create index if not exists client_services_client_idx on client_services (client_id);

alter table client_services enable row level security;

drop policy if exists "org members can read client_assets" on client_services;
drop policy if exists "org members can insert client_assets" on client_services;
drop policy if exists "org members can update client_assets" on client_services;
drop policy if exists "org members can delete client_assets" on client_services;
drop policy if exists "org members can read client_services" on client_services;
drop policy if exists "org members can insert client_services" on client_services;
drop policy if exists "org members can update client_services" on client_services;
drop policy if exists "org members can delete client_services" on client_services;

create policy "org members can read client_services"
  on client_services for select using (organization_id = auth_org_id());
create policy "org members can insert client_services"
  on client_services for insert with check (organization_id = auth_org_id());
create policy "org members can update client_services"
  on client_services for update using (organization_id = auth_org_id());
create policy "org members can delete client_services"
  on client_services for delete using (organization_id = auth_org_id());

insert into client_contacts (organization_id, client_id, name, email, phone, is_primary, is_billing)
select organization_id, id, name, email, phone, true, true
from clients
where email is not null or phone is not null
  and not exists (
    select 1 from client_contacts cc where cc.client_id = clients.id and cc.is_primary
  );

create or replace function sync_client_primary_contact()
returns trigger language plpgsql as $$
begin
  if new.is_primary then
    update clients
    set email = new.email, phone = coalesce(new.phone, phone)
    where id = new.client_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_client_primary_contact on client_contacts;
create trigger trg_sync_client_primary_contact
after insert or update on client_contacts
for each row when (new.is_primary)
execute function sync_client_primary_contact();
