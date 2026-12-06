"""Browser test for EAFUS v3 Phase 1 front end.
Runs dist/EAFUS.html in headless Chromium and answers its Supabase calls from a fake.
Database security rules are tested separately (supabase/tests, 64 SQL checks); this checks the app's own behaviour.
Run:  npm run build  then  python tests/ui/test_ui.py   (needs: pip install playwright, then playwright install chromium)"""
import base64, json, os, re, sys, time
from urllib.parse import urlparse, parse_qs, unquote
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
APP_FILE = os.path.join(ROOT, 'dist', 'EAFUS.html')  # run `npm run build` first
APP = 'https://eafus.test/'  # served with the same security headers Vercel sends (from vercel.json)
SITE_HEADERS = {h['key']: h['value'] for h in json.load(open(os.path.join(ROOT, 'vercel.json')))['headers'][0]['headers']}
BASE = 'https://fbacliiytwuaohaxpoyq.supabase.co'
results = []
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  -> {detail}'))

def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip('=')
def jwt(uid): return b64({'alg': 'HS256', 'typ': 'JWT'}) + '.' + b64({'sub': uid, 'exp': int(time.time()) + 3600, 'role': 'authenticated', 'aud': 'authenticated'}) + '.sig'

C = {'KUM': 'c1', 'TEM': 'c2', 'TAK': 'c3', 'HO': 'c4'}
USERS = {
    'chief@x.gh': ('u1', 'Ama Chief', 'chief_auditor'), 'aud@x.gh': ('u2', 'Kofi Auditor', 'auditor'),
    'mgr@x.gh': ('u3', 'Esi Manager', 'centre_manager'), 'focal@x.gh': ('u4', 'Yaw Focal', 'focal_person'),
    'exec@x.gh': ('u5', 'Akua Exec', 'executive'), 'admin@x.gh': ('u6', 'Admin Person', 'admin'),
    'noprofile@x.gh': ('u7', None, None),
}
def fresh_db():
    eng = {'id': 'e1', 'centre_id': C['KUM'], 'title': 'Warehouse Safety Audit', 'intro': 'Intro K', 'scope': 'Scope K', 'objectives': 'Obj K', 'methodology': 'Meth K'}
    def f(i, ref, status, centre, dept, due, progress, cond='<p>ok</p>'):
        return {'id': i, 'ref': ref, 'status': status, 'centre_id': centre, 'department_id': dept, 'engagement_id': 'e1', 'engagement': eng,
                'title': 'Finding ' + ref, 'risk': 'High', 'criteria': 'crit', 'condition_html': cond, 'cause': 'cause', 'consequence': 'cons',
                'agreed_action': 'action ' + ref, 'identified_on': '2026-10-01', 'due_on': due, 'original_due_on': due, 'progress': progress,
                'archived_at': None, 'created_at': '2026-10-01T09:00:00Z'}
    return {
        'centres': [{'id': C['HO'], 'code': 'HO', 'name': 'Head Office'}, {'id': C['KUM'], 'code': 'KUM', 'name': 'Kumasi'},
                    {'id': C['TAK'], 'code': 'TAK', 'name': 'Takoradi'}, {'id': C['TEM'], 'code': 'TEM', 'name': 'Tema'}],
        'departments': [{'id': 'd1', 'name': 'Finance'}, {'id': 'd2', 'name': 'Inventory Control'}],
        'findings': [
            f('f1', 'AF-001', 'open', C['KUM'], 'd2', '2027-03-01', 20,
              '<table><tr><td>cell</td></tr></table><img src=x onerror="window.__xss=1"><script>window.__xss=2</script>'),
            f('f2', 'AF-002', 'draft', C['TEM'], 'd1', '2027-04-01', 0),
            f('f3', 'AF-003', 'remediated', C['KUM'], 'd2', '2026-01-01', 90),
            f('f4', 'AF-004', 'closed', C['TAK'], 'd1', '2026-02-01', 100),
            {**f('f5', 'AF-005', 'open', C['KUM'], 'd1', '2027-01-01', 0), 'archived_at': '2026-11-01T00:00:00Z'},
        ],
        'finding_updates': [{'finding_id': 'f1', 'note': 'Newest note', 'progress': 20, 'created_at': '2026-11-20T10:00:00Z'},
                            {'finding_id': 'f1', 'note': 'Older note', 'progress': 10, 'created_at': '2026-11-01T10:00:00Z'}],
        'action_plans': [{'id': 'a1', 'ref': 'MAP-001', 'finding_id': None, 'recommendation': 'Rec', 'priority': 'High', 'accepted': True,
                          'management_comments': 'mc', 'agreed_actions': 'aa', 'office': 'FIN', 'target_on': '2027-01-31', 'department_id': None}],
        'management_letters': [{'id': 'l1', 'ref': 'ML-01', 'issued_on': '2026-11-02', 'addressee': 'MD', 'subject': 'Subj', 'summary': 'Sum',
                                'status': 'issued', 'letter_findings': [{'finding_id': 'f1'}]}],
        'report_sections': [{'id': 's1', 'centre_id': C['KUM'], 'section': 'intros', 'title': 'Intro title', 'content': 'Intro body', 'sort': 0}],
        'engagements': [eng],
    }

class Fake:
    def __init__(self): self.db = fresh_db(); self.writes = []; self.uid = None; self.refuse_next_patch = False
    def handle(self, route):
        req = route.request; u = urlparse(req.url); path = u.path; q = parse_qs(u.query); m = req.method
        body = req.post_data
        def send(data, status=200): route.fulfill(status=status, content_type='application/json', body=json.dumps(data))
        if path == '/auth/v1/token':
            d = json.loads(body); usr = USERS.get(d.get('email'))
            if not usr or d.get('password') != 'Passw0rd!!':
                return send({'error': 'invalid_grant', 'error_description': 'Invalid login credentials', 'msg': 'Invalid login credentials', 'code': 'invalid_credentials'}, 400)
            self.uid = usr[0]
            user = {'id': usr[0], 'email': d['email'], 'aud': 'authenticated', 'role': 'authenticated', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}
            return send({'access_token': jwt(usr[0]), 'token_type': 'bearer', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600, 'refresh_token': 'r', 'user': user})
        if path == '/auth/v1/logout': return route.fulfill(status=204, body='')
        if path == '/auth/v1/user':
            if m == 'PUT': self.writes.append(('PUT', 'auth_user', json.loads(body)))
            email = next(k for k, v in USERS.items() if v[0] == self.uid)
            return send({'id': self.uid, 'email': email, 'aud': 'authenticated', 'role': 'authenticated', 'app_metadata': {}, 'user_metadata': {}})
        if path.startswith('/rest/v1/rpc/'):
            self.writes.append(('RPC', path.split('/')[-1], json.loads(body or '{}')))
            return route.fulfill(status=204, body='') if 'submit_update' in path else send({'findings': 1, 'action_plans': 0, 'letters': 0, 'report_sections': 0})
        if path.startswith('/rest/v1/'):
            table = path.split('/')[-1]
            if table == 'profiles':
                uid = q.get('user_id', ['eq.'])[0][3:]
                usr = next((v for v in USERS.values() if v[0] == uid), None)
                if not usr or not usr[1]: return send([])
                email = next(k for k, v in USERS.items() if v[0] == uid)
                return send([{'user_id': uid, 'full_name': usr[1], 'role': usr[2], 'email': email, 'is_active': True}])
            if m == 'GET':
                rows = self.db.get(table, [])
                for k, v in q.items():
                    if k in ('select', 'order', 'limit'): continue
                    op, val = v[0].split('.', 1)
                    rows = [r for r in rows if str(r.get(k)) == unquote(val)]
                return send(rows)
            data = json.loads(body) if body else None
            self.writes.append((m, table, data, {k: v[0] for k, v in q.items() if k != 'select'}))
            if m == 'PATCH' and self.refuse_next_patch: self.refuse_next_patch = False; return send([])
            if m == 'DELETE' and table == 'letter_findings': return route.fulfill(status=204, body='')
            if m == 'POST' and table == 'letter_findings': return route.fulfill(status=201, body='')
            new_id = 'new-' + str(len(self.writes))
            if m == 'POST' and table == 'engagements': self.db['engagements'].append({'id': new_id, **data})
            return send([{'id': q.get('id', ['eq.' + new_id])[0][3:]}], 201 if m == 'POST' else 200)
        return route.fulfill(status=404, body='')

def wait_js(page, expr, timeout=10):
    # Polls from outside the page: the site's security policy (no 'unsafe-eval') blocks Playwright's in-page waiting.
    end = time.time() + timeout
    while time.time() < end:
        if page.evaluate(expr): return
        page.wait_for_timeout(100)
    raise TimeoutError('timed out waiting for: ' + expr)

def visible_tabs(page): return page.eval_on_selector_all('.tab[data-tab]', "els => els.filter(e => e.offsetParent !== null).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(e => e.dataset.tab)")
def count_visible(page, sel): return page.eval_on_selector_all(sel, "els => els.filter(e => e.offsetParent !== null).length")

def login(page, email, pw='Passw0rd!!'):
    page.fill('#loginEmail', email); page.fill('#loginPassword', pw); page.click('#loginButton')

with sync_playwright() as p:
    browser = p.chromium.launch()
    def new_page():
        fake = Fake(); ctx = browser.new_context(); page = ctx.new_page()
        page.route(BASE + '/**', fake.handle)
        page.route(APP + '**', lambda r: r.fulfill(status=200, body=open(APP_FILE, encoding='utf-8').read(),
                                                  headers={**SITE_HEADERS, 'content-type': 'text/html; charset=utf-8'}))
        errors, dialogs = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        page.on('requestfailed', lambda r: errors.append('request failed: ' + r.url) if not r.url.endswith('/x') and 'fonts.googleapis' not in r.url else None)
        page.on('response', lambda r: errors.append(f'HTTP {r.status}: {r.url}') if r.status >= 400 and '/auth/v1/token' not in r.url else None)
        def on_dialog(d): dialogs.append(d.message); d.accept()
        page.on('dialog', on_dialog)
        page.goto(APP); page.wait_for_selector('#loginScreen', state='visible')
        return fake, page, errors, dialogs

    # ---- Login screen and failures ----
    fake, page, errors, dialogs = new_page()
    check('login screen shows before sign-in', page.is_visible('#loginForm'))
    login(page, 'chief@x.gh', 'wrong')
    wait_js(page, "document.getElementById('loginError').textContent.length > 0")
    check('wrong password gives a clear message', 'not correct' in page.inner_text('#loginError'), page.inner_text('#loginError'))
    login(page, 'noprofile@x.gh')
    wait_js(page, "document.getElementById('loginError').textContent.includes('no active')")
    check('account without a profile is refused with explanation', page.is_visible('#loginForm'), page.inner_text('#loginError'))

    # ---- Chief Auditor ----
    login(page, 'chief@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    check('chief sees all 7 tabs', len(visible_tabs(page)) == 7, visible_tabs(page))
    check('account menu shows name and role', 'Ama Chief' in page.inner_text('#accountName') and 'Chief' in page.inner_text('#accountRole'))
    check('archived finding AF-005 is left off', not any(f['id'] == 'AF-005' for f in page.evaluate('findings')))
    check('hidden code in Condition is stripped', page.evaluate("findings[0].condition").find('onerror') == -1 and '<script' not in page.evaluate("findings[0].condition") and '<table>' in page.evaluate("findings[0].condition"), page.evaluate("findings[0].condition"))
    check('latest progress note is the newest one', page.evaluate("findings[0]._lastNote") == 'Newest note')
    check('letter links back to its finding ref', page.evaluate("mlRecords[0].findingIds") == ['AF-001'] and page.evaluate("mlRecords[0].status") == 'Issued')
    check('action plan maps accepted=true to Y', page.evaluate("mapRecords[0].accepted") == 'Y')
    check('report sections load per centre name', page.evaluate("centreMetrics['Kumasi'].intros[0].title") == 'Intro title' and page.evaluate("centreMetrics['Tema'].intros.length") == 0)
    statuses = page.evaluate("findings.map(computeRecord).map(f => f.id + ':' + f.status)")
    check('statuses: closed from database stage, overdue by date', statuses == ['AF-001:In Progress', 'AF-002:In Progress', 'AF-003:Overdue', 'AF-004:Closed'], statuses)
    page.click('.tab[data-tab="all"]')
    reg = page.inner_text('#masterTableBody')
    check('registry shows Draft and Awaiting validation badges', 'Draft' in reg and 'Awaiting validation' in reg)
    check('chief sees Publish only on the draft', count_visible(page, '#masterTableBody button:has-text("Publish")') == 1)
    check('chief sees Archive, no Delete', count_visible(page, '#masterTableBody button:has-text("Archive")') == 4 and count_visible(page, '#masterTableBody button:has-text("Del")') == 0)
    check('chief sees import and export buttons', page.is_visible('text=Import v2.5 backup') and page.is_visible('text=Export JSON'))
    check('Reset Sample Data is gone', page.locator('text=Reset Sample Data').count() == 0)
    check('header backup buttons are gone', page.locator('text=Restore backup').count() == 0)

    page.click('#masterTableBody button:has-text("Publish")'); wait_js(page, "document.getElementById('autoSaveText').textContent.startsWith('Saved')")
    w = [x for x in fake.writes if x[1] == 'findings'][-1]
    check('Publish sends status=open for the draft only', w[0] == 'PATCH' and w[2] == {'status': 'open'} and w[3].get('id') == 'eq.f2', w)

    page.evaluate("openEditModal('AF-001')")
    check('published finding has its due date locked', page.is_disabled('#f_due'))
    check('department is a dropdown with the database list', page.eval_on_selector('#f_dept', "e => e.tagName") == 'SELECT' and page.input_value('#f_dept') == 'Inventory Control')
    page.fill('#f_title', 'Edited title'); page.fill('#f_progress', '45'); page.fill('#f_intro', 'New intro')
    page.click('#recordForm button[type=submit]'); wait_js(page, "document.getElementById('recordModal').style.display === 'none'")
    fw = [x for x in fake.writes if x[1] == 'findings'][-1]; ew = [x for x in fake.writes if x[1] == 'engagements'][-1]
    check('edit sends title, keeps due date out, moves open->in_progress', fw[0] == 'PATCH' and fw[2]['title'] == 'Edited title' and 'due_on' not in fw[2] and fw[2]['status'] == 'in_progress' and fw[2]['department_id'] == 'd2', fw)
    check('edit updates the shared engagement intro', ew[0] == 'PATCH' and ew[2]['intro'] == 'New intro' and ew[3]['id'] == 'eq.e1', ew)
    check('saved Condition is cleaned before sending', 'onerror' not in fw[2]['condition_html'] and 'script' not in fw[2]['condition_html'], fw[2]['condition_html'])

    page.evaluate("openEditModal('AF-001')"); page.fill('#f_progress', '100')
    page.click('#recordForm button[type=submit]'); wait_js(page, "document.getElementById('recordModal').style.display === 'none'")
    check('progress 100 closes a published finding', [x for x in fake.writes if x[1] == 'findings'][-1][2]['status'] == 'closed')

    page.evaluate("openAddModal()")
    check('new finding: due date editable', not page.is_disabled('#f_due'))
    page.select_option('#f_centre', 'Tema'); page.fill('#f_engagement', 'Brand New Audit'); page.select_option('#f_dept', 'Finance')
    page.fill('#f_title', 'New finding'); page.select_option('#f_risk', 'Medium'); page.fill('#f_due', '2027-06-30'); page.fill('#f_progress', '0')
    n_before = len(fake.writes)
    page.click('#recordForm button[type=submit]'); page.click('#recordForm button[type=submit]', force=True, no_wait_after=True) if page.is_visible('#recordModal') else None
    wait_js(page, "document.getElementById('recordModal').style.display === 'none'")
    posts = [x for x in fake.writes[n_before:] if x[1] == 'findings' and x[0] == 'POST']
    check('new finding is created once, as a draft, with due date', len(posts) == 1 and posts[0][2]['status'] == 'draft' and posts[0][2]['due_on'] == '2027-06-30' and posts[0][2]['centre_id'] == C['TEM'], posts)
    check('new audit name creates an engagement', any(x[0] == 'POST' and x[1] == 'engagements' and x[2]['title'] == 'Brand New Audit' for x in fake.writes[n_before:]))

    page.evaluate("openAddModal()"); page.fill('#f_engagement', 'X'); page.fill('#f_title', 'No dept'); page.fill('#f_due', '2027-01-01')
    page.evaluate("document.getElementById('f_dept').removeAttribute('required')")
    page.click('#recordForm button[type=submit]'); page.wait_for_timeout(400)
    check('missing department is refused with a message', any('department' in d.lower() for d in dialogs), dialogs[-1:])
    page.evaluate("closeModal('recordModal')")

    page.click('.tab[data-tab="map"]'); page.evaluate("openMapModal()")
    page.fill('#map_ref', 'MAP-002'); page.select_option('#map_accepted', 'N'); page.fill('#map_office', 'HR')
    page.fill('#map_recommendation', 'r'); page.fill('#map_comments', 'c'); page.fill('#map_actions', 'a')
    page.click('#mapForm button[type=submit]'); wait_js(page, "document.getElementById('mapModal').style.display === 'none'")
    aw = [x for x in fake.writes if x[1] == 'action_plans'][-1]
    check('action plan add sends accepted=false, priority and date', aw[0] == 'POST' and aw[2]['accepted'] is False and aw[2]['priority'] == 'Medium' and aw[2]['ref'] == 'MAP-002', aw)

    page.click('.tab[data-tab="managementletter"]')
    check('letters have no Delete button', page.locator('#sheet-managementletter button:has-text("Del")').count() == 0)
    page.evaluate("openEditMlModal('ML-01')"); page.fill('#ml_subject', 'New subject')
    page.click('#mlForm button[type=submit]'); wait_js(page, "document.getElementById('mlModal').style.display === 'none'")
    lw = [x for x in fake.writes if x[1] in ('management_letters', 'letter_findings')][-3:]
    check('letter edit updates letter then relinks findings', [x[0] + ':' + x[1] for x in lw] == ['PATCH:management_letters', 'DELETE:letter_findings', 'POST:letter_findings'] and lw[0][2]['status'] == 'issued' and lw[2][2] == [{'letter_id': 'l1', 'finding_id': 'f1'}], lw)

    page.click('.tab[data-tab="internalreport"]')
    page.evaluate("openAddCentreMetricItemModal('Kumasi', 'scopes')"); page.fill('#cm_title_input', 'Scope A'); page.fill('#cm_content_input', 'Body')
    page.click('#centreMetricForm button[type=submit]'); wait_js(page, "document.getElementById('centreMetricModal').style.display === 'none'")
    sw = [x for x in fake.writes if x[1] == 'report_sections'][-1]
    check('report section add goes to database with centre id', sw[0] == 'POST' and sw[2] == {'centre_id': C['KUM'], 'section': 'scopes', 'title': 'Scope A', 'content': 'Body', 'sort': 0}, sw)

    fake.refuse_next_patch = True; n = len(dialogs)
    page.evaluate("openEditMlModal('ML-01')"); page.click('#mlForm button[type=submit]'); page.wait_for_timeout(500)
    check('a silent refusal (0 rows) is reported as no permission', any('permission' in d for d in dialogs[n:]) and page.inner_text('#autoSaveText') == 'Not saved', dialogs[n:])
    page.evaluate("closeModal('mlModal')")

    page.click('.account-button'); page.click('#accountMenu >> text=Change password')
    page.fill('#pw_new', 'short'); page.fill('#pw_again', 'short'); page.click('#passwordForm button[type=submit]')
    check('short new password refused', 'at least 10' in page.inner_text('#pwError'))
    page.fill('#pw_new', 'LongEnough123'); page.fill('#pw_again', 'LongEnough123'); page.click('#passwordForm button[type=submit]'); page.wait_for_timeout(400)
    check('password change sent to auth', any(x[0] == 'PUT' and x[2].get('password') == 'LongEnough123' for x in fake.writes))
    check('chief session had no script errors', not errors, errors)
    page.click('.account-button'); page.click('#accountMenu >> text=Sign out'); page.wait_for_selector('#loginScreen', state='visible')
    check('sign out returns to login and clears data', page.evaluate('findings.length') == 0)

    # ---- Focal person ----
    fake, page, errors, dialogs = new_page()
    login(page, 'focal@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    check('focal person sees Self-Service, Dashboard, Action Plan only', visible_tabs(page) == ['selfservice', 'dashboard', 'map'], visible_tabs(page))
    check('focal person opens on Self-Service', page.is_visible('#sheet-selfservice'))
    check('focal person sees no edit/add buttons anywhere', count_visible(page, '.edit-only') == 0 and page.evaluate("document.body.classList.contains('can-edit')") is False)
    inp = page.locator('#selfServiceTableBody input').first
    check('note box is empty (no longer overwrites agreed action)', inp.input_value() == '')
    check('last note shown under the box', 'Newest note' in page.inner_text('#selfServiceTableBody'))
    inp.fill('Fixed the racks'); inp.press('Enter'); wait_js(page, "document.getElementById('autoSaveText').textContent.startsWith('Saved')")
    rw = [x for x in fake.writes if x[0] == 'RPC']
    check('note goes through submit_update for the right finding', rw and rw[-1][1] == 'submit_update' and rw[-1][2] == {'p_finding': 'f1', 'p_note': 'Fixed the racks'}, rw)
    check('focal person direct writes: none', not [x for x in fake.writes if x[0] in ('POST', 'PATCH', 'DELETE')])
    check('Mark Corrected is gone', page.locator('text=Mark Corrected').count() == 0)
    check('focal session had no script errors', not errors, errors)

    # ---- Executive ----
    fake, page, errors, dialogs = new_page()
    login(page, 'exec@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    check('executive tabs match the design doc', sorted(visible_tabs(page)) == sorted(['dashboard', 'flash', 'internalreport', 'all', 'map', 'managementletter']), visible_tabs(page))
    page.click('.tab[data-tab="all"]')
    check('executive registry is read-only', count_visible(page, '#sheet-all button.edit-only, #sheet-all .chief-only') == 0)
    check('executive session had no script errors', not errors, errors)

    # ---- Centre manager ----
    fake, page, errors, dialogs = new_page()
    login(page, 'mgr@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    check('centre manager tabs match the design doc', visible_tabs(page) == ['selfservice', 'dashboard', 'flash', 'internalreport', 'map', 'managementletter'], visible_tabs(page))
    check('manager session had no script errors', not errors, errors)

    # ---- Auditor ----
    fake, page, errors, dialogs = new_page()
    login(page, 'aud@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    page.click('.tab[data-tab="all"]')
    check('auditor can edit but not publish/archive/import', count_visible(page, '#masterTableBody .edit-only') == 4 and count_visible(page, '#sheet-all .chief-only') == 0)
    check('auditor session had no script errors', not errors, errors)

    # ---- Admin ----
    fake, page, errors, dialogs = new_page()
    login(page, 'admin@x.gh'); page.wait_for_selector('#loginScreen', state='hidden')
    check('admin sees no audit tabs and an explanation', visible_tabs(page) == [] and page.is_visible('#noPagesNotice'))
    check('admin session had no script errors', not errors, errors)

    # ---- Session survives a reload ----
    page.reload(); page.wait_for_selector('#loginScreen', state='hidden', timeout=5000)
    check('reload keeps you signed in', page.is_visible('#noPagesNotice'))
    browser.close()

failed = [r for r in results if not r[1]]
print(f'\n{len(results) - len(failed)}/{len(results)} passed')
sys.exit(1 if failed else 0)
