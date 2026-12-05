import subprocess
U = {'admin':1,'chief':2,'auditor_kum':3,'mgr_kum':4,'fp_kum_stores':5,'fp_ho_finance':6,'exec':7,'stranger':8,'inactive_tema':9}
def q(user, sql, expect_error=False):
    uid = f"a0000000-0000-0000-0000-00000000000{U[user]}"
    script = f"begin; set local role authenticated; set local request.jwt.claim.sub = '{uid}';\n{sql}\nrollback;"
    r = subprocess.run(['psql','-h','/tmp/pg','-p','5499','-U','postgres','-At','-v','ON_ERROR_STOP=1','-c',script], capture_output=True, text=True)
    import re
    out = [l for l in r.stdout.strip().split('\n') if l and l not in ('BEGIN','SET','ROLLBACK') and not re.match(r'^(UPDATE|INSERT \d+|DELETE|SELECT) \d+$', l)]
    return (r.returncode != 0, (r.stderr.strip().split('\n')[0] if r.returncode else out))
fails = 0; n = 0
def check(name, user, sql, want):
    global fails, n; n += 1
    err, out = q(user, sql)
    got = ('ERROR' if err else out[-1] if out else '')
    if want.startswith('ERROR:'):
        ok = err and want[6:] in str(out)
    else:
        ok = (got == want) if want != 'ERROR' else err
    if not ok: fails += 1
    print(('PASS ' if ok else 'FAIL ') + f"{name}: want {want}, got {got if not err else out}")
T = "select string_agg(title, ',' order by title) from public.findings;"
# --- what each role SEES
check('chief sees everything incl drafts+archived','chief',T,'Draft stores,No fire extinguishers,Old archived,Petty cash,Sole sourcing,Tema cash')
check('auditor sees Kumasi incl draft, not archived/Tema','auditor_kum',T,'Draft stores,No fire extinguishers,Petty cash')
check('centre manager sees Kumasi, no drafts','mgr_kum',T,'No fire extinguishers,Petty cash')
check('Kumasi Stores focal person sees only Kumasi Stores','fp_kum_stores',T,'No fire extinguishers')
check('HO Finance head sees Finance at all centres','fp_ho_finance',T,'Petty cash,Tema cash')
check('executive sees all published, no drafts','exec',T,'No fire extinguishers,Petty cash,Tema cash')
check('admin sees no audit content','admin',"select count(*) from public.findings;",'0')
check('stranger (no profile) sees nothing','stranger',"select count(*) from public.findings;",'0')
check('deactivated user sees nothing','inactive_tema',"select count(*) from public.findings;",'0')
# --- what each role can DO
check('manager cannot edit a finding directly','mgr_kum',"update public.findings set progress=100, status='closed' where ref is not null returning 1;",'')
check('manager cannot delete','mgr_kum',"delete from public.findings returning 1;",'ERROR')
check('chief cannot delete either (no delete rights)','chief',"delete from public.findings returning 1;",'ERROR')
check('focal person posts update in scope','fp_kum_stores',"select public.submit_update('f0000000-0000-0000-0000-000000000001','Bought 6 cylinders',60,false); select status||' '||progress from public.findings where id='f0000000-0000-0000-0000-000000000001';",'in_progress 60')
check('focal person cannot update outside scope (Kumasi Finance)','fp_kum_stores',"select public.submit_update('f0000000-0000-0000-0000-000000000002','x',50,false);",'ERROR')
check('manager cannot set 100% / close','mgr_kum',"select public.submit_update('f0000000-0000-0000-0000-000000000001','done',100,false);",'ERROR')
check('manager marks remediated (not closed)','mgr_kum',"insert into public.evidence (finding_id, file_path, file_name) values ('f0000000-0000-0000-0000-000000000001','f1/photo.jpg','photo.jpg'); select public.submit_update('f0000000-0000-0000-0000-000000000001','All installed',95,true); select status from public.findings where id='f0000000-0000-0000-0000-000000000001';",'remediated')
check('manager cannot validate own finding','mgr_kum',"insert into public.evidence (finding_id, file_path, file_name) values ('f0000000-0000-0000-0000-000000000001','f1/photo.jpg','photo.jpg'); select public.submit_update('f0000000-0000-0000-0000-000000000001','x',95,true); select public.validate_finding('f0000000-0000-0000-0000-000000000001',true,'ok');",'ERROR')
check('auditor validates and closes','auditor_kum',"insert into public.evidence (finding_id, file_path, file_name) values ('f0000000-0000-0000-0000-000000000001','f1/photo.jpg','photo.jpg'); select public.submit_update('f0000000-0000-0000-0000-000000000001','x',95,true); select public.validate_finding('f0000000-0000-0000-0000-000000000001',true,'Seen on site'); select status||' '||progress||' '||(closed_by is not null) from public.findings where id='f0000000-0000-0000-0000-000000000001';",'closed 100 true')
check('remediated without evidence is refused','mgr_kum',"select public.submit_update('f0000000-0000-0000-0000-000000000002','done',90,true);",'ERROR')
check('updates on draft blocked','auditor_kum',"select public.submit_update('f0000000-0000-0000-0000-000000000005','x',10,false);",'ERROR')
check('auditor cannot publish a draft','auditor_kum',"update public.findings set status='open' where id='f0000000-0000-0000-0000-000000000005';",'ERROR')
check('chief publishes a draft','chief',"update public.findings set status='open' where id='f0000000-0000-0000-0000-000000000005' returning status;",'open')
check('auditor cannot move a due date','auditor_kum',"update public.findings set due_on='2027-06-30' where id='f0000000-0000-0000-0000-000000000002';",'ERROR')
check('auditor cannot archive','auditor_kum',"update public.findings set archived_at=now() where id='f0000000-0000-0000-0000-000000000002';",'ERROR')
check('auditor cannot create outside scope (Tema)','auditor_kum',"insert into public.findings (centre_id, department_id, title, risk, due_on) values ('c0000000-0000-0000-0000-00000000000b','d0000000-0000-0000-0000-000000000002','x','Low','2027-01-01');",'ERROR')
check('auditor creates a draft in scope, ref from counter','auditor_kum',"insert into public.findings (centre_id, department_id, title, risk, due_on) values ('c0000000-0000-0000-0000-00000000000a','d0000000-0000-0000-0000-000000000002','New one','Low','2027-01-01') returning ref like 'AF-%' and status='draft' and original_due_on='2027-01-01';",'t')
check('auditor cannot create already-published','auditor_kum',"insert into public.findings (centre_id, department_id, title, risk, due_on, status) values ('c0000000-0000-0000-0000-00000000000a','d0000000-0000-0000-0000-000000000002','x','Low','2027-01-01','open');",'ERROR')
check('extension: manager requests, chief approves, due date moves','mgr_kum',"insert into public.extension_requests (id, finding_id, new_due_on, reason) values ('b0000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000002','2027-03-31','Vendor delay'); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000002'; select public.decide_extension('b0000000-0000-0000-0000-000000000001',true); select due_on||' '||original_due_on from public.findings where id='f0000000-0000-0000-0000-000000000002';",'2027-03-31 2026-12-31')
check('manager cannot approve own extension','mgr_kum',"insert into public.extension_requests (id, finding_id, new_due_on, reason) values ('b0000000-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000002','2027-03-31','x'); select public.decide_extension('b0000000-0000-0000-0000-000000000002',true);",'ERROR')
check('manager cannot pre-approve when requesting','mgr_kum',"insert into public.extension_requests (finding_id, new_due_on, reason, status) values ('f0000000-0000-0000-0000-000000000002','2027-03-31','x','approved');",'ERROR')
check('focal person cannot request extension outside scope','fp_kum_stores',"insert into public.extension_requests (finding_id, new_due_on, reason) values ('f0000000-0000-0000-0000-000000000003','2027-03-31','x');",'ERROR')
check('evidence: upload in scope works','fp_kum_stores',"insert into public.evidence (finding_id, file_path, file_name) values ('f0000000-0000-0000-0000-000000000001','f1/receipt.pdf','receipt.pdf') returning 1;",'1')
check('evidence: cannot upload as someone else','fp_kum_stores',"insert into public.evidence (finding_id, file_path, file_name, uploaded_by) values ('f0000000-0000-0000-0000-000000000001','f1/x.pdf','x.pdf','a0000000-0000-0000-0000-000000000004');",'ERROR')
check('updates history inherits finding visibility','fp_kum_stores',"select public.submit_update('f0000000-0000-0000-0000-000000000001','note',10,false); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000006'; select count(*) from public.finding_updates;",'0')
# --- letters
check('manager sees only issued letters holding a Kumasi finding','mgr_kum',"select string_agg(ref, ',' order by ref) from public.management_letters;",'ML-1')
check('executive sees issued letters only','exec',"select string_agg(ref, ',' order by ref) from public.management_letters;",'ML-1,ML-3')
check('focal person sees no letters','fp_kum_stores',"select count(*) from public.management_letters;",'0')
check('auditor cannot issue a letter','auditor_kum',"update public.management_letters set status='issued' where ref='ML-2';",'ERROR')
# --- escalation and log
check('user cannot make themselves chief','mgr_kum',"update public.profiles set role='chief_auditor' where user_id=auth.uid() returning 1;",'')
check('user cannot add a scope to themselves','mgr_kum',"insert into public.user_scopes (user_id) values (auth.uid());",'ERROR')
check('user cannot call helper to read others roles via profiles','mgr_kum',"select count(*) from public.profiles;",'1')
check('activity log records the update with user','fp_kum_stores',"select public.submit_update('f0000000-0000-0000-0000-000000000001','logged',20,false); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000002'; select count(*)>=2 from public.activity_log where user_id='a0000000-0000-0000-0000-000000000005';",'t')
check('manager cannot read the activity log','mgr_kum',"select count(*) from public.activity_log;",'0')
check('nobody can write the activity log directly','chief',"insert into public.activity_log (table_name, action) values ('x','y');",'ERROR')

# --- Phase 1 additions
import json
B = "$json$" + json.dumps(json.load(open('v2_sample_backup.json'))).replace('"AF-0', '"V2-0') + "$json$::jsonb"
IMP = f"select public.import_v2_backup({B});"
check('auditor adds Kumasi report section','auditor_kum',"insert into public.report_sections (centre_id, section, title) values ('c0000000-0000-0000-0000-00000000000a','intros','Mandate') returning 1;",'1')
check('auditor cannot add Tema report section','auditor_kum',"insert into public.report_sections (centre_id, section, title) values ('c0000000-0000-0000-0000-00000000000b','intros','x');",'ERROR')
check('manager cannot write report sections','mgr_kum',"insert into public.report_sections (centre_id, section, title) values ('c0000000-0000-0000-0000-00000000000a','intros','x');",'ERROR')
check('focal person sees own-centre sections only','fp_kum_stores',"set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000002'; insert into public.report_sections (centre_id, section, title) values ('c0000000-0000-0000-0000-00000000000a','intros','K'),('c0000000-0000-0000-0000-00000000000b','intros','T'); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000005'; select string_agg(title, ',') from public.report_sections;",'K')
check('auditor creates unlinked action plan item','auditor_kum',"insert into public.action_plans (ref, recommendation) values ('9','x') returning 1;",'1')
check('executive sees unlinked action plan item','exec',"set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000002'; insert into public.action_plans (ref, recommendation) values ('9','x'); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000007'; select count(*) from public.action_plans;",'1')
check('manager does not see unlinked action plan item','mgr_kum',"set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000002'; insert into public.action_plans (ref, recommendation) values ('9','x'); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000004'; select count(*) from public.action_plans;",'0')
check('manager cannot import','mgr_kum',IMP,'ERROR')
check('auditor cannot import','auditor_kum',IMP,'ERROR')
check('chief imports v2.5.0 sample backup','chief',IMP.replace(';','::text;'),'{"letters": 1, "findings": 6, "action_plans": 1, "report_sections": 17}')
check('import is safe to repeat','chief',IMP + IMP.replace(';','::text;'),'{"letters": 0, "findings": 0, "action_plans": 0, "report_sections": 0}')
check('imported refs kept, counter continues after AF-006','chief',IMP + " insert into public.findings (centre_id, department_id, title, risk, due_on) values ('c0000000-0000-0000-0000-00000000000a','d0000000-0000-0000-0000-000000000002','next','Low','2027-01-01') returning ref;",'AF-007')
check('imported AF-005 (100%) closed, AF-001 open','chief',IMP + " select string_agg(ref||':'||status, ',' order by ref) from public.findings where ref in ('V2-001','V2-005');",'V2-001:open,V2-005:closed')
check('imported letter keeps its 3 findings','chief',IMP + " select count(*) from public.letter_findings lf join public.management_letters m on m.id=lf.letter_id where m.ref='ML-2026-01';",'3')
check('imported agreed action kept (v2 notes field)','chief',IMP + " select left(agreed_action, 26) from public.findings where ref='V2-001';",'Awaiting vendor deployment')
check('not logged in (anon) gets no access','stranger',"set local role anon; select count(*) from public.findings;",'ERROR')


# --- logged in, but no profile yet (account created, role not assigned)
check('no-profile user cannot post updates','stranger',"select public.submit_update('f0000000-0000-0000-0000-000000000001','x',10,false);",'ERROR:Not allowed')
check('no-profile user cannot validate','stranger',"select public.validate_finding('f0000000-0000-0000-0000-000000000001',true,'x');",'ERROR:Not allowed')
check('no-profile user cannot approve an extension','stranger',"set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000004'; insert into public.extension_requests (id, finding_id, new_due_on, reason) values ('b0000000-0000-0000-0000-000000000009','f0000000-0000-0000-0000-000000000002','2027-03-31','x'); set local request.jwt.claim.sub='a0000000-0000-0000-0000-000000000008'; select public.decide_extension('b0000000-0000-0000-0000-000000000009',true);",'ERROR:Only the Chief Auditor decides')
check('no-profile user cannot import','stranger',"select public.import_v2_backup('{}'::jsonb);",'ERROR')

print(f"\n{n-fails}/{n} passed")
