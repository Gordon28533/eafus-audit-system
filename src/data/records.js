// Works out each finding's status, ageing and RAG colour.
//
// The database keeps the workflow stage (draft, open, in_progress, remediated, closed).
// The dashboards still use three statuses: Closed, Overdue and In Progress.
// Draft and "Awaiting validation" are shown as extra badges (stageBadgeHtml) beside the reference.

function dateDiff(d1, d2) {
  return Math.max(0, Math.floor((new Date(d1) - new Date(d2)) / (1000 * 60 * 60 * 24)));
}

function computeRecord(r) {
  let status = 'In Progress';
  if (r._stage === 'closed') status = 'Closed';
  else if (r.due && r.due < TODAY_STR) status = 'Overdue';

  const daysOpen = dateDiff(TODAY_STR, r.identified || r.entered);
  const daysOverdue = status === 'Overdue' ? dateDiff(TODAY_STR, r.due) : 0;

  let ragCategory = 'green';
  if (status === 'Overdue' || (r.risk === 'High' && status !== 'Closed')) ragCategory = 'red';
  else if (status === 'In Progress') ragCategory = 'amber';

  return { ...r, status, daysOpen, daysOverdue, ragCategory };
}

// Small badge for the workflow stages the three statuses do not show
function stageBadgeHtml(f) {
  if (f._stage === 'draft') return ' <span class="badge draft" title="Not yet published: only audit staff can see it">Draft</span>';
  if (f._stage === 'remediated') return ' <span class="badge review" title="The manager says it is fixed; Internal Audit has not yet validated it">Awaiting validation</span>';
  return '';
}
