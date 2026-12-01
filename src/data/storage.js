// Saving to and loading from the browser, plus backup files on the PC.

// LOCAL STORAGE LOAD
function safeGetStorage() { try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }
function safeSetStorage(value) {
  try { localStorage.setItem(STORAGE_KEY, value); return true; }
  catch (e) { const t = document.getElementById('autoSaveText'); if (t) t.textContent = 'Not saved in browser — use Save Backup to PC'; return false; }
}
// Older versions stored text with '&amp;' already inside it, which showed on screen. Turn it back into '&'.
function decodeAmp(v) { return typeof v === 'string' ? v.replace(/&amp;/g, '&') : v; }
function cleanLoadedText() {
  findings.forEach(f => Object.keys(f).forEach(k => { if (k !== 'condition') f[k] = decodeAmp(f[k]); }));
  mapRecords.forEach(m => Object.keys(m).forEach(k => { m[k] = decodeAmp(m[k]); }));
  mlRecords.forEach(m => Object.keys(m).forEach(k => { m[k] = decodeAmp(m[k]); }));
  Object.values(centreMetrics).forEach(c => Object.values(c).forEach(list => (list || []).forEach(it => { it.title = decodeAmp(it.title); it.content = decodeAmp(it.content); })));
}
function loadStoredFindings() {
  const saved = safeGetStorage();
  if (saved) {
    try {
      const db = JSON.parse(saved);
      findings = db.findings || [...defaultDataset];
      mapRecords = db.mapRecords || [...defaultMapDataset];
      mlRecords = db.mlRecords || [...defaultMlDataset];
      centreMetrics = db.centreMetrics || JSON.parse(JSON.stringify(defaultCentreMetrics));
      cleanLoadedText();
    } catch(e) { loadDefaults(); }
  } else { loadDefaults(); }
}

// DEFAULT INITIAL LOAD
function loadDefaults() {
  findings = JSON.parse(JSON.stringify(defaultDataset));
  mapRecords = JSON.parse(JSON.stringify(defaultMapDataset));
  mlRecords = JSON.parse(JSON.stringify(defaultMlDataset));
  centreMetrics = JSON.parse(JSON.stringify(defaultCentreMetrics));
  saveToStorage();
}

function saveToStorage() {
  const indicator = document.getElementById('autoSaveIndicator');
  const text = document.getElementById('autoSaveText');
  if (indicator && text) {
    indicator.classList.add('saving');
    text.textContent = 'AutoSaving...';
    const ok = safeSetStorage(JSON.stringify({ findings, mapRecords, mlRecords, centreMetrics }));
    setTimeout(() => {
      indicator.classList.remove('saving');
      if (ok) text.textContent = 'AutoSaved (' + new Date().toLocaleTimeString() + ')';
    }, 250);
  } else {
    safeSetStorage(JSON.stringify({ findings, mapRecords, mlRecords, centreMetrics }));
  }
}

// BACKUP & RESTORE UTILITIES
function exportDataToPCFile() {
  const payload = {
    appName: 'Enterprise_Audit_Findings_Unified_System',
    version: SYSTEM_VERSION,
    exportDate: new Date().toISOString(),
    findings: findings,
    mapRecords: mapRecords,
    mlRecords: mlRecords,
    centreMetrics: centreMetrics
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Enterprise_Audit_System_${SYSTEM_VERSION}_Backup_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function importDataFromPCFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const db = JSON.parse(e.target.result);
      if (db.findings && Array.isArray(db.findings)) {
        findings = db.findings;
        mapRecords = db.mapRecords || [];
        mlRecords = db.mlRecords || [];
        centreMetrics = db.centreMetrics || JSON.parse(JSON.stringify(defaultCentreMetrics));
        cleanLoadedText();
        saveToStorage();
        renderAllViews();
        alert('All audit findings and metrics successfully loaded from your backup file!');
      } else {
        alert('Selected file does not contain a valid audit database.');
      }
    } catch(err) {
      alert('Failed to parse backup file: ' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetDefaultData() {
  if (confirm('Reset findings register and action plans back to initial sample records?')) {
    loadDefaults();
    renderAllViews();
  }
}
