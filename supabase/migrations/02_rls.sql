-- ===== Helper functions: kept in a private schema the API cannot reach =====
create schema if not exists private;
grant usage on schema private to authenticated;

-- The logged-in user's role (null if no profile or deactivated)
create function private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where user_id = (select auth.uid()) and is_active
$$;

-- Does one of my scopes cover this centre + department? (blank in a scope = all)
create function private.in_scope(p_centre uuid, p_dept uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_scopes s
    join public.profiles p on p.user_id = s.user_id and p.is_active
    where s.user_id = (select auth.uid())
      and (s.centre_id is null or s.centre_id = p_centre)
      and (s.department_id is null or s.department_id = p_dept))
$$;

-- Does one of my scopes cover this centre (any department)?
create function private.in_centre(p_centre uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_scopes s
    join public.profiles p on p.user_id = s.user_id and p.is_active
    where s.user_id = (select auth.uid())
      and (s.centre_id is null or s.centre_id = p_centre))
$$;
grant execute on all functions in schema private to authenticated;

-- ===== Switch RLS on everywhere (no policy = no access) =====
alter table public.centres enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.user_scopes enable row level security;
alter table public.engagements enable row level security;
alter table public.findings enable row level security;
alter table public.finding_updates enable row level security;
alter table public.evidence enable row level security;
alter table public.extension_requests enable row level security;
alter table public.action_plans enable row level security;
alter table public.management_letters enable row level security;
alter table public.letter_findings enable row level security;
alter table public.activity_log enable row level security;

-- ===== Reference data =====
create policy read_centres on public.centres for select to authenticated using (private.my_role() is not null);
create policy admin_centres on public.centres for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');
create policy read_departments on public.departments for select to authenticated using (private.my_role() is not null);
create policy admin_departments on public.departments for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');

-- ===== People =====
create policy read_profiles on public.profiles for select to authenticated using (
  user_id = (select auth.uid()) or private.my_role() in ('admin','chief_auditor','auditor'));
create policy admin_profiles on public.profiles for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');
create policy read_scopes on public.user_scopes for select to authenticated using (
  user_id = (select auth.uid()) or private.my_role() in ('admin','chief_auditor'));
create policy admin_scopes on public.user_scopes for all to authenticated
  using (private.my_role() = 'admin') with check (private.my_role() = 'admin');

-- ===== Engagements =====
create policy read_engagements on public.engagements for select to authenticated using (
  case private.my_role()
    when 'chief_auditor' then true
    when 'executive' then true
    when 'auditor' then private.in_centre(centre_id)
    when 'centre_manager' then private.in_centre(centre_id)
    when 'focal_person' then private.in_centre(centre_id)
    else false end);
create policy write_engagements on public.engagements for all to authenticated
  using (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_centre(centre_id)))
  with check (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_centre(centre_id)));

-- ===== Findings: the heart of it =====
create policy read_findings on public.findings for select to authenticated using (
  case private.my_role()
    when 'chief_auditor'  then true
    when 'auditor'        then archived_at is null and private.in_scope(centre_id, department_id)
    when 'executive'      then archived_at is null and status <> 'draft'
    when 'centre_manager' then archived_at is null and status <> 'draft' and private.in_scope(centre_id, department_id)
    when 'focal_person'   then archived_at is null and status <> 'draft' and private.in_scope(centre_id, department_id)
    else false end);
-- Auditors create drafts in their scope; the Chief Auditor anywhere
create policy insert_findings on public.findings for insert to authenticated with check (
  private.my_role() = 'chief_auditor'
  or (private.my_role() = 'auditor' and status = 'draft' and private.in_scope(centre_id, department_id)));
-- Only audit staff edit findings directly (managers use submit_update instead)
create policy update_findings on public.findings for update to authenticated
  using (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_scope(centre_id, department_id)))
  with check (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_scope(centre_id, department_id)));
-- No delete policy: nobody can delete a finding. The Chief Auditor archives instead.

-- ===== Child tables inherit visibility from their finding =====
-- (the sub-select on findings runs with the caller's own findings policy)
create policy read_updates on public.finding_updates for select to authenticated using (
  exists (select 1 from public.findings f where f.id = finding_id));
create policy read_evidence on public.evidence for select to authenticated using (
  exists (select 1 from public.findings f where f.id = finding_id));
create policy add_evidence on public.evidence for insert to authenticated with check (
  uploaded_by = (select auth.uid())
  and private.my_role() in ('chief_auditor','auditor','centre_manager','focal_person')
  and exists (select 1 from public.findings f where f.id = finding_id and f.status in ('open','in_progress','remediated')));
create policy read_extensions on public.extension_requests for select to authenticated using (
  exists (select 1 from public.findings f where f.id = finding_id));
create policy ask_extension on public.extension_requests for insert to authenticated with check (
  requested_by = (select auth.uid()) and status = 'pending' and decided_by is null
  and private.my_role() in ('centre_manager','focal_person')
  and exists (select 1 from public.findings f where f.id = finding_id and f.status in ('open','in_progress')));
create policy read_action_plans on public.action_plans for select to authenticated using (
  exists (select 1 from public.findings f where f.id = finding_id));
create policy write_action_plans on public.action_plans for all to authenticated
  using (private.my_role() in ('chief_auditor','auditor') and exists (select 1 from public.findings f where f.id = finding_id))
  with check (private.my_role() in ('chief_auditor','auditor') and exists (select 1 from public.findings f where f.id = finding_id));

-- ===== Management letters =====
create policy read_letter_findings on public.letter_findings for select to authenticated using (
  exists (select 1 from public.findings f where f.id = finding_id));
create policy write_letter_findings on public.letter_findings for all to authenticated
  using (private.my_role() in ('chief_auditor','auditor')) with check (private.my_role() in ('chief_auditor','auditor'));
create policy read_letters on public.management_letters for select to authenticated using (
  case private.my_role()
    when 'chief_auditor' then true
    when 'auditor' then true
    when 'executive' then status in ('issued','closed')
    when 'centre_manager' then status in ('issued','closed') and exists (
      select 1 from public.letter_findings lf join public.findings f on f.id = lf.finding_id where lf.letter_id = management_letters.id)
    else false end);
create policy chief_letters on public.management_letters for all to authenticated
  using (private.my_role() = 'chief_auditor') with check (private.my_role() = 'chief_auditor');
create policy auditor_draft_letters on public.management_letters for insert to authenticated with check (
  private.my_role() = 'auditor' and status = 'draft');
create policy auditor_edit_draft_letters on public.management_letters for update to authenticated
  using (private.my_role() = 'auditor' and status = 'draft') with check (private.my_role() = 'auditor' and status = 'draft');

-- ===== Activity log: read-only, admin and Chief Auditor =====
create policy read_log on public.activity_log for select to authenticated using (
  private.my_role() in ('admin','chief_auditor'));
