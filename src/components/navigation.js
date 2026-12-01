// Switching tabs and redrawing every page after a change.

// MAIN NAVIGATION
function switchTab(sheetKey, btn) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.sheet-content').forEach(s => s.classList.remove('active'));
  
  if (btn) btn.classList.add('active');
  const target = document.getElementById('sheet-' + sheetKey);
  if (target) target.classList.add('active');

  renderAllViews();
}

function drillDownFromKpi(categoryKey) {
  activeCategoryFilter = categoryKey;
  switchTab('all', document.querySelector('.tab[onclick*="all"]'));
}

function clearCategoryFilter() {
  activeCategoryFilter = null;
  renderMasterTable();
}

// RENDER PIPELINE
function renderAllViews() {
  const processed = findings.map(computeRecord);

  renderSummaryDashboard(processed);
  renderFlashReport(processed);
  populateSelfServiceDropdowns();
  renderSelfServicePortal(processed);
  renderMasterTable(processed);
  renderMapTable();
  renderMlTable();

  buildCentreReportDashboards(processed);
  populateCompilePrintSelector();
  renderCompiledReport();
}
