// Small helpers that turn data into safe, nicely formatted text and badges.

// Show ISO dates as "15 Sep 2026"; non-breaking spaces keep a date on one line.
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fmtDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  if (!m) return escapeHtml(d || '—');
  return Number(m[3]) + '\u00a0' + MONTHS[Number(m[2]) - 1] + '\u00a0' + m[1];
}
// Full name of a location. Head Office (Accra) is not a takeover centre: its own Audit Department
// audits Head Office itself and the three takeover centres (Kumasi, Tema, Takoradi).
function locationLabel(name) {
  return name === 'Head Office' ? 'Head Office (Accra)' : name + ' Takeover Centre';
}

function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

function badgeHtml(type, val) {
  if (type === 'risk') {
    if (val === 'High') return `<span class="badge high">High</span>`;
    if (val === 'Medium') return `<span class="badge med">Medium</span>`;
    return `<span class="badge low">Low</span>`;
  }
  if (type === 'status') {
    if (val === 'Closed') return `<span class="badge closed">Closed</span>`;
    if (val === 'Overdue') return `<span class="badge over">Overdue</span>`;
    return `<span class="badge prog">In Progress</span>`;
  }
  if (type === 'accepted') {
    return val === 'Y' ? `<span class="badge closed">Yes (Y)</span>` : `<span class="badge over">No (N)</span>`;
  }
  if (type === 'mlstatus') {
    if (val === 'Issued') return `<span class="badge closed">Issued</span>`;
    if (val === 'Closed') return `<span class="badge success">Closed</span>`;
    if (val === 'Under Review') return `<span class="badge med">Under Review</span>`;
    return `<span class="badge prog">Draft</span>`;
  }
  return val;
}

// For text placed inside onclick="fn('...')": escape for JavaScript first, then for HTML.
function jsStr(str) {
  return escapeHtml(String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');
}
