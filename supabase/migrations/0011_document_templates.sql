-- Document templates, issuer profiles, numbering (idempotent)

alter table clients
  add column if not exists billing_postal_code text,
  add column if not exists billing_address text,
  add column if not exists billing_recipient text;

create table if not exists issuer_profiles (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references organizations(id) on delete cascade,
  company_name        text not null,
  representative_name text,
  postal_code         text,
  address             text,
  invoice_reg_number  text,
  bank_name           text,
  bank_branch         text,
  bank_account_type   text,
  bank_account_number text,
  bank_account_holder text,
  default_notes       text[],
  created_at          timestamptz not null default now(),
  unique (organization_id)
);

create index if not exists issuer_profiles_org_idx on issuer_profiles (organization_id);

alter table issuer_profiles enable row level security;

drop policy if exists "org members can read issuer_profiles" on issuer_profiles;
drop policy if exists "org members can insert issuer_profiles" on issuer_profiles;
drop policy if exists "org members can update issuer_profiles" on issuer_profiles;
drop policy if exists "org members can delete issuer_profiles" on issuer_profiles;

create policy "org members can read issuer_profiles"
  on issuer_profiles for select using (organization_id = auth_org_id());
create policy "org members can insert issuer_profiles"
  on issuer_profiles for insert with check (organization_id = auth_org_id());
create policy "org members can update issuer_profiles"
  on issuer_profiles for update using (organization_id = auth_org_id());
create policy "org members can delete issuer_profiles"
  on issuer_profiles for delete using (organization_id = auth_org_id());

create table if not exists document_templates (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references organizations(id) on delete cascade,
  client_id           uuid references clients(id) on delete cascade,
  doc_type            text not null,
  layout_key          text not null,
  name                text not null,
  default_payload     jsonb not null default '{}',
  email_template      jsonb,
  recurrence          jsonb,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists document_templates_org_client_idx
  on document_templates (organization_id, client_id, doc_type);

alter table document_templates enable row level security;

drop policy if exists "org members can read document_templates" on document_templates;
drop policy if exists "org members can insert document_templates" on document_templates;
drop policy if exists "org members can update document_templates" on document_templates;
drop policy if exists "org members can delete document_templates" on document_templates;

create policy "org members can read document_templates"
  on document_templates for select using (organization_id = auth_org_id());
create policy "org members can insert document_templates"
  on document_templates for insert with check (organization_id = auth_org_id());
create policy "org members can update document_templates"
  on document_templates for update using (organization_id = auth_org_id());
create policy "org members can delete document_templates"
  on document_templates for delete using (organization_id = auth_org_id());

create table if not exists document_number_sequences (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations(id) on delete cascade,
  doc_type         text not null,
  prefix           text not null default 'INV',
  padding          int not null default 10,
  suffix           text,
  last_value       bigint not null default 0,
  unique (organization_id, doc_type, prefix)
);

create index if not exists document_number_sequences_org_idx
  on document_number_sequences (organization_id, doc_type);

alter table document_number_sequences enable row level security;

drop policy if exists "org members can read document_number_sequences" on document_number_sequences;
drop policy if exists "org members can insert document_number_sequences" on document_number_sequences;
drop policy if exists "org members can update document_number_sequences" on document_number_sequences;

create policy "org members can read document_number_sequences"
  on document_number_sequences for select using (organization_id = auth_org_id());
create policy "org members can insert document_number_sequences"
  on document_number_sequences for insert with check (organization_id = auth_org_id());
create policy "org members can update document_number_sequences"
  on document_number_sequences for update using (organization_id = auth_org_id());

alter table documents
  add column if not exists template_id uuid references document_templates(id) on delete set null,
  add column if not exists document_number text,
  add column if not exists title text,
  add column if not exists payload jsonb not null default '{}',
  add column if not exists period_label text,
  add column if not exists gmail_draft_id text,
  add column if not exists sent_at timestamptz;

create unique index if not exists documents_org_number_unique_idx
  on documents (organization_id, document_number)
  where document_number is not null;

create or replace function next_document_number(
  p_org_id uuid,
  p_doc_type text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_padding int;
  v_suffix text;
  v_new bigint;
begin
  v_prefix := case p_doc_type
    when 'invoice' then 'INV'
    when 'quote' then 'EST'
    when 'contract' then 'CON'
    else 'DOC'
  end;

  insert into document_number_sequences (organization_id, doc_type, prefix)
  values (p_org_id, p_doc_type, v_prefix)
  on conflict (organization_id, doc_type, prefix) do nothing;

  update document_number_sequences
  set last_value = last_value + 1
  where organization_id = p_org_id
    and doc_type = p_doc_type
    and prefix = v_prefix
  returning prefix, padding, suffix, last_value
  into v_prefix, v_padding, v_suffix, v_new;

  return v_prefix || '-' || lpad(v_new::text, v_padding, '0') || coalesce(v_suffix, '');
end;
$$;

grant execute on function next_document_number(uuid, text) to authenticated;
grant execute on function next_document_number(uuid, text) to service_role;
