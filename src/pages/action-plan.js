// Tab 6 - Action Plan (MAP): table, add/edit form and CSV export.

// ==================== TAB 6: MANAGEMENT ACTION PLAN ====================
function renderMapTable() {
  const query = (document.getElementById('filterMapSearch')?.value || '').toLowerCase();
  const tbody = document.getElementById('mapTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (mapRecords.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--muted)">No Management Action Plan items found. Click "Add New Action Plan" to create one.</td></tr>`;
    return;
  }

  mapRecords.forEach(item => {
    if (query && !JSON.stringify(item).toLowerCase().includes(query)) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${escapeHtml(item.ref)}</b></td>
      <td style="font-size:12px;">${escapeHtml(item.recommendation)}</td>
      <td>${badgeHtml('risk', item.priority)}</td>
      <td>${badgeHtml('accepted', item.accepted)}</td>
      <td style="font-size:12px;">${escapeHtml(item.comments)}</td>
      <td style="font-size:12px;">${escapeHtml(item.actions)}</td>
      <td><b>${escapeHtml(item.office)}</b></td>
      <td style="white-space:nowrap">${fmtDate(item.target)}</td>
      <td class="no-print">
        <div style="display:flex; flex-direction:column; gap:6px;">
          <button class="btn-small edit" onclick="openEditMapModal('${jsStr(item.ref)}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button>
          <button class="btn-small delete" onclick="deleteMapRecord('${jsStr(item.ref)}')"><svg class="ic"><use href="#i-trash"/></svg>Del</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openMapModal() {
  document.getElementById('editMapRef').value = '';
  document.getElementById('mapForm').reset();
  document.getElementById('mapModalTitle').textContent = 'Add Management Action Plan Item';
  const in30 = new Date(); in30.setDate(in30.getDate() + 30);
  document.getElementById('map_target').value = localIsoDate(in30);
  document.getElementById('mapModal').style.display = 'flex';
}

function openEditMapModal(refId) {
  const item = mapRecords.find(x => x.ref === refId);
  if (!item) return;

  document.getElementById('editMapRef').value = item.ref;
  document.getElementById('mapModalTitle').textContent = `Edit Management Action Plan (Ref ${item.ref})`;
  document.getElementById('map_ref').value = item.ref;
  document.getElementById('map_priority').value = item.priority;
  document.getElementById('map_accepted').value = item.accepted;
  document.getElementById('map_office').value = item.office;
  document.getElementById('map_target').value = item.target;
  document.getElementById('map_recommendation').value = item.recommendation;
  document.getElementById('map_comments').value = item.comments;
  document.getElementById('map_actions').value = item.actions;

  document.getElementById('mapModal').style.display = 'flex';
}

document.getElementById('mapForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const editRef = document.getElementById('editMapRef').value;
  const payload = {
    ref: document.getElementById('map_ref').value,
    recommendation: document.getElementById('map_recommendation').value,
    priority: document.getElementById('map_priority').value,
    accepted: document.getElementById('map_accepted').value,
    comments: document.getElementById('map_comments').value,
    actions: document.getElementById('map_actions').value,
    office: document.getElementById('map_office').value,
    target: document.getElementById('map_target').value
  };

  if (mapRecords.some(x => x.ref === payload.ref && x.ref !== editRef)) {
    alert('Reference "' + payload.ref + '" is already used by another action plan. Please choose a different reference.');
    return;
  }

  if (editRef) {
    const idx = mapRecords.findIndex(x => x.ref === editRef);
    if (idx !== -1) mapRecords[idx] = payload;
  } else {
    mapRecords.push(payload);
  }

  saveToStorage();
  closeModal('mapModal');
  renderMapTable();
});

function deleteMapRecord(refId) {
  if (!confirm('Are you sure you want to delete Management Action Plan Ref ' + refId + '?')) return;
  mapRecords = mapRecords.filter(x => x.ref !== refId);
  saveToStorage();
  renderMapTable();
}

function exportMapCSV() {
  const header = ['Ref', 'Recommendation', 'Priority Rating', 'Accepted (Y/N)', 'Management Comments', 'Agreed Actions', 'Office / Section', 'Target Date'];
  const rows = mapRecords.map(x => [x.ref, x.recommendation, x.priority, x.accepted, x.comments, x.actions, x.office, x.target]);
  const csvContent = [header, ...rows]
    .map(r => r.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Management_Action_Plan_Register.csv';
  a.click();
}
