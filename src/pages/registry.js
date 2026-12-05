// Tab 5 - Findings Registry: the master table and CSV export.

// ==================== TAB 5: MASTER REGISTRY ====================
function renderMasterTable(processed) {
  processed = processed || findings.map(computeRecord);
  const query = (document.getElementById('filterMaster')?.value || '').toLowerCase();
  const tbody = document.getElementById('masterTableBody');
  const pill = document.getElementById('filterPill');
  const pillText = document.getElementById('filterPillText');
  tbody.innerHTML = '';

  let list = processed;
  if (activeCategoryFilter && activeCategoryFilter !== 'all') {
    pill.style.display = 'inline-flex';
    if (activeCategoryFilter === 'High') {
      pillText.textContent = 'Filtered: High Risk Findings';
      list = list.filter(f => f.risk === 'High');
    } else {
      pillText.textContent = 'Filtered: ' + activeCategoryFilter + ' Findings';
      list = list.filter(f => f.status === activeCategoryFilter);
    }
  } else {
    pill.style.display = 'none';
  }

  list.forEach(f => {
    if (query && !JSON.stringify(f).toLowerCase().includes(query)) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${escapeHtml(f.id)}</b>${stageBadgeHtml(f)}</td>
      <td>${fmtDate(f.entered)}</td>
      <td>${escapeHtml(f.centre)}</td>
      <td>${escapeHtml(f.engagement)}</td>
      <td>${escapeHtml(f.title)}</td>
      <td>${escapeHtml(f.dept)}</td>
      <td>${badgeHtml('risk', f.risk)}</td>
      <td>${fmtDate(f.due)}</td>
      <td>${badgeHtml('status', f.status)}</td>
      <td class="num r">${f.progress}%</td>
      <td class="num r">${f.daysOpen}</td>
      <td class="num r">${f.daysOverdue > 0 ? `<span style="color:var(--red); font-weight:600">${f.daysOverdue}</span>` : '—'}</td>
      <td>
        <button class="btn-action btn-edit edit-only" onclick="openEditModal('${jsStr(f.id)}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button>
        ${f._stage === 'draft' ? `<button class="btn-action btn-edit chief-only" onclick="publishFinding('${jsStr(f.id)}')" title="Make it visible to the centre"><svg class="ic"><use href="#i-send"/></svg>Publish</button>` : ''}
        <button class="btn-action btn-del chief-only" onclick="archiveFinding('${jsStr(f.id)}')" title="Remove from the screens; kept in the database"><svg class="ic"><use href="#i-archive"/></svg>Archive</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function exportCSV(scope) {
  let exportData = [];
  let filename = 'Audit_Findings_' + SYSTEM_VERSION.replace(/\W/g, '_') + '_';

  if (scope === 'all') {
    exportData = findings.map(computeRecord);
    filename += 'All_Centres_Master.csv';
  } else {
    exportData = findings.filter(f => f.centre === scope).map(computeRecord);
    filename += scope.replace(/\s+/g, '_') + '_Registry.csv';
  }

  const header = ['Finding ID','Date Entered','Location / Centre','Audit Engagement','Finding Title','Department','Risk Rating','Date Identified','Due Date','Current Status','Remediation Progress %','1. Introduction','2. Scope','3. Objectives','4. Methodology','i. Criteria','ii. Condition','iii. Cause','iv. Consequence','v. Notes'];
  const rows = exportData.map(f => [
    f.id, f.entered, f.centre, f.engagement, f.title, f.dept, f.risk, f.identified, f.due, f.status, f.progress, 
    f.intro||'', f.scope||'', f.objectives||'', f.methodology||'',
    f.criteria||'', (f.condition||'').replace(/<[^>]*>?/gm, ''), f.cause||'', f.consequence||'', f.notes||''
  ]);

  const csvContent = [header, ...rows]
    .map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}
