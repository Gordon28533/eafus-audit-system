// Loads everything this login may see from the shared database, and reshapes it
// into the same lists the pages have always used (findings, mapRecords, mlRecords, centreMetrics).
// The database only sends rows this person is allowed to see (row-level security).

let lookups = { centres: [], departments: [] }; // the fixed lists, kept by the System Administrator

const LETTER_STATUS_TO_APP = { draft: 'Draft', under_review: 'Under Review', issued: 'Issued', closed: 'Closed' };
const LETTER_STATUS_TO_DB = { 'Draft': 'draft', 'Under Review': 'under_review', 'Issued': 'issued', 'Closed': 'closed' };

async function loadAllData() {
  const [centres, departments, findingRows, updateRows, planRows, letterRows, sectionRows] = await Promise.all([
    dbCall(sb.from('centres').select('id, code, name').order('name')),
    dbCall(sb.from('departments').select('id, name').order('name')),
    dbCall(sb.from('findings').select('*, engagement:engagements(id, title, intro, scope, objectives, methodology)').order('ref')),
    dbCall(sb.from('finding_updates').select('finding_id, note, progress, created_at').order('created_at', { ascending: false })),
    dbCall(sb.from('action_plans').select('*').order('ref')),
    dbCall(sb.from('management_letters').select('*, letter_findings(finding_id)').order('ref')),
    dbCall(sb.from('report_sections').select('*').order('sort'))
  ]);
  lookups = { centres, departments };

  const centreName = id => (centres.find(c => c.id === id) || {}).name || '';
  const deptName = id => (departments.find(d => d.id === id) || {}).name || '';
  const latestUpdate = {};
  updateRows.forEach(u => { if (!latestUpdate[u.finding_id]) latestUpdate[u.finding_id] = u; }); // newest first, so keep the first

  // Archived findings stay in the database (nothing is ever deleted) but are left off the screens
  findings = findingRows.filter(r => !r.archived_at).map(r => toAppFinding(r, centreName(r.centre_id), deptName(r.department_id), latestUpdate[r.id]));
  const refById = {};
  findingRows.forEach(r => { refById[r.id] = r.ref; });

  mapRecords = planRows.map(toAppActionPlan);
  mlRecords = letterRows.map(l => toAppLetter(l, refById));
  centreMetrics = toAppCentreMetrics(sectionRows, centres);
  if (activeSelectedMlRef && !mlRecords.some(m => m.ref === activeSelectedMlRef)) activeSelectedMlRef = null;
}

function toAppFinding(r, centre, dept, lastUpdate) {
  const e = r.engagement || {};
  return {
    id: r.ref, _uuid: r.id, _stage: r.status,
    _lastNote: lastUpdate ? lastUpdate.note : '', _lastNoteAt: lastUpdate ? lastUpdate.created_at.slice(0, 10) : '',
    entered: (r.created_at || '').slice(0, 10), centre, dept,
    engagement: e.title || '', intro: e.intro || '', scope: e.scope || '', objectives: e.objectives || '', methodology: e.methodology || '',
    title: r.title, risk: r.risk, identified: r.identified_on, due: r.due_on, progress: r.progress,
    criteria: r.criteria || '', condition: cleanHtml(r.condition_html), cause: r.cause || '', consequence: r.consequence || '',
    notes: r.agreed_action || ''
  };
}

function toAppActionPlan(m) {
  return {
    ref: m.ref, _uuid: m.id, recommendation: m.recommendation || '', priority: m.priority || '',
    accepted: m.accepted === true ? 'Y' : m.accepted === false ? 'N' : '',
    comments: m.management_comments || '', actions: m.agreed_actions || '', office: m.office || '', target: m.target_on || ''
  };
}

function toAppLetter(l, refById) {
  return {
    ref: l.ref, _uuid: l.id, date: l.issued_on || '', addressee: l.addressee || '', subject: l.subject || '',
    summary: l.summary || '', status: LETTER_STATUS_TO_APP[l.status] || 'Draft',
    findingIds: (l.letter_findings || []).map(lf => refById[lf.finding_id]).filter(Boolean)
  };
}

function toAppCentreMetrics(sectionRows, centres) {
  const out = {};
  centres.forEach(c => { out[c.name] = { intros: [], scopes: [], objectives: [], methodologies: [] }; });
  sectionRows.forEach(s => {
    const c = centres.find(x => x.id === s.centre_id);
    if (c) out[c.name][s.section].push({ id: s.id, title: s.title, content: s.content });
  });
  return out;
}

