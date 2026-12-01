// Tab 7 - Management Letter: letter list, preview, print and the letter form.

// ==================== TAB 7: MANAGEMENT LETTER ====================
function renderMlTable() {
  const query = (document.getElementById('filterMlSearch')?.value || '').toLowerCase();
  const tbody = document.getElementById('mlTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (mlRecords.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--muted)">No Management Letters found.</td></tr>`;
    document.getElementById('mlPreviewBody').innerHTML = '<p style="text-align:center; color:var(--muted); padding:30px;">No management letter selected.</p>';
    document.getElementById('mlPrevSubHeader').textContent = 'No letter selected.';
    return;
  }

  if (!activeSelectedMlRef && mlRecords.length > 0) {
    activeSelectedMlRef = mlRecords[0].ref;
  }

  mlRecords.forEach(item => {
    if (query && !JSON.stringify(item).toLowerCase().includes(query)) return;
    const count = (item.findingIds || []).length;
    const isSelected = item.ref === activeSelectedMlRef;
    const tr = document.createElement('tr');
    if (isSelected) tr.style.background = '#eff6ff';

    tr.innerHTML = `
      <td style="text-align:center;">
        <input type="radio" name="mlPrintRadio" value="${escapeHtml(item.ref)}" ${isSelected ? 'checked' : ''} onchange="previewMlLetter('${jsStr(item.ref)}')">
      </td>
      <td><b>${escapeHtml(item.ref)}</b></td>
      <td>${fmtDate(item.date)}</td>
      <td><b>${escapeHtml(item.addressee)}</b></td>
      <td style="font-weight:500; color:var(--ink);">${escapeHtml(item.subject)}</td>
      <td><span class="badge prog" style="font-size:11px;">${count} findings</span></td>
      <td>${badgeHtml('mlstatus', item.status)}</td>
      <td>
        <div style="display:flex; gap:4px; align-items:center;">
          <button class="btn-small edit" onclick="previewMlLetter('${jsStr(item.ref)}')"><svg class="ic"><use href="#i-eye"/></svg>Preview</button>
          <button class="btn-small edit" onclick="openEditMlModal('${jsStr(item.ref)}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button>
          <button class="btn-small delete" onclick="deleteMlRecord('${jsStr(item.ref)}')"><svg class="ic"><use href="#i-trash"/></svg>Del</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  if (activeSelectedMlRef) {
    previewMlLetter(activeSelectedMlRef, true);
  }
}

function previewMlLetter(refId, silent) {
  activeSelectedMlRef = refId;
  const item = mlRecords.find(x => x.ref === refId);
  if (!item) return;

  if (!silent) renderMlTable();

  const subHead = document.getElementById('mlPrevSubHeader');
  const body = document.getElementById('mlPreviewBody');

  subHead.textContent = `Letter ref ${item.ref}  ·  Issued to ${item.addressee}  ·  ${fmtDate(item.date)}`;

  const linkedFindings = findings.filter(f => (item.findingIds || []).includes(f.id));

  let findingsHtml = '';
  if (linkedFindings.length === 0) {
    findingsHtml = `<p style="color:var(--muted); font-size:13px; text-align:center; padding:16px;">No specific audit findings linked to this management letter.</p>`;
  } else {
    linkedFindings.forEach((f, idx) => {
      findingsHtml += `
        <div style="background:#f8fafc; border:1px solid var(--border-light); border-radius:8px; padding:16px; margin-bottom:16px; break-inside:avoid;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; border-bottom:1px solid var(--border-light); padding-bottom:6px;">
            <h4 style="font-size:14px; font-weight:700; color:var(--navy);">${idx + 1}. [${escapeHtml(f.centre.toUpperCase())}] ${escapeHtml(f.id)}: ${escapeHtml(f.title)}</h4>
            <div>${badgeHtml('risk', f.risk)}</div>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px; font-size:12px; color:var(--muted);">
            <div><b>Department:</b> ${escapeHtml(f.dept)}</div>
            <div><b>Target Due Date:</b> ${fmtDate(f.due)}</div>
          </div>
          <div style="font-size:12.5px; line-height:1.5; display:flex; flex-direction:column; gap:6px;">
            <div><b>i. Criteria:</b> ${escapeHtml(f.criteria || 'N/A')}</div>
            <div><b>ii. Condition:</b> <div style="margin-top:2px;">${cleanConditionForDisplay(f.condition) || 'N/A'}</div></div>
            <div><b>iii. Cause:</b> ${escapeHtml(f.cause || 'N/A')}</div>
            <div><b>iv. Consequence:</b> ${escapeHtml(f.consequence || 'N/A')}</div>
            <div><b>v. Agreed Corrective Actions:</b> ${escapeHtml(f.notes || 'N/A')}</div>
          </div>
        </div>
      `;
    });
  }

  body.innerHTML = `
    <div style="margin-bottom:20px; font-size:13.5px; color:#334155; line-height:1.6;">
      <p style="margin-bottom:10px;"><b>TO:</b> ${escapeHtml(item.addressee)}</p>
      <p style="margin-bottom:10px;"><b>DATE:</b> ${fmtDate(item.date)}</p>
      <p style="margin-bottom:14px;"><b>SUBJECT:</b> <span style="font-weight:600;">${escapeHtml(item.subject)}</span></p>
      
      <div style="background:#f1f5f9; padding:16px; border-radius:8px; border-left:4px solid var(--blue-accent); margin-bottom:20px;">
        <h4 style="font-size:13px; font-weight:700; color:var(--navy); margin-bottom:6px;">Executive Summary &amp; Overview</h4>
        <p>${escapeHtml(item.summary)}</p>
      </div>

      <h3 style="font-size:15px; font-weight:700; color:var(--navy); border-bottom:2px solid var(--navy); padding-bottom:6px; margin-bottom:14px;">
        Consolidated Audit Findings (${linkedFindings.length} Selected Reports)
      </h3>
      ${findingsHtml}
    </div>
  `;
}

function printSelectedManagementLetter() {
  if (!activeSelectedMlRef) {
    alert('Please select a Management Letter from the table to print.');
    return;
  }
  window.print();
}

// MANAGEMENT LETTER SELECT CHECKS
function openMlModal() {
  document.getElementById('editMlRef').value = '';
  document.getElementById('mlForm').reset();
  document.getElementById('mlModalTitle').textContent = 'Generate Consolidated Management Letter';
  document.getElementById('ml_date').value = TODAY_STR;
  
  buildMlFindingsChecklist([]);
  document.getElementById('mlModal').style.display = 'flex';
}

function openEditMlModal(refId) {
  const item = mlRecords.find(x => x.ref === refId);
  if (!item) return;

  document.getElementById('editMlRef').value = item.ref;
  document.getElementById('mlModalTitle').textContent = `Edit Management Letter (${item.ref})`;
  document.getElementById('ml_ref').value = item.ref;
  document.getElementById('ml_date').value = item.date;
  document.getElementById('ml_addressee').value = item.addressee;
  document.getElementById('ml_subject').value = item.subject;
  document.getElementById('ml_summary').value = item.summary;
  document.getElementById('ml_status').value = item.status;

  buildMlFindingsChecklist(item.findingIds || []);
  document.getElementById('mlModal').style.display = 'flex';
}

function buildMlFindingsChecklist(selectedIds) {
  const tbody = document.getElementById('mlFindingsCheckboxList');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (findings.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:16px; color:var(--muted)">No audit reports found in registry.</td></tr>`;
    return;
  }

  findings.forEach(f => {
    const isChecked = selectedIds.includes(f.id) ? 'checked' : '';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="text-align:center;"><input type="checkbox" class="ml-finding-chk" value="${f.id}" ${isChecked}></td>
      <td><b>${f.id}</b></td>
      <td>${escapeHtml(f.centre)}</td>
      <td>${escapeHtml(f.engagement)}</td>
      <td>${escapeHtml(f.title)}</td>
      <td>${badgeHtml('risk', f.risk)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function toggleSelectAllMlFindings(masterChk) {
  document.querySelectorAll('.ml-finding-chk').forEach(chk => chk.checked = masterChk.checked);
}

document.getElementById('mlForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const editRef = document.getElementById('editMlRef').value;
  
  const selectedFindingIds = [];
  document.querySelectorAll('.ml-finding-chk:checked').forEach(chk => {
    selectedFindingIds.push(chk.value);
  });

  const payload = {
    ref: document.getElementById('ml_ref').value,
    date: document.getElementById('ml_date').value,
    addressee: document.getElementById('ml_addressee').value,
    subject: document.getElementById('ml_subject').value,
    summary: document.getElementById('ml_summary').value,
    status: document.getElementById('ml_status').value,
    findingIds: selectedFindingIds
  };

  if (mlRecords.some(x => x.ref === payload.ref && x.ref !== editRef)) {
    alert('Letter reference "' + payload.ref + '" already exists. Please choose a different reference.');
    return;
  }

  if (editRef) {
    const idx = mlRecords.findIndex(x => x.ref === editRef);
    if (idx !== -1) mlRecords[idx] = payload;
  } else {
    mlRecords.push(payload);
  }

  activeSelectedMlRef = payload.ref;
  saveToStorage();
  closeModal('mlModal');
  renderMlTable();
});

function deleteMlRecord(refId) {
  if (!confirm('Are you sure you want to delete Management Letter ' + refId + '?')) return;
  mlRecords = mlRecords.filter(x => x.ref !== refId);
  if (activeSelectedMlRef === refId) {
    activeSelectedMlRef = mlRecords.length > 0 ? mlRecords[0].ref : null;
  }
  saveToStorage();
  renderMlTable();
}
