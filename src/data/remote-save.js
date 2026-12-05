// Saves changes to the shared database, then reloads so every screen shows what the database now holds.
// The database checks every change against the person's role and scope; its refusals are shown as messages.

// Runs one change: shows "Saving...", reloads the data afterwards, and explains any failure.
// Only one change runs at a time, so a double-click cannot save the same thing twice.
let saveInProgress = false;
async function saveThenRefresh(work) {
  if (saveInProgress) return false;
  saveInProgress = true;
  setSaveStatus('saving');
  try {
    await work();
    await loadAllData();
    renderAllViews();
    setSaveStatus('saved');
    return true;
  } catch (e) {
    setSaveStatus('error');
    alert(e.message);
    return false;
  } finally {
    saveInProgress = false;
  }
}

function setSaveStatus(state) {
  const dot = document.getElementById('autoSaveIndicator');
  const text = document.getElementById('autoSaveText');
  if (!dot || !text) return;
  dot.classList.toggle('saving', state === 'saving');
  dot.classList.toggle('failed', state === 'error');
  text.textContent = state === 'saving' ? 'Saving...'
    : state === 'error' ? 'Not saved'
    : 'Saved to database ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// An update or delete the person is not allowed to make changes zero rows instead of failing; treat that as a refusal.
function mustTouch(rows) {
  if (!rows || rows.length === 0) throw new Error('You do not have permission to make this change.');
  return rows;
}

function centreIdByName(name) {
  const c = lookups.centres.find(x => x.name === name);
  if (!c) throw new Error('Unknown centre: ' + name);
  return c.id;
}
function deptIdByName(name) {
  const d = lookups.departments.find(x => x.name === name);
  if (!d) throw new Error('Choose a department from the list. New departments are added by the System Administrator.');
  return d.id;
}

// ---------- Findings ----------
// The engagement (Introduction, Scope, Objectives, Methodology) is shared by every finding with the same audit name in that centre.
async function engagementIdFor(centreId, p) {
  const title = (p.engagement || '').trim();
  if (!title) return null;
  const fields = { intro: p.intro, scope: p.scope, objectives: p.objectives, methodology: p.methodology };
  const found = await dbCall(sb.from('engagements').select('id').eq('centre_id', centreId).eq('title', title).limit(1));
  if (found.length) {
    await dbCall(sb.from('engagements').update(fields).eq('id', found[0].id));
    return found[0].id;
  }
  const made = await dbCall(sb.from('engagements').insert({ centre_id: centreId, title, ...fields }).select('id'));
  return made[0].id;
}

// Progress of 100% closes a published finding; lowering it again reopens it.
function nextStage(stage, progress) {
  if (stage === 'draft') return 'draft';
  if (progress >= 100) return 'closed';
  if (stage === 'closed') return 'in_progress';
  if (stage === 'open' && progress > 0) return 'in_progress';
  return stage;
}

async function saveFinding(editRef, p) {
  const old = editRef ? findings.find(f => f.id === editRef) : null;
  if (old && old._stage !== 'draft' && p.due !== old.due) {
    throw new Error('This finding is published, so its due date can only change through an approved extension request.');
  }
  const centre_id = centreIdByName(p.centre);
  const department_id = deptIdByName(p.dept);
  const engagement_id = await engagementIdFor(centre_id, p);
  const row = {
    engagement_id, centre_id, department_id, title: p.title, risk: p.risk, criteria: p.criteria,
    condition_html: cleanHtml(p.condition), cause: p.cause, consequence: p.consequence, agreed_action: p.notes,
    identified_on: p.identified || TODAY_STR, progress: p.progress
  };
  if (!old) {
    mustTouch(await dbCall(sb.from('findings').insert({ ...row, due_on: p.due, status: 'draft' }).select('id')));
    return;
  }
  if (old._stage === 'draft') row.due_on = p.due;
  row.status = nextStage(old._stage, p.progress);
  mustTouch(await dbCall(sb.from('findings').update(row).eq('id', old._uuid).select('id')));
}

function publishFinding(ref) {
  const f = findings.find(x => x.id === ref);
  if (!f || !confirm(`Publish ${ref}? Centre managers and focal persons in its scope will see it from now on.`)) return;
  saveThenRefresh(async () => mustTouch(await dbCall(sb.from('findings').update({ status: 'open' }).eq('id', f._uuid).select('id'))));
}

function archiveFinding(ref) {
  const f = findings.find(x => x.id === ref);
  if (!f || !confirm(`Archive ${ref}? It leaves every screen but stays in the database and the activity log.`)) return;
  saveThenRefresh(async () => mustTouch(await dbCall(sb.from('findings').update({ archived_at: new Date().toISOString() }).eq('id', f._uuid).select('id'))));
}

// Managers (and audit staff) post a dated progress note. It never overwrites the finding itself.
function addProgressNote(ref, note) {
  const f = findings.find(x => x.id === ref);
  if (!f || !note.trim()) return;
  saveThenRefresh(() => dbCall(sb.rpc('submit_update', { p_finding: f._uuid, p_note: note.trim() })));
}

// ---------- Action plans ----------
async function saveActionPlan(editRef, p) {
  const row = {
    ref: p.ref, recommendation: p.recommendation, priority: p.priority || null,
    accepted: p.accepted === 'Y' ? true : p.accepted === 'N' ? false : null,
    management_comments: p.comments, agreed_actions: p.actions, office: p.office, target_on: p.target || null
  };
  const old = editRef ? mapRecords.find(x => x.ref === editRef) : null;
  if (old) mustTouch(await dbCall(sb.from('action_plans').update(row).eq('id', old._uuid).select('id')));
  else mustTouch(await dbCall(sb.from('action_plans').insert(row).select('id')));
}

async function removeActionPlan(ref) {
  const old = mapRecords.find(x => x.ref === ref);
  if (old) mustTouch(await dbCall(sb.from('action_plans').delete().eq('id', old._uuid).select('id')));
}

// ---------- Management letters ----------
async function saveLetter(editRef, p) {
  const row = {
    ref: p.ref, issued_on: p.date || null, addressee: p.addressee, subject: p.subject,
    summary: p.summary, status: LETTER_STATUS_TO_DB[p.status] || 'draft'
  };
  const old = editRef ? mlRecords.find(x => x.ref === editRef) : null;
  let id;
  if (old) { mustTouch(await dbCall(sb.from('management_letters').update(row).eq('id', old._uuid).select('id'))); id = old._uuid; }
  else id = mustTouch(await dbCall(sb.from('management_letters').insert(row).select('id')))[0].id;

  await dbCall(sb.from('letter_findings').delete().eq('letter_id', id));
  const ids = p.findingIds.map(ref => (findings.find(f => f.id === ref) || {})._uuid).filter(Boolean);
  if (ids.length) await dbCall(sb.from('letter_findings').insert(ids.map(finding_id => ({ letter_id: id, finding_id }))));
}

// ---------- Report sections (Introduction, Scope, Objectives, Methodology per centre) ----------
async function saveSection(centre, section, itemId, title, content) {
  if (itemId) {
    mustTouch(await dbCall(sb.from('report_sections').update({ title, content }).eq('id', itemId).select('id')));
    return;
  }
  const sort = ((centreMetrics[centre] || {})[section] || []).length;
  mustTouch(await dbCall(sb.from('report_sections').insert({ centre_id: centreIdByName(centre), section, title, content, sort }).select('id')));
}

async function removeSection(itemId) {
  mustTouch(await dbCall(sb.from('report_sections').delete().eq('id', itemId).select('id')));
}
