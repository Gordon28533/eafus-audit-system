-- ===== Guard rails the policies cannot express (they don't see the old row) =====
-- Runs as the caller (security invoker): a change made inside one of the trusted functions below
-- arrives as the database owner, a change straight from the app arrives as 'authenticated'.
create function private.guard_finding() returns trigger
language plpgsql set search_path = '' as $$
declare r text := coalesce(private.my_role(), '');
begin
  if tg_op = 'INSERT' then new.original_due_on := coalesce(new.original_due_on, new.due_on); end if;
  if current_user not in ('authenticated', 'anon') then new.updated_at := now(); return new; end if;
  if tg_op = 'INSERT' then
    new.original_due_on := new.due_on;  -- the app cannot choose its own "original" date
    if new.status <> 'draft' and r <> 'chief_auditor' then raise exception 'Only the Chief Auditor can create a finding that is already published'; end if;
    return new;
  end if;
  if new.status is distinct from old.status then
    if old.status = 'draft' and r <> 'chief_auditor' then raise exception 'Only the Chief Auditor can publish a draft finding'; end if;
    if new.status = 'closed' then new.closed_by := (select auth.uid()); new.closed_at := now(); new.progress := 100; end if;
  end if;
  if new.archived_at is distinct from old.archived_at and r <> 'chief_auditor' then raise exception 'Only the Chief Auditor can archive a finding'; end if;
  if new.due_on is distinct from old.due_on and old.status <> 'draft' then raise exception 'Due dates change only through an approved extension request'; end if;
  if new.ref is distinct from old.ref or new.original_due_on is distinct from old.original_due_on then raise exception 'Reference and original due date cannot be changed'; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_finding before insert or update on public.findings for each row execute function private.guard_finding();

-- ===== Activity log, written by the database itself =====
create function private.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_log (user_id, table_name, row_id, action, old_data, new_data)
  values ((select auth.uid()), tg_table_name,
          coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id', ''),
          tg_op, case when tg_op = 'INSERT' then null else to_jsonb(old) end,
          case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['findings','finding_updates','evidence','extension_requests','action_plans','management_letters','letter_findings','profiles','user_scopes','engagements']
  loop execute format('create trigger log_%1$s after insert or update or delete on public.%1$s for each row execute function private.log_change()', t); end loop;
end $$;

-- ===== Actions managers use (they cannot edit findings directly) =====
-- Post a progress note, optionally new progress %, optionally "ready for validation"
create function public.submit_update(p_finding uuid, p_note text, p_progress int default null, p_remediated boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare f public.findings; r text := coalesce(private.my_role(), '');  -- '' = no profile: never null, so every check below refuses
begin
  if r not in ('chief_auditor','auditor','centre_manager','focal_person') then raise exception 'Not allowed'; end if;
  select * into f from public.findings where id = p_finding;
  if not found or f.archived_at is not null then raise exception 'Finding not found'; end if;
  if r <> 'chief_auditor' and not private.in_scope(f.centre_id, f.department_id) then raise exception 'Finding not found'; end if;
  if f.status not in ('open','in_progress','remediated') then raise exception 'This finding is not open for updates'; end if;
  if coalesce(trim(p_note), '') = '' then raise exception 'A note is required'; end if;
  if p_progress is not null and (p_progress < 0 or p_progress > 99) then raise exception 'Progress must be 0 to 99 percent; Internal Audit sets 100 when it closes the finding'; end if;
  if p_remediated and not exists (select 1 from public.evidence e where e.finding_id = p_finding) then
    raise exception 'Upload at least one evidence file before submitting as remediated'; end if;
  insert into public.finding_updates (finding_id, author_id, note, progress) values (p_finding, (select auth.uid()), p_note, p_progress);
  update public.findings set
    progress = coalesce(p_progress, progress),
    status = case when p_remediated then 'remediated' when status = 'open' then 'in_progress' else status end
  where id = p_finding;
end $$;

-- Internal Audit validates: close it, or send it back with a reason
create function public.validate_finding(p_finding uuid, p_accept boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare f public.findings; r text := coalesce(private.my_role(), '');
begin
  select * into f from public.findings where id = p_finding;
  if not found then raise exception 'Finding not found'; end if;
  if not (r = 'chief_auditor' or (r = 'auditor' and private.in_scope(f.centre_id, f.department_id))) then raise exception 'Not allowed'; end if;
  if f.status <> 'remediated' then raise exception 'Only findings marked remediated can be validated'; end if;
  insert into public.finding_updates (finding_id, author_id, note) values (p_finding, (select auth.uid()),
    case when p_accept then 'VALIDATED AND CLOSED: ' else 'RETURNED: ' end || coalesce(p_note, ''));
  update public.findings set
    status = case when p_accept then 'closed' else 'in_progress' end,
    progress = case when p_accept then 100 else progress end,
    closed_by = case when p_accept then (select auth.uid()) end,
    closed_at = case when p_accept then now() end
  where id = p_finding;
end $$;

-- Chief Auditor approves or rejects a due-date extension
create function public.decide_extension(p_request uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare x public.extension_requests;
begin
  if coalesce(private.my_role(), '') <> 'chief_auditor' then raise exception 'Only the Chief Auditor decides extensions'; end if;
  select * into x from public.extension_requests where id = p_request;
  if not found or x.status <> 'pending' then raise exception 'No pending request'; end if;
  update public.extension_requests set status = case when p_approve then 'approved' else 'rejected' end,
    decided_by = (select auth.uid()), decided_at = now() where id = p_request;
  if p_approve then
    update public.findings set due_on = x.new_due_on where id = x.finding_id;
  end if;
end $$;

revoke execute on function public.submit_update, public.validate_finding, public.decide_extension from public;
grant execute on function public.submit_update, public.validate_finding, public.decide_extension to authenticated;
