// Tab 4 - Audit Reports: draws the dashboard for each centre.

function buildCentreReportDashboards(processed) {
  const container = document.getElementById('centreDashboardsContainer');
  container.innerHTML = '';

  CENTRES.forEach(c => {
    const safeKey = c === 'Head Office' ? 'HeadOffice' : c;
    const cFindings = processed.filter(f => f.centre === c);
    const m = centreMetrics[c] || { intros: [], scopes: [], objectives: [], methodologies: [] };

    const badgeEl = document.getElementById(`badge-count-${safeKey}`);
    if (badgeEl) badgeEl.textContent = plural(cFindings.length, 'finding');

    const activeM = activeMetricByCentre[c] || '5-obs';
    const activeC5 = active5CByCentre[c] || 'all';
    const isBoxActive = activeCentreReportTab === c ? 'active' : '';

    const dashboardDiv = document.createElement('div');
    dashboardDiv.className = `centre-dashboard-box ${isBoxActive}`;
    dashboardDiv.id = `dashboard-box-${safeKey}`;

    dashboardDiv.innerHTML = `
      <div class="centre-banner">
        <div>
          <h2>${c} Internal Audit Dashboard</h2>
          <p>Comprehensive evaluation metric suite: Introduction, Scope, Objectives, Methodology &amp; 5-C Observations.</p>
        </div>
        <div class="centre-banner-actions">
          <button class="btn edit-only" onclick="openAddModal('${c}')"><svg class="ic"><use href="#i-plus"/></svg>Add New Report</button>
          <button class="btn gray" onclick="exportCSV('${c}')"><svg class="ic"><use href="#i-download"/></svg>Export ${c} CSV</button>
        </div>
      </div>

      <div class="metric-tabs">
        <button class="metric-btn mbtn-${safeKey} ${activeM === '1-intro' ? 'active' : ''}" id="mbtn-${safeKey}-1-intro" onclick="activateCentreMetric('${c}', '1-intro')">
          1. Introduction
        </button>
        <button class="metric-btn mbtn-${safeKey} ${activeM === '2-scope' ? 'active' : ''}" id="mbtn-${safeKey}-2-scope" onclick="activateCentreMetric('${c}', '2-scope')">
          2. Scope
        </button>
        <button class="metric-btn mbtn-${safeKey} ${activeM === '3-obj' ? 'active' : ''}" id="mbtn-${safeKey}-3-obj" onclick="activateCentreMetric('${c}', '3-obj')">
          3. Objectives
        </button>
        <button class="metric-btn mbtn-${safeKey} ${activeM === '4-meth' ? 'active' : ''}" id="mbtn-${safeKey}-4-meth" onclick="activateCentreMetric('${c}', '4-meth')">
          4. Methodology
        </button>
        <button class="metric-btn mbtn-${safeKey} ${activeM === '5-obs' ? 'active' : ''}" id="mbtn-${safeKey}-5-obs" onclick="activateCentreMetric('${c}', '5-obs')">
          5. Observations (${cFindings.length})
        </button>
      </div>

      <div class="metric-content-view mview-${safeKey} ${activeM === '1-intro' ? 'active' : ''}" id="mview-${safeKey}-1-intro">
        <div class="panel">
          <div class="panel-head-actions">
            <div>
              <h3>1. Introduction &amp; Audit Mandate — ${c}</h3>
              <span style="font-size:12px; color:var(--muted)">Background charter, organizational restructuring mandate, and leadership authority.</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn gray edit-only" onclick="openAddCentreMetricItemModal('${c}', 'intros')"><svg class="ic"><use href="#i-plus"/></svg>Add New Introduction</button>
            </div>
          </div>
          <div id="container-intros-${safeKey}">${renderMetricItemsList(c, 'intros')}</div>
        </div>
      </div>

      <div class="metric-content-view mview-${safeKey} ${activeM === '2-scope' ? 'active' : ''}" id="mview-${safeKey}-2-scope">
        <div class="panel">
          <div class="panel-head-actions">
            <div>
              <h3>2. Audit Scope &amp; Operational Boundaries — ${c}</h3>
              <span style="font-size:12px; color:var(--muted)">Audited warehouses, regional yards, logistics routes, and period cut-offs.</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn gray edit-only" onclick="openAddCentreMetricItemModal('${c}', 'scopes')"><svg class="ic"><use href="#i-plus"/></svg>Add New Scope</button>
            </div>
          </div>
          <div id="container-scopes-${safeKey}">${renderMetricItemsList(c, 'scopes')}</div>
        </div>
      </div>

      <div class="metric-content-view mview-${safeKey} ${activeM === '3-obj' ? 'active' : ''}" id="mview-${safeKey}-3-obj">
        <div class="panel">
          <div class="panel-head-actions">
            <div>
              <h3>3. Strategic Audit Objectives — ${c}</h3>
              <span style="font-size:12px; color:var(--muted)">Mandated regulatory verification targets and control evaluation goals.</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn gray edit-only" onclick="openAddCentreMetricItemModal('${c}', 'objectives')"><svg class="ic"><use href="#i-plus"/></svg>Add New Objective</button>
            </div>
          </div>
          <div id="container-objectives-${safeKey}">${renderMetricItemsList(c, 'objectives')}</div>
        </div>
      </div>

      <div class="metric-content-view mview-${safeKey} ${activeM === '4-meth' ? 'active' : ''}" id="mview-${safeKey}-4-meth">
        <div class="panel">
          <div class="panel-head-actions">
            <div>
              <h3>4. Sampling Methodology &amp; Testing Procedures — ${c}</h3>
              <span style="font-size:12px; color:var(--muted)">Sample sizes, verification testing rates, and field walkthrough procedures.</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn gray edit-only" onclick="openAddCentreMetricItemModal('${c}', 'methodologies')"><svg class="ic"><use href="#i-plus"/></svg>Add New Methodology</button>
            </div>
          </div>
          <div id="container-methodologies-${safeKey}">${renderMetricItemsList(c, 'methodologies')}</div>
        </div>
      </div>

      <div class="metric-content-view mview-${safeKey} ${activeM === '5-obs' ? 'active' : ''}" id="mview-${safeKey}-5-obs">
        <div class="panel">
          <div class="panel-head-actions">
            <div>
              <h3>5. Observations &amp; 5-C Control Gaps — ${c}</h3>
              <span style="font-size:12px; color:var(--muted)">Activate separate 5-C metrics or view all consolidated.</span>
            </div>
          </div>

          <div class="c5-subtabs">
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'all' ? 'active' : ''}" id="c5btn-${safeKey}-all" onclick="activate5CSubMetric('${c}', 'all')"><svg class="ic"><use href="#i-file"/></svg>Complete 5-C Cards</button>
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'criteria' ? 'active' : ''}" id="c5btn-${safeKey}-criteria" onclick="activate5CSubMetric('${c}', 'criteria')">i. Criteria</button>
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'condition' ? 'active' : ''}" id="c5btn-${safeKey}-condition" onclick="activate5CSubMetric('${c}', 'condition')">ii. Conditions</button>
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'cause' ? 'active' : ''}" id="c5btn-${safeKey}-cause" onclick="activate5CSubMetric('${c}', 'cause')">iii. Causes</button>
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'consequence' ? 'active' : ''}" id="c5btn-${safeKey}-consequence" onclick="activate5CSubMetric('${c}', 'consequence')">iv. Consequences</button>
            <button class="c5-subtab c5btn-${safeKey} ${activeC5 === 'actions' ? 'active' : ''}" id="c5btn-${safeKey}-actions" onclick="activate5CSubMetric('${c}', 'actions')">v. Corrective Actions</button>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'all' ? 'active' : ''}" id="c5view-${safeKey}-all">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style="width:110px;">ID / Due</th>
                    <th style="width:240px;">Engagement / Dept</th>
                    <th>Finding Title &amp; Detailed 5-C Analysis</th>
                    <th style="width:130px;">Status / Progress</th>
                    <th style="width:100px;">Actions</th>
                  </tr>
                </thead>
                <tbody>${buildAllObservationsRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'criteria' ? 'active' : ''}" id="c5view-${safeKey}-criteria">
            <div class="hint-box">
              <span><svg class="ic"><use href="#i-info"/></svg><b>Example Criteria Benchmark:</b> <i>"Factories, Offices &amp; Shops Act 1970 (Act 328) &amp; Corporate HSE Code Sec 4.2 requiring certified fire suppressors every 15 meters."</i></span>
              <button class="btn blue btn-small edit-only" onclick="openAddMetricSpecificModal('${c}', 'criteria')"><svg class="ic"><use href="#i-plus"/></svg>Add New Criteria</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Engagement</th><th>Finding Title</th><th>i. Criteria / Standard Benchmark</th><th>Actions</th></tr></thead>
                <tbody>${buildCriteriaRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'condition' ? 'active' : ''}" id="c5view-${safeKey}-condition">
            <div class="hint-box">
              <span><svg class="ic"><use href="#i-info"/></svg><b>Example Factual Condition:</b> <i>"Walkthrough inspection revealed zero fire suppression cylinders deployed along active logistics storage aisles."</i></span>
              <button class="btn blue btn-small edit-only" onclick="openAddMetricSpecificModal('${c}', 'condition')"><svg class="ic"><use href="#i-plus"/></svg>Add New Condition</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Department</th><th>Finding Title</th><th>ii. Factual Condition Observed (Tables Supported)</th><th>Actions</th></tr></thead>
                <tbody>${buildConditionRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'cause' ? 'active' : ''}" id="c5view-${safeKey}-cause">
            <div class="hint-box">
              <span><svg class="ic"><use href="#i-info"/></svg><b>Example Root Cause:</b> <i>"Delays in vendor service contract renewal and absence of backup units."</i></span>
              <button class="btn blue btn-small edit-only" onclick="openAddMetricSpecificModal('${c}', 'cause')"><svg class="ic"><use href="#i-plus"/></svg>Add New Causes</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Department</th><th>Finding Title</th><th>iii. Root Cause Breakdown</th><th>Actions</th></tr></thead>
                <tbody>${buildCauseRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'consequence' ? 'active' : ''}" id="c5view-${safeKey}-consequence">
            <div class="hint-box">
              <span><svg class="ic"><use href="#i-info"/></svg><b>Example Risk Consequence:</b> <i>"Extreme fire hazard, potential loss of stock valued at GHS 4.2M, and risk of regulatory seal-off."</i></span>
              <button class="btn blue btn-small edit-only" onclick="openAddMetricSpecificModal('${c}', 'consequence')"><svg class="ic"><use href="#i-plus"/></svg>Add New Consequences</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Risk Rating</th><th>Finding Title</th><th>iv. Quantified Business Impact &amp; Consequence</th><th>Actions</th></tr></thead>
                <tbody>${buildConsequenceRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

          <div class="c5-subcontent c5view-${safeKey} ${activeC5 === 'actions' ? 'active' : ''}" id="c5view-${safeKey}-actions">
            <div class="hint-box">
              <span><svg class="ic"><use href="#i-info"/></svg><b>Example Corrective Action:</b> <i>"Awaiting vendor deployment of replacement units; temporary water buckets placed."</i></span>
              <button class="btn blue btn-small edit-only" onclick="openAddMetricSpecificModal('${c}', 'notes')"><svg class="ic"><use href="#i-plus"/></svg>Add New Corrective Action</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Due Date</th><th>Progress</th><th>v. Agreed Management Action Steps &amp; Notes</th><th>Actions</th></tr></thead>
                <tbody>${buildActionRows(cFindings)}</tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    `;

    container.appendChild(dashboardDiv);
  });
}
