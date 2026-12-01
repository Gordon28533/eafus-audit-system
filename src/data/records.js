// Works out each finding's status, ageing and RAG colour, and the next finding ID.

// CALCULATIONS
function dateDiff(d1, d2) {
  return Math.max(0, Math.floor((new Date(d1) - new Date(d2)) / (1000 * 60 * 60 * 24)));
}

function computeRecord(r) {
  let status = 'In Progress';
  if (r.progress >= 100) status = 'Closed';
  else if (r.due && r.due < TODAY_STR) status = 'Overdue';

  const todayStr = TODAY_STR;
  const daysOpen = dateDiff(todayStr, r.identified || r.entered);
  const daysOverdue = status === 'Overdue' ? dateDiff(todayStr, r.due) : 0;

  let ragCategory = 'green';
  if (status === 'Overdue' || (r.risk === 'High' && status !== 'Closed')) ragCategory = 'red';
  else if (status === 'In Progress') ragCategory = 'amber';

  return { ...r, status, daysOpen, daysOverdue, ragCategory };
}

function getNextId() {
  let maxNum = 0;
  findings.forEach(f => {
    const parts = f.id.split('-');
    if (parts.length === 2) {
      const val = parseInt(parts[1], 10);
      if (!isNaN(val) && val > maxNum) maxNum = val;
    }
  });
  return 'AF-' + String(maxNum + 1).padStart(3, '0');
}
