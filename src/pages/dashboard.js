// Tab 1 - Dashboard: KPI cards, progress bars and recent findings.

// ==================== TAB 1: SUMMARY DASHBOARD ====================
function renderSummaryDashboard(processed) {
  const total = processed.length;
  const closed = processed.filter(f => f.status === 'Closed').length;
  const overdue = processed.filter(f => f.status === 'Overdue').length;
  const open = processed.filter(f => f.status === 'In Progress').length;
  const high = processed.filter(f => f.risk === 'High').length;

  document.getElementById('K_total').textContent = total;
  document.getElementById('K_open').textContent = open;
  document.getElementById('K_overdue').textContent = overdue;
  document.getElementById('K_high').textContent = high;
  document.getElementById('K_closed').textContent = closed;

  const pct = n => total > 0 ? Math.round((n / total) * 100) : 0;
  
  document.getElementById('progressStatusBars').innerHTML = `
    <div class="progress-bar-wrap">
      <div class="progress-label"><span>Resolved &amp; Closed</span><span>${closed} (${pct(closed)}%)</span></div>
      <div class="progress"><div class="fill green" style="width:${pct(closed)}%"></div></div>
    </div>
    <div class="progress-bar-wrap">
      <div class="progress-label"><span>In Progress (On Track)</span><span>${open} (${pct(open)}%)</span></div>
      <div class="progress"><div class="fill blue" style="width:${pct(open)}%"></div></div>
    </div>
    <div class="progress-bar-wrap">
      <div class="progress-label"><span>Overdue (Immediate Action Required)</span><span>${overdue} (${pct(overdue)}%)</span></div>
      <div class="progress"><div class="fill red" style="width:${pct(overdue)}%"></div></div>
    </div>
  `;

  let centreHtml = '';
  CENTRES.forEach(c => {
    const count = processed.filter(f => f.centre === c).length;
    const overCount = processed.filter(f => f.centre === c && f.status === 'Overdue').length;
    const cPct = total > 0 ? Math.round((count / total) * 100) : 0;
    centreHtml += `
      <div class="progress-bar-wrap">
        <div class="progress-label"><span>${c} ${overCount > 0 ? `<span class="badge over" style="margin-left:6px">${overCount} overdue</span>` : ''}</span><span>${plural(count, 'finding')} · ${cPct}%</span></div>
        <div class="progress"><div class="fill amber" style="width:${cPct}%"></div></div>
      </div>
    `;
  });
  document.getElementById('centreDistributionBars').innerHTML = centreHtml;

  const depts = {};
  processed.forEach(f => depts[f.dept] = (depts[f.dept] || 0) + 1);
  let deptHtml = '';
  Object.keys(depts).forEach(d => {
    const dCount = depts[d];
    const dPct = total > 0 ? Math.round((dCount / total) * 100) : 0;
    deptHtml += `
      <div class="progress-bar-wrap">
        <div class="progress-label"><span>${d}</span><span>${dCount} (${dPct}%)</span></div>
        <div class="progress"><div class="fill purple" style="width:${dPct}%"></div></div>
      </div>
    `;
  });
  document.getElementById('deptBars').innerHTML = deptHtml || '<p style="font-size:12px;color:var(--muted)">No records</p>';

  const recent = [...processed].sort((a,b) => new Date(b.entered) - new Date(a.entered)).slice(0, 5);
  const rBody = document.getElementById('recentTableBody');
  rBody.innerHTML = '';
  recent.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${escapeHtml(r.id)}</b></td>
      <td>${escapeHtml(r.centre)}</td>
      <td>${escapeHtml(r.title)}</td>
      <td>${badgeHtml('risk', r.risk)}</td>
      <td>${badgeHtml('status', r.status)}</td>
      <td><button class="btn-action btn-edit edit-only" onclick="openEditModal('${r.id}')"><svg class="ic"><use href="#i-edit"/></svg>Edit</button></td>
    `;
    rBody.appendChild(tr);
  });
}
