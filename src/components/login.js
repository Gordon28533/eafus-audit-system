// Signing in and out, the account menu, and changing your own password.

async function signIn(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const button = document.getElementById('loginButton');
  if (!email || !password) { showLoginError('Enter your email and password.'); return; }
  button.disabled = true; button.textContent = 'Signing in...';
  showLoginError('');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  button.disabled = false; button.textContent = 'Sign in';
  if (error) {
    showLoginError(/invalid/i.test(error.message) ? 'Email or password is not correct.' : friendlyDbError(error));
    return;
  }
  document.getElementById('loginPassword').value = '';
  await enterApp();
}

function showLoginError(text) { document.getElementById('loginError').textContent = text; }

// Loads the person's profile and data, then shows the app. Falls back to the login screen if anything is missing.
async function enterApp() {
  try {
    const profile = await loadMyProfile();
    if (!profile) { showLoginScreen(); return; }
    if (profile.noAccess) {
      await sb.auth.signOut();
      showLoginScreen();
      showLoginError(`${profile.email} has no active EAFUS access. Ask the System Administrator to set your role.`);
      return;
    }
    currentProfile = profile;
    await loadAllData();
    document.getElementById('loginScreen').style.display = 'none';
    applyRoleToScreen(); // also draws the first page
    setSaveStatus('saved');
  } catch (err) {
    showLoginScreen();
    showLoginError(err.message);
  }
}

function showLoginScreen() {
  currentProfile = null;
  findings = []; mapRecords = []; mlRecords = []; centreMetrics = {};
  document.getElementById('loginScreen').style.display = '';
  document.getElementById('loginEmail').focus();
}

async function signOut() {
  document.getElementById('accountMenu').hidden = true;
  await sb.auth.signOut();
  showLoginScreen();
}

function toggleAccountMenu() {
  const menu = document.getElementById('accountMenu');
  menu.hidden = !menu.hidden;
}
document.addEventListener('click', e => {
  if (!e.target.closest('.account')) document.getElementById('accountMenu').hidden = true;
});

function openPasswordModal() {
  document.getElementById('accountMenu').hidden = true;
  document.getElementById('passwordForm').reset();
  document.getElementById('pwError').textContent = '';
  document.getElementById('passwordModal').style.display = 'flex';
}

document.getElementById('passwordForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = document.getElementById('pw_new').value;
  const b = document.getElementById('pw_again').value;
  const err = document.getElementById('pwError');
  if (a.length < 10) { err.textContent = 'Use at least 10 characters.'; return; }
  if (a !== b) { err.textContent = 'The two passwords do not match.'; return; }
  const { error } = await sb.auth.updateUser({ password: a });
  if (error) { err.textContent = friendlyDbError(error); return; }
  closeModal('passwordModal');
  alert('Your password has been changed.');
});

document.getElementById('loginForm').addEventListener('submit', signIn);

// If the login expires or is ended in another tab, go back to the login screen
sb.auth.onAuthStateChange(event => {
  if (event === 'SIGNED_OUT' && currentProfile) showLoginScreen();
});
