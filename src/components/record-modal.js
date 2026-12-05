// The Add / Edit finding form: opening it, filling it and saving it to the database.

function populateCentreDefaultsIntoModal(centreName) {
  const introEl = document.getElementById('f_intro');
  const scopeEl = document.getElementById('f_scope');
  const objEl = document.getElementById('f_objectives');
  const methEl = document.getElementById('f_methodology');

  const cData = centreMetrics[centreName];
  if (!introEl.value && cData && cData.intros && cData.intros[0]) introEl.value = cData.intros[0].content;
  if (!scopeEl.value && cData && cData.scopes && cData.scopes[0]) scopeEl.value = cData.scopes[0].content;
  if (!objEl.value && cData && cData.objectives) objEl.value = cData.objectives.map(o => o.content).join('\n');
  if (!methEl.value && cData && cData.methodologies && cData.methodologies[0]) methEl.value = cData.methodologies[0].content;
}

// Department choices come from the database list (kept by the System Administrator)
function fillDeptOptions(selected) {
  const sel = document.getElementById('f_dept');
  const names = lookups.departments.map(d => d.name);
  if (selected && !names.includes(selected)) names.push(selected);
  sel.innerHTML = '<option value="">Choose a department...</option>' +
    names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
  sel.value = selected || '';
}

// A published finding's due date is locked: it changes only through an approved extension request
function setDueLocked(locked) {
  const due = document.getElementById('f_due');
  due.disabled = locked;
  due.title = locked ? 'Published: the due date changes only through an approved extension request' : '';
}

function openAddModal(preselectCentre) {
  document.getElementById('editRecordId').value = '';
  document.getElementById('recordForm').reset();
  document.getElementById('f_condition').innerHTML = '';
  fillDeptOptions('');
  setDueLocked(false);
  
  const todayIso = TODAY_STR;
  document.getElementById('f_entered').value = todayIso;
  document.getElementById('f_identified').value = todayIso;
  
  const centreSelect = document.getElementById('f_centre');
  const activeCentre = preselectCentre || activeCentreReportTab || 'Kumasi';
  const effectiveCentre = activeCentre === 'Compile' ? 'Kumasi' : activeCentre;

  centreSelect.value = effectiveCentre;
  if (preselectCentre) {
    centreSelect.disabled = true;
    document.getElementById('modalTitle').textContent = `Add New ${preselectCentre} Report (All Metrics 1 to 5)`;
  } else {
    centreSelect.disabled = false;
    document.getElementById('modalTitle').textContent = `Add New Internal Audit Report (All Metrics 1 to 5)`;
  }

  populateCentreDefaultsIntoModal(effectiveCentre);
  document.getElementById('recordModal').style.display = 'flex';
}

function openEditModal(findingId) {
  const item = findings.find(f => f.id === findingId);
  if (!item) return;

  document.getElementById('editRecordId').value = item.id;
  document.getElementById('modalTitle').textContent = `Edit Report (${item.id}) — All Metrics 1 to 5`;

  document.getElementById('f_entered').value = item.entered;
  
  const centreSelect = document.getElementById('f_centre');
  centreSelect.value = item.centre;
  centreSelect.disabled = false;

  document.getElementById('f_engagement').value = item.engagement;
  fillDeptOptions(item.dept);
  setDueLocked(item._stage !== 'draft');
  
  document.getElementById('f_intro').value = item.intro || '';
  document.getElementById('f_scope').value = item.scope || '';
  document.getElementById('f_objectives').value = item.objectives || '';
  document.getElementById('f_methodology').value = item.methodology || '';

  document.getElementById('f_title').value = item.title;
  document.getElementById('f_risk').value = item.risk;
  document.getElementById('f_identified').value = item.identified;
  document.getElementById('f_due').value = item.due;
  document.getElementById('f_progress').value = item.progress;
  document.getElementById('f_criteria').value = item.criteria || '';
  
  document.getElementById('f_condition').innerHTML = cleanHtml(item.condition);
  setTimeout(() => {
    applyResizersToTables();
  }, 50);

  document.getElementById('f_cause').value = item.cause || '';
  document.getElementById('f_consequence').value = item.consequence || '';
  document.getElementById('f_notes').value = item.notes || '';

  document.getElementById('recordModal').style.display = 'flex';
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = 'none';
}

function getCleanConditionHtml() {
  const editor = document.getElementById('f_condition');
  const clone = editor.cloneNode(true);
  clone.querySelectorAll('.col-resizer, .table-mover-handle, .table-resizer-corner').forEach(el => el.remove());
  clone.querySelectorAll('table').forEach(tbl => {
    tbl.removeAttribute('data-resizable');
  });
  return clone.innerHTML;
}

document.getElementById('recordForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  const editId = document.getElementById('editRecordId').value;
  const centreSelect = document.getElementById('f_centre');
  const selectedCentre = centreSelect.value;

  const payload = {
    entered: document.getElementById('f_entered').value,
    centre: selectedCentre,
    engagement: document.getElementById('f_engagement').value,
    dept: document.getElementById('f_dept').value,
    intro: document.getElementById('f_intro').value,
    scope: document.getElementById('f_scope').value,
    objectives: document.getElementById('f_objectives').value,
    methodology: document.getElementById('f_methodology').value,
    title: document.getElementById('f_title').value,
    risk: document.getElementById('f_risk').value,
    identified: document.getElementById('f_identified').value,
    due: document.getElementById('f_due').value,
    progress: parseInt(document.getElementById('f_progress').value, 10) || 0,
    criteria: document.getElementById('f_criteria').value,
    condition: getCleanConditionHtml(),
    cause: document.getElementById('f_cause').value,
    consequence: document.getElementById('f_consequence').value,
    notes: document.getElementById('f_notes').value
  };

  const saved = await saveThenRefresh(() => saveFinding(editId, payload));
  if (saved) closeModal('recordModal');
});
