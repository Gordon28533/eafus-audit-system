// Tab 2 - Executive Flash Report: Red / Amber / Green tiles and leadership lists.

// ==================== TAB 2: EXECUTIVE FLASH REPORT ====================
function renderFlashReport(processed) {
  processed = processed || findings.map(computeRecord);
  const filterLoc = document.getElementById('flashLocationFilter')?.value || 'All';
  let list = filterLoc === 'All' ? processed : processed.filter(f => f.centre === filterLoc);

  const redItems = list.filter(f => f.ragCategory === 'red');
  const amberItems = list.filter(f => f.ragCategory === 'amber');
  const greenItems = list.filter(f => f.ragCategory === 'green');

  document.getElementById('ragRed').textContent = redItems.length;
  document.getElementById('ragAmber').textContent = amberItems.length;
  document.getElementById('ragGreen').textContent = greenItems.length;

  if (activeRagInspectionColor) renderRagInspectionPanel(list);
  else closeRagInspectionPanel(true);

  const majorBox = document.getElementById('flashMajorFindings');
  majorBox.innerHTML = '';
  const critical = list.filter(f => f.status === 'Overdue' || f.risk === 'High').sort((a,b) => ({High:0,Medium:1,Low:2}[a.risk] - {High:0,Medium:1,Low:2}[b.risk]) || (b.daysOverdue - a.daysOverdue));
  critical.forEach(f => {
    const div = document.createElement('div');
    div.className = `narrative-item ${f.status === 'Overdue' ? '' : 'amber'}`;
    div.innerHTML = `<h4>${escapeHtml(f.id)}: ${escapeHtml(f.title)} (${escapeHtml(f.centre)}) ${badgeHtml('status', f.status)}</h4><p><b>Impact:</b> ${escapeHtml(f.consequence || 'Non-compliance poses immediate risk.')}</p>`;
    majorBox.appendChild(div);
  });

  const rootBox = document.getElementById('flashRootCauses');
  rootBox.innerHTML = '';
  list.forEach(f => {
    const div = document.createElement('div');
    div.className = 'root-cause-row';
    div.innerHTML = `<h4>${escapeHtml(f.dept)}<br>${badgeHtml('risk', f.risk)}</h4><div><strong>${escapeHtml(f.id)}: ${escapeHtml(f.title)}</strong><p><b>Root Cause:</b> ${escapeHtml(f.cause || 'Analysis pending.')}</p></div>`;
    rootBox.appendChild(div);
  });

  const actionBox = document.getElementById('flashPriorityActions');
  actionBox.innerHTML = '';
  const actionable = list.filter(f => f.status !== 'Closed').sort((a,b) => new Date(a.due) - new Date(b.due));
  actionable.forEach(f => {
    const div = document.createElement('div');
    div.className = 'root-cause-row';
    div.innerHTML = `<h4 style="color:var(--danger)">Due ${fmtDate(f.due)}</h4><div><strong>${escapeHtml(f.centre)} — ${escapeHtml(f.title)}</strong><p>${escapeHtml(f.notes || 'Corrective plan scheduled.')}</p></div>`;
    actionBox.appendChild(div);
  });
}

function inspectRagCategory(color) {
  activeRagInspectionColor = activeRagInspectionColor === color ? null : color;
  document.getElementById('ragBoxRed').classList.toggle('active-rag', activeRagInspectionColor === 'red');
  document.getElementById('ragBoxAmber').classList.toggle('active-rag', activeRagInspectionColor === 'amber');
  document.getElementById('ragBoxGreen').classList.toggle('active-rag', activeRagInspectionColor === 'green');
  renderFlashReport(findings.map(computeRecord));
}

function renderRagInspectionPanel(list) {
  const panel = document.getElementById('ragInspectionPanel');
  const title = document.getElementById('ragPanelTitle');
  const tbody = document.getElementById('ragPanelTableBody');
  if (!activeRagInspectionColor) { panel.style.display = 'none'; return; }
  panel.style.display = 'block';
  const filteredItems = list.filter(f => f.ragCategory === activeRagInspectionColor);
  title.innerHTML = `<svg class="ic"><use href="#i-search"/></svg>${activeRagInspectionColor[0].toUpperCase() + activeRagInspectionColor.slice(1)} findings <span class="pill-badge">${filteredItems.length}</span>`;
  tbody.innerHTML = '';
  filteredItems.forEach(f => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><b>${escapeHtml(f.id)}</b></td><td>${fmtDate(f.entered)}</td><td>${escapeHtml(f.centre)}</td><td>${escapeHtml(f.engagement)}</td><td><strong>${escapeHtml(f.title)}</strong></td><td>${escapeHtml(f.dept)}</td><td>${badgeHtml('risk', f.risk)}</td><td>${fmtDate(f.due)}</td><td>${badgeHtml('status', f.status)}</td><td>${f.progress}%</td><td><button class="btn-action btn-edit" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>`;
    tbody.appendChild(tr);
  });
}

function closeRagInspectionPanel(silent) {
  activeRagInspectionColor = null;
  document.getElementById('ragInspectionPanel').style.display = 'none';
  document.getElementById('ragBoxRed').classList.remove('active-rag');
  document.getElementById('ragBoxAmber').classList.remove('active-rag');
  document.getElementById('ragBoxGreen').classList.remove('active-rag');
}
