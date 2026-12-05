// Connects the app to the shared EAFUS database on Supabase.
//
// The publishable key below is meant to be in the browser: on its own it can do nothing.
// What each login may see or change is decided inside the database by row-level security.
// NEVER put the secret (service-role) key in this file or anywhere in src/.

const SUPABASE_URL = 'https://fbacliiytwuaohaxpoyq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_1eENKWN7JyBl1q2FqMpuzw_9P3bVNqZ';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Runs one database request. Returns its data, or throws an Error with a message a person can understand.
async function dbCall(request) {
  const { data, error } = await request;
  if (error) throw new Error(friendlyDbError(error));
  return data;
}

function friendlyDbError(error) {
  const msg = (error && error.message) || String(error);
  if (/row-level security|permission denied/i.test(msg)) return 'You do not have permission to make this change.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Cannot reach the database. Check the internet connection and try again.';
  if (/JWT|session/i.test(msg)) return 'Your login has expired. Please sign in again.';
  return msg; // the database's own rules already explain themselves (e.g. "Due dates change only through an approved extension request")
}

// Cleans rich text (the Condition tables) so pasted content can never run hidden code.
function cleanHtml(html) {
  return DOMPurify.sanitize(html || '', { FORBID_TAGS: ['style', 'form', 'input', 'button'], FORBID_ATTR: ['onerror', 'onclick', 'onload'] });
}
