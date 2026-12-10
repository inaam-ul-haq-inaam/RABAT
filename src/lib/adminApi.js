/**
 * Admin panel transport — Supabase Auth (email + password) + reviews REST.
 *
 *   POST /auth/v1/token?grant_type=password         → login, returns access_token
 *   POST /auth/v1/token?grant_type=refresh_token    → new access_token
 *   POST /auth/v1/logout                            → close the session
 *   GET  /rest/v1/reviews?select=*                  → every review (logged-in only)
 *   DELETE /rest/v1/reviews?id=eq.<id>              → delete one review
 *
 * Access is decided by RLS (supabase/schema.sql §5): only a logged-in user
 * (role `authenticated`) can read all rows or delete them. The anon key alone
 * gives a visitor nothing.
 *
 * Config: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (same as the site).
 * The admin account itself is made once in the Supabase dashboard:
 * Authentication ▸ Users ▸ Add user (see supabase/README.md).
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const SESSION_KEY = 'rabat_admin_session';

export const adminConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function baseHeaders(extra) {
  return {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    ...(extra || {}),
  };
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    return session && session.access_token ? session : null;
  } catch (err) {
    return null;
  }
}

function writeSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch (err) {
    /* private mode — the session just does not survive a reload */
  }
}

export function savedSession() {
  return readSession();
}

/** Turns Supabase auth errors into one short, readable line. */
function authMessage(status, body) {
  const text = (body && (body.error_description || body.msg || body.message)) || '';
  if (/invalid login credentials/i.test(text)) return 'Email or password is wrong.';
  if (/email not confirmed/i.test(text)) return 'This email is not confirmed yet. Confirm it in Supabase ▸ Authentication ▸ Users.';
  if (status === 429) return 'Too many tries. Wait a minute and try again.';
  return text || 'Login failed (HTTP ' + status + ').';
}

/** Email + password login. Returns { ok, error }. */
export async function signIn(email, password) {
  if (!adminConfigured()) {
    return { ok: false, error: 'Supabase keys are missing (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).' };
  }
  try {
    const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: baseHeaders(),
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: authMessage(res.status, body) };

    writeSession({
      access_token: body.access_token,
      refresh_token: body.refresh_token,
      /* 60s early so a token never expires mid-request */
      expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000 - 60000,
      email: (body.user && body.user.email) || email.trim(),
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'No connection to Supabase. Check the internet and try again.' };
  }
}

/** A valid access token, refreshed when it is about to expire. */
async function accessToken() {
  const session = readSession();
  if (!session) return null;
  if (session.expires_at && Date.now() < session.expires_at) return session.access_token;
  if (!session.refresh_token) return null;

  try {
    const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: baseHeaders(),
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    if (!res.ok) {
      writeSession(null);
      return null;
    }
    const body = await res.json();
    writeSession({
      access_token: body.access_token,
      refresh_token: body.refresh_token || session.refresh_token,
      expires_at: Date.now() + (Number(body.expires_in) || 3600) * 1000 - 60000,
      email: (body.user && body.user.email) || session.email,
    });
    return body.access_token;
  } catch (err) {
    return null;
  }
}

export async function signOut() {
  const session = readSession();
  writeSession(null);
  if (!session || !adminConfigured()) return;
  try {
    await fetch(SUPABASE_URL + '/auth/v1/logout', {
      method: 'POST',
      headers: baseHeaders({ Authorization: 'Bearer ' + session.access_token }),
    });
  } catch (err) {
    /* server-side logout is best effort; the local session is already gone */
  }
}

/** Every review (any status), newest first. */
export async function fetchAllReviews() {
  const token = await accessToken();
  if (!token) return { ok: false, unauthorized: true, error: 'Session expired. Please log in again.' };

  try {
    const res = await fetch(
      SUPABASE_URL + '/rest/v1/reviews?select=*&order=created_at.desc',
      { headers: baseHeaders({ Authorization: 'Bearer ' + token }), cache: 'no-store' },
    );
    if (res.status === 401 || res.status === 403) {
      return { ok: false, unauthorized: true, error: 'You are not allowed to read reviews.' };
    }
    const rows = await res.json().catch(() => []);
    if (!res.ok) {
      return { ok: false, error: (rows && rows.message) || 'Could not load reviews (HTTP ' + res.status + ').' };
    }
    return { ok: true, rows: Array.isArray(rows) ? rows : [] };
  } catch (err) {
    return { ok: false, error: 'No connection to Supabase. Check the internet and try again.' };
  }
}

export async function deleteReview(id) {
  const token = await accessToken();
  if (!token) return { ok: false, unauthorized: true, error: 'Session expired. Please log in again.' };

  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/reviews?id=eq.' + encodeURIComponent(id), {
      method: 'DELETE',
      headers: baseHeaders({ Authorization: 'Bearer ' + token, Prefer: 'return=minimal' }),
    });
    if (res.status === 401 || res.status === 403) {
      return { ok: false, unauthorized: true, error: 'You are not allowed to delete reviews.' };
    }
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { ok: false, error: (body && body.message) || 'Delete failed (HTTP ' + res.status + ').' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'No connection to Supabase. Check the internet and try again.' };
  }
}
