// Tab 4 - Audit Reports: the table rows for the 5-C observation views.

function buildAllObservationsRows(findingsList) {
  if (findingsList.length === 0) {
    return `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--muted)">No findings logged for this centre yet. Click "Add New Report" to create one.</td></tr>`;
  }
  return findingsList.map(f => `
    <tr>
      <td>
        <b>${f.id}</b>
        <div style="color:var(--muted); font-size:12px; margin-top:4px; white-space:nowrap;">Due ${fmtDate(f.due)}</div>
      </td>
      <td>
        <div style="font-weight:700; color:var(--navy); font-size:12.5px;">${escapeHtml(f.engagement)}</div>
        <div style="font-size:11px; color:var(--muted); margin-top:2px;"><b>Dept:</b> ${escapeHtml(f.dept)}</div>
        <div style="margin-top:6px;">${badgeHtml('risk', f.risk)}</div>
      </td>
      <td>
        <div style="font-size:13.5px; font-weight:700; color:var(--navy); margin-bottom:8px;">${escapeHtml(f.title)}</div>
        <div class="c5-card">
          <div><b>i. Criteria:</b> ${escapeHtml(f.criteria || 'Not specified (Optional)')}</div>
          <div><b>ii. Condition:</b> <div style="margin-top:4px;">${f.condition || 'Not specified'}</div></div>
          <div><b>iii. Cause:</b> ${escapeHtml(f.cause || 'Not specified (Optional)')}</div>
          <div><b>iv. Consequence:</b> ${escapeHtml(f.consequence || 'Not specified (Optional)')}</div>
          <div><b>v. Corrective Action:</b> ${escapeHtml(f.notes || 'Not specified (Optional)')}</div>
        </div>
      </td>
      <td>
        <div>${badgeHtml('status', f.status)}</div>
        <div class="mini-progress"><span style="width:${Math.max(0, Math.min(100, f.progress))}%"></span></div><div class="num" style="font-size:12px; color:var(--muted); margin-top:4px;">${f.progress}% complete</div>
      </td>
      <td>
        <div style="display:flex; flex-direction:column; gap:6px;">
          <button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button>
          <button class="btn-small delete chief-only" onclick="archiveFinding('${jsStr(f.id)}')"><svg class="ic"><use href="#i-archive"/></svg>Archive</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function buildCriteriaRows(list) {
  if (list.length === 0) return `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--muted)">No records found.</td></tr>`;
  return list.map(f => `
    <tr>
      <td><b>${f.id}</b></td>
      <td>${escapeHtml(f.engagement)}</td>
      <td><strong>${escapeHtml(f.title)}</strong></td>
      <td style="color:var(--navy); font-size:12.5px;">${escapeHtml(f.criteria || 'N/A')}</td>
      <td><button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    </tr>
  `).join('');
}

function buildConditionRows(list) {
  if (list.length === 0) return `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--muted)">No records found.</td></tr>`;
  return list.map(f => `
    <tr>
      <td><b>${f.id}</b></td>
      <td>${escapeHtml(f.dept)}</td>
      <td><strong>${escapeHtml(f.title)}</strong></td>
      <td style="color:var(--navy); font-size:12.5px;">${f.condition || 'N/A'}</td>
      <td><button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    </tr>
  `).join('');
}

function cleanConditionForDisplay(condHtml) {
  if (!condHtml) return '';
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = condHtml;
  tempDiv.querySelectorAll('.col-resizer, .table-mover-handle, .table-resizer-corner').forEach(el => el.remove());
  tempDiv.querySelectorAll('table').forEach(tbl => {
    tbl.removeAttribute('data-resizable');
    tbl.style.position = '';
  });
  return tempDiv.innerHTML;
}

function buildCauseRows(list) {
  if (list.length === 0) return `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--muted)">No records found.</td></tr>`;
  return list.map(f => `
    <tr>
      <td><b>${f.id}</b></td>
      <td>${escapeHtml(f.dept)}</td>
      <td><strong>${escapeHtml(f.title)}</strong></td>
      <td style="color:var(--navy); font-size:12.5px;">${escapeHtml(f.cause || 'N/A')}</td>
      <td><button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    </tr>
  `).join('');
}

function buildConsequenceRows(list) {
  if (list.length === 0) return `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--muted)">No records found.</td></tr>`;
  return list.map(f => `
    <tr>
      <td><b>${f.id}</b></td>
      <td>${badgeHtml('risk', f.risk)}</td>
      <td><strong>${escapeHtml(f.title)}</strong></td>
      <td style="color:var(--navy); font-size:12.5px;">${escapeHtml(f.consequence || 'N/A')}</td>
      <td><button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    </tr>
  `).join('');
}

function buildActionRows(list) {
  if (list.length === 0) return `<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--muted)">No records found.</td></tr>`;
  return list.map(f => `
    <tr>
      <td><b>${f.id}</b></td>
      <td style="white-space:nowrap">${fmtDate(f.due)}</td>
      <td><b>${f.progress}%</b></td>
      <td style="color:var(--navy); font-size:12.5px;">${escapeHtml(f.notes || 'N/A')}</td>
      <td><button class="btn-small edit edit-only" onclick="openEditModal('${f.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    </tr>
  `).join('');
}
