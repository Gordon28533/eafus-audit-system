// Tab 4 - Audit Reports: switching centres and metric sections, and editing Intro/Scope/Objectives/Methodology items.

// ==================== TAB 4: INTERNAL AUDIT REPORT DASHBOARDS ====================
function switchCentreReportDashboard(centreKey) {
  activeCentreReportTab = centreKey;
  
  document.querySelectorAll('.centre-sel-btn').forEach(b => b.classList.remove('active'));
  const btnId = 'selbtn-' + (centreKey === 'Head Office' ? 'HeadOffice' : centreKey);
  document.getElementById(btnId)?.classList.add('active');

  document.querySelectorAll('.centre-dashboard-box').forEach(box => box.classList.remove('active'));
  const targetId = 'dashboard-box-' + (centreKey === 'Head Office' ? 'HeadOffice' : centreKey);
  document.getElementById(targetId)?.classList.add('active');

  if (centreKey === 'Compile') {
    renderCompiledReport();
  }
}

function activateCentreMetric(centreKey, metricKey) {
  activeMetricByCentre[centreKey] = metricKey;
  const safeKey = centreKey === 'Head Office' ? 'HeadOffice' : centreKey;
  
  document.querySelectorAll(`.mbtn-${safeKey}`).forEach(b => b.classList.remove('active'));
  document.getElementById(`mbtn-${safeKey}-${metricKey}`)?.classList.add('active');

  document.querySelectorAll(`.mview-${safeKey}`).forEach(v => v.classList.remove('active'));
  document.getElementById(`mview-${safeKey}-${metricKey}`)?.classList.add('active');
}

function activate5CSubMetric(centreKey, cKey) {
  active5CByCentre[centreKey] = cKey;
  const safeKey = centreKey === 'Head Office' ? 'HeadOffice' : centreKey;

  document.querySelectorAll(`.c5btn-${safeKey}`).forEach(b => b.classList.remove('active'));
  document.getElementById(`c5btn-${safeKey}-${cKey}`)?.classList.add('active');

  document.querySelectorAll(`.c5view-${safeKey}`).forEach(v => v.classList.remove('active'));
  document.getElementById(`c5view-${safeKey}-${cKey}`)?.classList.add('active');
}

function openAddMetricSpecificModal(centre, fieldKey) {
  openAddModal(centre);
  
  setTimeout(() => {
    const elMap = {
      'criteria': 'f_criteria',
      'condition': 'f_condition',
      'cause': 'f_cause',
      'consequence': 'f_consequence',
      'notes': 'f_notes'
    };
    const targetId = elMap[fieldKey];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.focus();
        el.style.border = '2px solid var(--blue-accent)';
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, 150);
}

function renderMetricItemsList(centreKey, metricType) {
  const cData = centreMetrics[centreKey] || defaultCentreMetrics[centreKey];
  const items = cData[metricType] || [];

  if (items.length === 0) {
    return `<p style="font-size:13px; color:var(--muted); padding:10px 0;">No items defined yet. Click the "Add New" button above to insert one.</p>`;
  }

  return items.map(item => `
    <div class="interactive-block">
      <div class="block-header">
        <h4>${escapeHtml(item.title)}</h4>
        <div class="block-actions">
          <button class="btn-small edit" onclick="openEditCentreMetricItemModal('${centreKey}', '${metricType}', '${item.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button>
          <button class="btn-small delete" onclick="deleteCentreMetricItem('${centreKey}', '${metricType}', '${item.id}')"><svg class="ic"><use href="#i-trash"/></svg>Delete</button>
        </div>
      </div>
      <div class="block-content">${escapeHtml(item.content)}</div>
    </div>
  `).join('');
}

function openAddCentreMetricItemModal(centreKey, metricType) {
  const labelMap = {
    intros: 'Introduction Section',
    scopes: 'Scope Boundary',
    objectives: 'Strategic Objective Target',
    methodologies: 'Methodology Procedure / Sample'
  };

  document.getElementById('cm_centre').value = centreKey;
  document.getElementById('cm_metricType').value = metricType;
  document.getElementById('cm_itemId').value = '';

  document.getElementById('centreMetricModalTitle').textContent = `Add New ${labelMap[metricType]} — ${centreKey}`;
  document.getElementById('cm_title_input').value = '';
  document.getElementById('cm_content_input').value = '';

  document.getElementById('centreMetricModal').style.display = 'flex';
}

function openEditCentreMetricItemModal(centreKey, metricType, itemId) {
  const cData = centreMetrics[centreKey] || defaultCentreMetrics[centreKey];
  const item = (cData[metricType] || []).find(x => x.id === itemId);
  if (!item) return;

  const labelMap = {
    intros: 'Introduction Section',
    scopes: 'Scope Boundary',
    objectives: 'Strategic Objective Target',
    methodologies: 'Methodology Procedure / Sample'
  };

  document.getElementById('cm_centre').value = centreKey;
  document.getElementById('cm_metricType').value = metricType;
  document.getElementById('cm_itemId').value = item.id;

  document.getElementById('centreMetricModalTitle').textContent = `Edit ${labelMap[metricType]} — ${centreKey}`;
  document.getElementById('cm_title_input').value = item.title;
  document.getElementById('cm_content_input').value = item.content;

  document.getElementById('centreMetricModal').style.display = 'flex';
}

function deleteCentreMetricItem(centreKey, metricType, itemId) {
  if (!confirm('Are you sure you want to delete this metric entry?')) return;
  if (!centreMetrics[centreKey]) centreMetrics[centreKey] = JSON.parse(JSON.stringify(defaultCentreMetrics[centreKey]));
  centreMetrics[centreKey][metricType] = (centreMetrics[centreKey][metricType] || []).filter(x => x.id !== itemId);
  saveToStorage();
  renderAllViews();
}

document.getElementById('centreMetricForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const centre = document.getElementById('cm_centre').value;
  const metricType = document.getElementById('cm_metricType').value;
  const itemId = document.getElementById('cm_itemId').value;
  const title = document.getElementById('cm_title_input').value;
  const content = document.getElementById('cm_content_input').value;

  if (!centreMetrics[centre]) {
    centreMetrics[centre] = JSON.parse(JSON.stringify(defaultCentreMetrics[centre] || { intros:[], scopes:[], objectives:[], methodologies:[] }));
  }
  if (!centreMetrics[centre][metricType]) {
    centreMetrics[centre][metricType] = [];
  }

  if (itemId) {
    const idx = centreMetrics[centre][metricType].findIndex(x => x.id === itemId);
    if (idx !== -1) {
      centreMetrics[centre][metricType][idx] = { id: itemId, title, content };
    }
  } else {
    const newId = 'm-' + Date.now();
    centreMetrics[centre][metricType].push({ id: newId, title, content });
  }

  saveToStorage();
  closeModal('centreMetricModal');
  renderAllViews();
});
