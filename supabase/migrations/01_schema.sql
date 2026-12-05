-- EAFUS v3.0 schema
create extension if not exists pgcrypto;

create table public.centres (id uuid primary key default gen_random_uuid(), code text unique not null, name text not null);
create table public.departments (id uuid primary key default gen_random_uuid(), name text unique not null);

create table public.profiles (
  user_id uuid primary key references auth.users(id),
  full_name text not null,
  role text not null check (role in ('admin','chief_auditor','auditor','centre_manager','focal_person','executive')),
  is_active boolean not null default true
);
create table public.user_scopes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id),
  centre_id uuid references public.centres(id),          -- null = all centres
  department_id uuid references public.departments(id)   -- null = all departments
);
create index on public.user_scopes (user_id);

create table public.engagements (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references public.centres(id),
  title text not null, period_start date, period_end date,
  intro text, scope text, objectives text, methodology text,
  lead_auditor_id uuid references public.profiles(user_id)
);

create sequence public.finding_ref_seq;
create table public.findings (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null default 'AF-' || lpad(nextval('public.finding_ref_seq')::text, 3, '0'),
  engagement_id uuid references public.engagements(id),
  centre_id uuid not null references public.centres(id),
  department_id uuid not null references public.departments(id),
  title text not null,
  risk text not null check (risk in ('High','Medium','Low')),
  criteria text, condition_html text, cause text, consequence text, agreed_action text,
  identified_on date not null default current_date,
  due_on date not null, original_due_on date,
  progress int not null default 0 check (progress between 0 and 100),
  status text not null default 'draft' check (status in ('draft','open','in_progress','remediated','closed')),
  closed_by uuid references public.profiles(user_id), closed_at timestamptz,
  archived_at timestamptz,
  created_by uuid default auth.uid(), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on public.findings (centre_id, department_id);

create table public.finding_updates (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id),
  author_id uuid not null references public.profiles(user_id),
  note text not null, progress int check (progress between 0 and 100),
  created_at timestamptz not null default now()
);
create index on public.finding_updates (finding_id);

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id),
  file_path text not null, file_name text not null,
  uploaded_by uuid not null default auth.uid() references public.profiles(user_id),
  uploaded_at timestamptz not null default now()
);
create index on public.evidence (finding_id);

create table public.extension_requests (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id),
  requested_by uuid not null default auth.uid() references public.profiles(user_id),
  new_due_on date not null, reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references public.profiles(user_id), decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.extension_requests (finding_id);

create table public.action_plans (
  id uuid primary key default gen_random_uuid(),
  ref text not null, finding_id uuid not null references public.findings(id),
  recommendation text not null, priority text check (priority in ('High','Medium','Low')),
  accepted boolean, management_comments text, agreed_actions text,
  department_id uuid references public.departments(id), target_on date
);
create index on public.action_plans (finding_id);

create table public.management_letters (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null, issued_on date, addressee text, subject text, summary text,
  status text not null default 'draft' check (status in ('draft','under_review','issued','closed')),
  created_by uuid default auth.uid()
);
create table public.letter_findings (
  letter_id uuid references public.management_letters(id),
  finding_id uuid references public.findings(id),
  primary key (letter_id, finding_id)
);
create index on public.letter_findings (finding_id);

create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), user_id uuid,
  table_name text not null, row_id text, action text not null,
  old_data jsonb, new_data jsonb
);

grant usage on schema public to authenticated;
grant select, insert, update on all tables in schema public to authenticated;
grant usage on all sequences in schema public to authenticated;
revoke all on public.activity_log from authenticated; grant select on public.activity_log to authenticated;
