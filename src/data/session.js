// Who is logged in, and which pages and buttons their role uses.
// This only tidies the screen. The real protection is in the database: a hidden
// button that someone forces back on still gets refused by row-level security.

let currentProfile = null; // { user_id, full_name, role, email }

const ROLE_LABELS = {
  admin: 'System Administrator',
  chief_auditor: 'Chief Internal Auditor',
  auditor: 'Internal Auditor',
  centre_manager: 'Centre Manager',
  focal_person: 'Department Focal Person',
  executive: 'Executive Viewer'
};

// Tabs each role sees, first one opens on login (from the v3.0 design doc, "Tabs each role sees")
const ROLE_TABS = {
  chief_auditor: ['dashboard', 'flash', 'selfservice', 'internalreport', 'all', 'map', 'managementletter'],
  auditor: ['dashboard', 'flash', 'selfservice', 'internalreport', 'all', 'map', 'managementletter'],
  centre_manager: ['selfservice', 'dashboard', 'flash', 'internalreport', 'map', 'managementletter'],
  focal_person: ['selfservice', 'dashboard', 'map'],
  executive: ['dashboard', 'flash', 'internalreport', 'all', 'map', 'managementletter'],
  admin: []
};

function myRole() { return currentProfile ? currentProfile.role : ''; }
function isChief() { return myRole() === 'chief_auditor'; }
function isAuditStaff() { return myRole() === 'chief_auditor' || myRole() === 'auditor'; }
function canPostUpdates() { return ['chief_auditor', 'auditor', 'centre_manager', 'focal_person'].includes(myRole()); }

// Reads the profile of whoever is signed in. Returns null when there is no session or no active profile.
async function loadMyProfile() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const rows = await dbCall(sb.from('profiles').select('user_id, full_name, role, email, is_active').eq('user_id', session.user.id));
  const p = rows && rows[0];
  if (!p || !p.is_active) return { noAccess: true, email: session.user.email };
  return p;
}

// Shows only the tabs and buttons this role uses, then opens the role's first tab.
function applyRoleToScreen() {
  const role = myRole();
  const allowed = ROLE_TABS[role] || [];
  document.body.classList.toggle('can-edit', isAuditStaff());
  document.body.classList.toggle('is-chief', isChief());
  document.body.classList.toggle('can-post', canPostUpdates());

  document.querySelectorAll('.tab[data-tab]').forEach(btn => {
    btn.style.display = allowed.includes(btn.dataset.tab) ? '' : 'none';
    btn.style.order = allowed.indexOf(btn.dataset.tab); // the role's most-used page comes first
  });
  document.getElementById('noPagesNotice').style.display = allowed.length ? 'none' : '';
  if (allowed.length) {
    switchTab(allowed[0], document.querySelector(`.tab[data-tab="${allowed[0]}"]`));
  } else {
    document.querySelectorAll('.sheet-content').forEach(s => s.classList.remove('active'));
  }

  document.getElementById('accountName').textContent = currentProfile.full_name;
  document.getElementById('accountRole').textContent = ROLE_LABELS[role] || role;
}
