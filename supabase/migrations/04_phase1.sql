-- ===== Phase 1 additions =====
alter table public.profiles add column email text;

-- Per-centre report sections (the Introduction / Scope / Objectives / Methodology items on Audit Reports)
create table public.report_sections (
  id uuid primary key default gen_random_uuid(),
  centre_id uuid not null references public.centres(id),
  section text not null check (section in ('intros','scopes','objectives','methodologies')),
  title text not null, content text not null default '',
  sort int not null default 0, created_at timestamptz not null default now()
);
create index on public.report_sections (centre_id);
alter table public.report_sections enable row level security;
create policy read_sections on public.report_sections for select to authenticated using (
  case private.my_role()
    when 'chief_auditor' then true when 'executive' then true
    when 'auditor' then private.in_centre(centre_id)
    when 'centre_manager' then private.in_centre(centre_id)
    when 'focal_person' then private.in_centre(centre_id)
    else false end);
create policy write_sections on public.report_sections for all to authenticated
  using (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_centre(centre_id)))
  with check (private.my_role() = 'chief_auditor' or (private.my_role() = 'auditor' and private.in_centre(centre_id)));
create trigger log_report_sections after insert or update or delete on public.report_sections for each row execute function private.log_change();

-- Action plan items may exist before they are linked to a finding (v2.5.0 items are unlinked)
alter table public.action_plans alter column finding_id drop not null;
alter table public.action_plans add column office text;  -- v2.5.0 "Office / Section", kept until linked to a department
drop policy read_action_plans on public.action_plans;
drop policy write_action_plans on public.action_plans;
create policy read_action_plans on public.action_plans for select to authenticated using (
  case when finding_id is null then private.my_role() in ('chief_auditor','auditor','executive')
       else exists (select 1 from public.findings f where f.id = finding_id) end);
create policy write_action_plans on public.action_plans for all to authenticated
  using (private.my_role() in ('chief_auditor','auditor') and (finding_id is null or exists (select 1 from public.findings f where f.id = finding_id)))
  with check (private.my_role() in ('chief_auditor','auditor') and (finding_id is null or exists (select 1 from public.findings f where f.id = finding_id)));

-- ===== Tighten privileges to match Supabase's generous defaults =====
revoke all on all tables in schema public from anon;
revoke delete on all tables in schema public from authenticated;
grant select, insert, update on public.report_sections to authenticated;
grant delete on public.report_sections, public.action_plans, public.letter_findings to authenticated;  -- still limited by the policies above
revoke insert, update, delete on public.activity_log from authenticated;

-- ===== One-time import of a v2.5.0 backup file (Chief Auditor, or the database owner) =====
create function public.import_v2_backup(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f jsonb; m jsonb; l jsonb; c_id uuid; d_id uuid; e_id uuid; fid uuid; lid uuid; k text; sec text; it jsonb; i int;
  n_f int := 0; n_m int := 0; n_l int := 0; n_s int := 0; mx int;
begin
  -- A logged-in caller must be the Chief Auditor. (No login = the project owner in the Supabase SQL editor.)
  -- Note: current_user cannot be used here: inside a security definer function it is always the owner.
  if (select auth.uid()) is not null and coalesce(private.my_role(), '') <> 'chief_auditor' then
    raise exception 'Only the Chief Auditor can import a backup'; end if;
  for f in select * from jsonb_array_elements(coalesce(p->'findings', '[]'::jsonb)) loop
    select id into c_id from public.centres where name = f->>'centre';
    if c_id is null then raise exception 'Unknown centre: %', f->>'centre'; end if;
    insert into public.departments (name) values (trim(f->>'dept')) on conflict (name) do nothing;
    select id into d_id from public.departments where name = trim(f->>'dept');
    select id into e_id from public.engagements where centre_id = c_id and title = f->>'engagement';
    if e_id is null then
      insert into public.engagements (centre_id, title, intro, scope, objectives, methodology)
      values (c_id, f->>'engagement', f->>'intro', f->>'scope', f->>'objectives', f->>'methodology') returning id into e_id;
    end if;
    if not exists (select 1 from public.findings where ref = f->>'id') then
      insert into public.findings (ref, engagement_id, centre_id, department_id, title, risk, criteria, condition_html, cause, consequence,
        agreed_action, identified_on, due_on, progress, status, closed_at, created_at)
      values (f->>'id', e_id, c_id, d_id, f->>'title', f->>'risk', f->>'criteria', f->>'condition', f->>'cause', f->>'consequence', f->>'notes',
        coalesce(nullif(f->>'identified','')::date, nullif(f->>'entered','')::date, current_date),
        coalesce(nullif(f->>'due','')::date, current_date),
        least(greatest(coalesce((f->>'progress')::int, 0), 0), 100),
        case when coalesce((f->>'progress')::int, 0) >= 100 then 'closed' else 'open' end,
        case when coalesce((f->>'progress')::int, 0) >= 100 then now() end,
        coalesce(nullif(f->>'entered','')::timestamptz, now()));
      n_f := n_f + 1;
    end if;
  end loop;
  select max((regexp_match(ref, '(\d+)$'))[1]::int) into mx from public.findings;
  if mx is not null then perform setval('public.finding_ref_seq', mx); end if;

  for m in select * from jsonb_array_elements(coalesce(p->'mapRecords', '[]'::jsonb)) loop
    if not exists (select 1 from public.action_plans where ref = m->>'ref') then
      insert into public.action_plans (ref, recommendation, priority, accepted, management_comments, agreed_actions, office, target_on)
      values (m->>'ref', m->>'recommendation', m->>'priority', (m->>'accepted') = 'Y', m->>'comments', m->>'actions', m->>'office', nullif(m->>'target','')::date);
      n_m := n_m + 1;
    end if;
  end loop;

  for l in select * from jsonb_array_elements(coalesce(p->'mlRecords', '[]'::jsonb)) loop
    if not exists (select 1 from public.management_letters where ref = l->>'ref') then
      insert into public.management_letters (ref, issued_on, addressee, subject, summary, status)
      values (l->>'ref', nullif(l->>'date','')::date, l->>'addressee', l->>'subject', l->>'summary',
        case l->>'status' when 'Issued' then 'issued' when 'Closed' then 'closed' when 'Under Review' then 'under_review' else 'draft' end)
      returning id into lid;
      insert into public.letter_findings (letter_id, finding_id)
        select lid, fi.id from public.findings fi where fi.ref in (select jsonb_array_elements_text(coalesce(l->'findingIds', '[]'::jsonb)));
      n_l := n_l + 1;
    end if;
  end loop;

  for k in select jsonb_object_keys(coalesce(p->'centreMetrics', '{}'::jsonb)) loop
    select id into c_id from public.centres where name = k;
    continue when c_id is null;
    foreach sec in array array['intros','scopes','objectives','methodologies'] loop
      i := 0;
      for it in select * from jsonb_array_elements(coalesce(p->'centreMetrics'->k->sec, '[]'::jsonb)) loop
        if not exists (select 1 from public.report_sections where centre_id = c_id and section = sec and title = it->>'title') then
          insert into public.report_sections (centre_id, section, title, content, sort) values (c_id, sec, it->>'title', coalesce(it->>'content',''), i);
          n_s := n_s + 1;
        end if;
        i := i + 1;
      end loop;
    end loop;
  end loop;
  return jsonb_build_object('findings', n_f, 'action_plans', n_m, 'letters', n_l, 'report_sections', n_s);
end $$;
revoke execute on function public.import_v2_backup from public, anon;
grant execute on function public.import_v2_backup to authenticated;
revoke execute on function public.submit_update, public.validate_finding, public.decide_extension from anon;
