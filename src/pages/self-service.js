// Tab 3 - Self-Service Portal: managers update notes and mark items corrected.

// ==================== TAB 3: SELF-SERVICE PORTAL ====================
function populateSelfServiceDropdowns() {
  const deptDrop = document.getElementById('selfDeptFilter');
  if (!deptDrop) return;
  const depts = [...new Set(findings.map(f => f.dept))].sort();
  deptDrop.innerHTML = '<option value="All">All Departments</option>';
  depts.forEach(d => { const opt = document.createElement('option'); opt.value = d; opt.textContent = d; deptDrop.appendChild(opt); });
}

function saveManagerNote(id, noteVal) {
  const idx = findings.findIndex(f => f.id === id);
  if (idx !== -1) { findings[idx].notes = noteVal; saveToStorage(); renderAllViews(); }
}

function markSelfCorrected(id) {
  const idx = findings.findIndex(f => f.id === id);
  if (idx !== -1) { findings[idx].progress = 100; findings[idx].notes = 'SELF-CORRECTED: ' + (findings[idx].notes || ''); saveToStorage(); renderAllViews(); }
}

function inspectSelfServiceCategory(category, isRefresh = false) {
  if (!isRefresh) {
    activeSelfServiceCategory = activeSelfServiceCategory === category ? null : category;
  }

  document.getElementById('selfCardRed').classList.toggle('active-card', activeSelfServiceCategory === 'red');
  document.getElementById('selfCardAmber').classList.toggle('active-card', activeSelfServiceCategory === 'amber');
  document.getElementById('selfCardGreen').classList.toggle('active-card', activeSelfServiceCategory === 'green');
  document.getElementById('selfCardChecks').classList.toggle('active-card', activeSelfServiceCategory === 'all');
  document.getElementById('selfCardScore').classList.toggle('active-card', activeSelfServiceCategory === 'score');

  const panel = document.getElementById('selfInspectionPanel');
  const scoreExpl = document.getElementById('selfScoreExplanation');

  if (!activeSelfServiceCategory) {
    panel.style.display = 'none';
    scoreExpl.style.display = 'none';
    return;
  }

  panel.style.display = 'block';
  scoreExpl.style.display = activeSelfServiceCategory === 'score' ? 'block' : 'none';

  const title = document.getElementById('selfInspectionTitle');
  const tbody = document.getElementById('selfInspectionTableBody');
  tbody.innerHTML = '';

  const processed = findings.map(computeRecord);
  const deptVal = document.getElementById('selfDeptFilter')?.value || 'All';
  const centreVal = document.getElementById('selfCentreFilter')?.value || 'All';
  const searchVal = (document.getElementById('selfSearch')?.value || '').toLowerCase();

  let list = processed;
  if (deptVal !== 'All') list = list.filter(f => f.dept === deptVal);
  if (centreVal !== 'All') list = list.filter(f => f.centre === centreVal);
  if (searchVal) list = list.filter(f => JSON.stringify(f).toLowerCase().includes(searchVal));

  if (activeSelfServiceCategory === 'red') {
    list = list.filter(f => f.ragCategory === 'red');
    title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>Inline Self-Correction: <span style="color:var(--danger)"><span class="dot red"></span> Red (Critical &amp; Overdue Issues)</span>`;
  } else if (activeSelfServiceCategory === 'amber') {
    list = list.filter(f => f.ragCategory === 'amber');
    title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>Inline Self-Correction: <span style="color:var(--warning)"><span class="dot amber"></span> Amber (In Progress Control Tasks)</span>`;
  } else if (activeSelfServiceCategory === 'green') {
    list = list.filter(f => f.ragCategory === 'green');
    title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>Inline Self-Correction: <span style="color:var(--success)"><span class="dot green"></span> Green (Self-Corrected / Completed Controls)</span>`;
  } else if (activeSelfServiceCategory === 'score') {
    list = list.filter(f => f.status === 'Overdue');
    title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>Compliance Impactors: <span style="color:var(--purple)">Overdue Exceptions Penalizing Score</span>`;
  } else {
    title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>Inline Self-Correction: <span style="color:var(--blue-accent)">All Monitored Controls</span>`;
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--muted)">No items found matching the selected filters.</td></tr>`;
    return;
  }

  list.forEach(f => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${escapeHtml(f.id)}</b></td>
      <td>${escapeHtml(f.centre)}</td>
      <td><strong>${escapeHtml(f.title)}</strong></td>
      <td>${badgeHtml('risk', f.risk)}</td>
      <td>${fmtDate(f.due)}</td>
      <td>${badgeHtml('status', f.status)}</td>
      <td>
        <input class="input" style="width:100%" value="${escapeHtml(f.notes || '')}" onchange="saveManagerNote('${f.id}', this.value)">
      </td>
      <td>
        ${f.status !== 'Closed' 
          ? `<button class="btn gray btn-small" onclick="markSelfCorrected('${f.id}')"><svg class="ic"><use href="#i-check"/></svg>Mark Corrected</button>` 
          : `<span class="badge success" style="font-size:10px;">Verified Resolved</span>`}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function closeSelfInspectionPanel() {
  activeSelfServiceCategory = null;
  document.getElementById('selfInspectionPanel').style.display = 'none';
  document.getElementById('selfScoreExplanation').style.display = 'none';
  document.getElementById('selfCardRed').classList.remove('active-card');
  document.getElementById('selfCardAmber').classList.remove('active-card');
  document.getElementById('selfCardGreen').classList.remove('active-card');
  document.getElementById('selfCardChecks').classList.remove('active-card');
  document.getElementById('selfCardScore').classList.remove('active-card');
}

function renderSelfServicePortal(processed) {
  processed = processed || findings.map(computeRecord);
  const deptVal = document.getElementById('selfDeptFilter')?.value || 'All';
  const centreVal = document.getElementById('selfCentreFilter')?.value || 'All';
  const searchVal = (document.getElementById('selfSearch')?.value || '').toLowerCase();
  const tbody = document.getElementById('selfServiceTableBody');
  tbody.innerHTML = '';

  let list = processed;
  if (deptVal !== 'All') list = list.filter(f => f.dept === deptVal);
  if (centreVal !== 'All') list = list.filter(f => f.centre === centreVal);
  if (searchVal) list = list.filter(f => JSON.stringify(f).toLowerCase().includes(searchVal));

  const totalChecks = list.length;
  const redCount = list.filter(f => f.ragCategory === 'red').length;
  const amberCount = list.filter(f => f.ragCategory === 'amber').length;
  const greenCount = list.filter(f => f.ragCategory === 'green').length;
  const overdueChecks = list.filter(f => f.status === 'Overdue').length;
  const compScore = totalChecks > 0 ? Math.round(((totalChecks - overdueChecks) / totalChecks) * 100) : 100;

  document.getElementById('self_red').textContent = redCount;
  document.getElementById('self_amber').textContent = amberCount;
  document.getElementById('self_green').textContent = greenCount;
  document.getElementById('self_total').textContent = totalChecks;
  document.getElementById('self_score').textContent = compScore + '%';

  if (activeSelfServiceCategory) {
    inspectSelfServiceCategory(activeSelfServiceCategory, true);
  }

  list.forEach(f => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><b>${escapeHtml(f.id)}</b></td><td>${escapeHtml(f.centre)}</td><td><strong>${escapeHtml(f.title)}</strong></td><td>${badgeHtml('risk', f.risk)}</td><td>${fmtDate(f.due)}</td><td>${badgeHtml('status', f.status)}</td><td><input class="input" style="width:100%" value="${escapeHtml(f.notes || '')}" onchange="saveManagerNote('${jsStr(f.id)}', this.value)"></td><td>${f.status !== 'Closed' ? `<button class="btn gray btn-small" onclick="markSelfCorrected('${jsStr(f.id)}')"><svg class="ic"><use href="#i-check"/></svg>Mark Corrected</button>` : `<span class="badge success" style="font-size:10px;">Verified Resolved</span>`}</td>`;
    tbody.appendChild(tr);
  });
}
