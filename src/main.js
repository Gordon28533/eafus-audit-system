// Starts the app once the page has loaded.

// INITIAL STARTUP SEQUENCE
window.addEventListener('DOMContentLoaded', () => {
  loadStoredFindings();
  applyBackupNotice();
  const asOf = document.getElementById('asOfDate');
  if (asOf) asOf.textContent = 'As of ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  renderAllViews();
});
