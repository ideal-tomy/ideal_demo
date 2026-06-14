create table invitations (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  email            text not null,
  role             text not null default 'member',
  token            text not null unique,
  expires_at       timestamptz not null,
  accepted_at      timestamptz,
  created_at       timestamptz not null default now()
);

alter table organizations
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text;

alter table invitations enable row level security;

create policy "org owners can manage invitations"
  on invitations for all
  using (
    organization_id = auth_org_id()
    and exists (
      select 1 from profiles
      where id = auth.uid() and role = 'owner'
    )
  )
  with check (
    organization_id = auth_org_id()
    and exists (
      select 1 from profiles
      where id = auth.uid() and role = 'owner'
    )
  );
