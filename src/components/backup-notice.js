// The 'your data is saved in this browser only' notice that can be hidden for 7 days.

// BACKUP NOTICE: can be hidden for 7 days
function dismissBackupNotice() {
  document.getElementById('storageBanner').style.display = 'none';
  try { localStorage.setItem('eafus_notice_hidden_until', String(Date.now() + 7 * 864e5)); } catch (e) {}
}
function applyBackupNotice() {
  let until = 0; try { until = Number(localStorage.getItem('eafus_notice_hidden_until')) || 0; } catch (e) {}
  if (Date.now() < until) document.getElementById('storageBanner').style.display = 'none';
}
