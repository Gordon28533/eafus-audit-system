// Backup files on the PC: download what you can see, and (Chief Auditor only) import an old v2.5 backup into the database.

// Downloads everything this login can see as a JSON file, in the same layout as a v2.5 backup.
function exportDataToPCFile() {
  const strip = list => list.map(x => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith('_'))));
  const payload = {
    appName: 'Enterprise_Audit_Findings_Unified_System', version: SYSTEM_VERSION, exportDate: new Date().toISOString(),
    findings: strip(findings), mapRecords: strip(mapRecords), mlRecords: strip(mlRecords), centreMetrics
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `EAFUS_Export_${TODAY_STR}.json`;
  a.click();
}

// Sends a v2.5 backup file to the database. Records whose reference already exists are skipped, so running it twice is safe.
function importV2BackupFile(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let db;
    try { db = JSON.parse(reader.result); } catch (e) { alert('This file is not a valid backup: ' + e.message); return; }
    if (!Array.isArray(db.findings)) { alert('This file does not contain a findings list, so it is not an EAFUS backup.'); return; }
    const counts = `${db.findings.length} findings, ${(db.mapRecords || []).length} action plan items, ${(db.mlRecords || []).length} letters`;
    if (!confirm(`Import ${counts} into the shared database?\n\nAnything whose reference already exists is skipped. Imported findings are published straight away.`)) return;
    saveThenRefresh(async () => {
      const r = await dbCall(sb.rpc('import_v2_backup', { p: db }));
      alert(`Import finished. Added: ${r.findings} findings, ${r.action_plans} action plan items, ${r.letters} letters, ${r.report_sections} report sections.`);
    });
  };
  reader.readAsText(file);
}
