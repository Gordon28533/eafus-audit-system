// Tab 4 - Audit Reports: the compiled board report and single-report printing.

// ==================== COMPILED BOARD REPORT ====================
function populateCompilePrintSelector() {
  const sel = document.getElementById('compileReportPrintSelector');
  if (!sel) return;
  const currentVal = sel.value || 'all';

  let html = `
    <optgroup label="Consolidated Board Suites">
      <option value="all">Consolidated Board Report (Head Office &amp; 3 Takeover Centres)</option>
    </optgroup>
    <optgroup label="Single Location Reports (All Metrics 1 to 5)">
      <option value="centre-Kumasi">Kumasi Takeover Centre Full Report</option>
      <option value="centre-Tema">Tema Takeover Centre Full Report</option>
      <option value="centre-Takoradi">Takoradi Takeover Centre Full Report</option>
      <option value="centre-Head Office">Head Office (Accra) Full Report</option>
    </optgroup>
    <optgroup label="Individual Finding / Observation Reports">
  `;

  findings.forEach(f => {
    html += `<option value="finding-${escapeHtml(f.id)}">Report ${escapeHtml(f.id)}: ${escapeHtml(f.title)} (${escapeHtml(f.centre)})</option>`;
  });

  html += `</optgroup>`;
  sel.innerHTML = html;

  if ([...sel.options].some(o => o.value === currentVal)) {
    sel.value = currentVal;
  }
}

function renderCompiledReport() {
  const container = document.getElementById('compiledReportContainer');
  const selVal = document.getElementById('compileReportPrintSelector')?.value || 'all';
  const printLabel = document.getElementById('printBtnLabel');

  if (printLabel) {
    if (selVal === 'all') printLabel.textContent = 'Print Consolidated Board Report';
    else if (selVal.startsWith('centre-')) printLabel.textContent = `Print Single Centre (${selVal.replace('centre-','')})`;
    else if (selVal.startsWith('finding-')) printLabel.textContent = `Print Single Report (${selVal.replace('finding-','')})`;
  }

  if (selVal.startsWith('finding-')) {
    const fId = selVal.replace('finding-', '');
    const f = findings.find(x => x.id === fId);
    if (!f) {
      container.innerHTML = '<p style="color:var(--danger)">Report not found.</p>';
      return;
    }
    const computed = computeRecord(f);
    container.innerHTML = `
      <div class="printable-target-unit">
        <div style="text-align:center; margin-bottom:24px; border-bottom:3px solid var(--navy); padding-bottom:12px;">
          <h1 style="font-size:22px; color:var(--navy); font-weight:800; text-transform:uppercase;">Internal Audit Isolated Report</h1>
          <p style="font-size:12px; font-weight:600; color:var(--muted); margin-top:4px;">CENTRE: ${escapeHtml(f.centre.toUpperCase())} | ENGAGEMENT: ${escapeHtml(f.engagement.toUpperCase())} | REPORT ID: ${f.id} | PRINTED: ${TODAY_STR}</p>
        </div>

        <div class="report-section" style="border:1px solid var(--border); padding:24px; border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
            <div>
              <span style="font-size:11px; font-weight:700; color:var(--muted); text-transform:uppercase;">Finding Title &amp; Status</span>
              <h2 style="font-size:19px; font-weight:800; color:var(--navy); margin:2px 0;">${f.id}: ${escapeHtml(f.title)}</h2>
            </div>
            <div>${badgeHtml('risk', f.risk)}</div>
          </div>

          <div class="report-meta">
            <div><b>Location / Centre</b>${escapeHtml(f.centre)}</div>
            <div><b>Department</b>${escapeHtml(f.dept)}</div>
            <div><b>Date Identified</b>${fmtDate(f.identified)}</div>
            <div><b>Target Due Date</b>${fmtDate(f.due)}</div>
            <div><b>Status</b>${computed.status}</div>
            <div><b>Remediation Progress</b>${f.progress}%</div>
          </div>

          <div class="report-block">
            <h4>1. Introduction</h4>
            <p style="white-space:pre-wrap">${escapeHtml(f.intro || 'Mandated operational evaluation under the oversight of executive audit leadership.')}</p>
          </div>

          <div class="report-block">
            <h4>2. Scope</h4>
            <p style="white-space:pre-wrap">${escapeHtml(f.scope || 'Operational review encompasses functional activities, assets, and registers within the audited department.')}</p>
          </div>

          <div class="report-block">
            <h4>3. Objectives</h4>
            <p style="white-space:pre-wrap">${escapeHtml(f.objectives || '1. Verify procedural and regulatory adherence.\n2. Ensure control adequacy over critical assets.')}</p>
          </div>

          <div class="report-block">
            <h4>4. Methodology</h4>
            <p style="white-space:pre-wrap">${escapeHtml(f.methodology || 'Field walkthrough testing, 100% verification of critical exceptions, and sampling of documentary logs.')}</p>
          </div>

          <h3 style="font-size:15px; color:var(--navy); border-bottom:2px solid var(--border); padding-bottom:6px; margin:20px 0 12px 0;">5. Observations &amp; 5-C Control Gaps</h3>

          <div class="report-block">
            <h4>i. Criteria (Benchmark / Regulatory Mandate)</h4>
            <p>${escapeHtml(f.criteria || 'Not specified')}</p>
          </div>

          <div class="report-block">
            <h4>ii. Condition (Factual State Observed During Walkthrough &amp; Tables)</h4>
            <div>${cleanConditionForDisplay(f.condition) || 'Not specified'}</div>
          </div>

          <div class="report-block">
            <h4>iii. Cause (Root Cause Analysis Breakdown)</h4>
            <p>${escapeHtml(f.cause || 'Not specified')}</p>
          </div>

          <div class="report-block">
            <h4>iv. Consequence (Business Risk &amp; Financial Exposure)</h4>
            <p>${escapeHtml(f.consequence || 'Not specified')}</p>
          </div>

          <div class="report-block">
            <h4>v. Agreed Corrective Actions &amp; Manager Updates</h4>
            <p>${escapeHtml(f.notes || 'Corrective plan scheduled.')}</p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const targetCentres = selVal.startsWith('centre-') 
    ? [selVal.replace('centre-', '')] 
    : CENTRES;

  let sectionsHtml = '';
  targetCentres.forEach((c, idx) => {
    const cFindings = findings.filter(f => f.centre === c);
    const m = centreMetrics[c] || { intros: [], scopes: [], objectives: [], methodologies: [] };

    let introsHtml = (m.intros || []).map(i => `<p style="font-size:13px; margin-bottom:4px;"><b>${escapeHtml(i.title)}:</b> ${escapeHtml(i.content)}</p>`).join('');
    let scopesHtml = (m.scopes || []).map(s => `<p style="font-size:13px; margin-bottom:4px;"><b>${escapeHtml(s.title)}:</b> ${escapeHtml(s.content)}</p>`).join('');
    let objectivesHtml = (m.objectives || []).map(o => `<li style="font-size:13px;"><b>${escapeHtml(o.title)}:</b> ${escapeHtml(o.content)}</li>`).join('');
    let methodologiesHtml = (m.methodologies || []).map(me => `<li style="font-size:13px;"><b>${escapeHtml(me.title)}:</b> ${escapeHtml(me.content)}</li>`).join('');

    let fHtml = '';
    cFindings.forEach(f => {
      fHtml += `
        <div class="report-sub-section" style="break-inside:avoid; margin-bottom:16px;">
          <h4 style="font-size:14px; font-weight:700; color:var(--navy);">${escapeHtml(f.id)}: ${escapeHtml(f.title)} (${escapeHtml(f.dept)})</h4>
          <p style="font-size:12px; margin:4px 0;"><b>Risk:</b> ${f.risk} | <b>Target Due:</b> ${fmtDate(f.due)} | <b>Progress:</b> ${f.progress}%</p>
          <div style="font-size:12.5px; line-height:1.5;">
            <div><b>i. Criteria:</b> ${escapeHtml(f.criteria || 'N/A')}</div>
            <div><b>ii. Condition:</b> <div style="margin-top:2px;">${cleanConditionForDisplay(f.condition) || 'N/A'}</div></div>
            <div><b>iii. Cause:</b> ${escapeHtml(f.cause || 'N/A')}</div>
            <div><b>iv. Consequence:</b> ${escapeHtml(f.consequence || 'N/A')}</div>
            <div><b>v. Corrective Action:</b> ${escapeHtml(f.notes || 'N/A')}</div>
          </div>
        </div>
      `;
    });

    sectionsHtml += `
      <div class="report-section printable-target-unit" style="border:1px solid var(--border); padding:24px; border-radius:8px; margin-bottom:24px;">
        <h3 style="color:var(--blue); font-size:17px; border-bottom:2px solid var(--border); padding-bottom:6px; margin-bottom:12px;">
          ${targetCentres.length > 1 ? `${idx + 1}. ` : ''}${escapeHtml(locationLabel(c))} Audit Suite
        </h3>
        
        <div style="margin-bottom:10px;">
          <h4 style="font-size:13.5px; font-weight:700; color:var(--navy);">1. Introduction &amp; Mandate</h4>
          ${introsHtml || '<p style="font-size:13px; color:var(--muted)">No narrative provided.</p>'}
        </div>

        <div style="margin-bottom:10px;">
          <h4 style="font-size:13.5px; font-weight:700; color:var(--navy);">2. Scope &amp; Operational Boundaries</h4>
          ${scopesHtml || '<p style="font-size:13px; color:var(--muted)">No scope boundaries defined.</p>'}
        </div>

        <div style="margin-bottom:10px;">
          <h4 style="font-size:13.5px; font-weight:700; color:var(--navy);">3. Strategic Audit Objectives</h4>
          <ul style="padding-left:20px;">${objectivesHtml || '<li style="font-size:13px; color:var(--muted)">No objectives specified.</li>'}</ul>
        </div>

        <div style="margin-bottom:14px;">
          <h4 style="font-size:13.5px; font-weight:700; color:var(--navy);">4. Sampling Methodology &amp; Procedures</h4>
          <ul style="padding-left:20px;">${methodologiesHtml || '<li style="font-size:13px; color:var(--muted)">No methodology specified.</li>'}</ul>
        </div>

        <h4 style="font-size:13.5px; font-weight:700; border-top:1px solid var(--border); padding-top:10px; margin-bottom:10px;">
          5. Observations &amp; 5-C Findings (${cFindings.length} Items)
        </h4>
        ${fHtml || '<p style="font-size:12px; color:var(--muted)">No findings logged.</p>'}
      </div>
    `;
  });

  const bannerTitle = targetCentres.length === 1 
    ? `${targetCentres[0].toUpperCase()} INTERNAL AUDIT REPORT`
    : 'CONSOLIDATED INTERNAL AUDIT BOARD REPORT';

  container.innerHTML = `
    <div style="text-align:center; margin-bottom:24px; border-bottom:3px solid var(--navy); padding-bottom:12px;">
      <h1 style="font-size:22px; color:var(--navy); font-weight:800; text-transform:uppercase;">${bannerTitle}</h1>
      <p style="font-size:12px; font-weight:600; color:var(--muted); margin-top:4px;">${targetCentres.length === 1 ? escapeHtml(locationLabel(targetCentres[0]).toUpperCase()) : 'HEAD OFFICE (ACCRA) &amp; KUMASI, TEMA, TAKORADI TAKEOVER CENTRES'}</p>
      <p style="font-size:11.5px; color:var(--muted); margin-top:2px;">Prepared by the Audit Department, Head Office (Accra)</p>
    </div>
    ${sectionsHtml}
  `;
}

function printSelectedReport() {
  window.print();
}
