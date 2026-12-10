import { useCallback, useEffect, useState } from 'react';
import { KeyRound, LogOut, Mail, RefreshCw, ShieldCheck, Star, Trash2 } from 'lucide-react';
import {
  adminConfigured,
  deleteReview,
  fetchAllReviews,
  savedSession,
  signIn,
  signOut,
} from '../lib/adminApi.js';
import '../components/AdminPanel.css';

const STATUS_LABEL = {
  approved: 'Live',
  pending: 'Pending',
  rejected: 'Hidden',
};

function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function LoginScreen({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Email and password are both needed.');
      return;
    }
    setBusy(true);
    setError('');
    const result = await signIn(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPassword('');
    onDone();
  }

  return (
    <div className="admin-login">
      <form className="admin-card admin-login-card" onSubmit={handleSubmit}>
        <div className="admin-crest" aria-hidden="true">
          <ShieldCheck size={30} strokeWidth={1.8} />
        </div>
        <h1 className="admin-title">Admin Login</h1>
        <p className="admin-sub">Rabat Banquet Hall — reviews panel</p>

        <label className="admin-label" htmlFor="admin-email">
          Email
        </label>
        <div className="admin-field">
          <Mail size={16} aria-hidden="true" />
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <label className="admin-label" htmlFor="admin-password">
          Password
        </label>
        <div className="admin-field">
          <KeyRound size={16} aria-hidden="true" />
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error ? <p className="admin-alert admin-alert-error">{error}</p> : null}
        {!adminConfigured() ? (
          <p className="admin-alert admin-alert-error">
            Supabase keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
          </p>
        ) : null}

        <button type="submit" className="admin-btn admin-btn-primary" disabled={busy || !adminConfigured()}>
          {busy ? 'Checking…' : 'Log in'}
        </button>
      </form>
    </div>
  );
}

function ReviewsPanel({ session, onSignedOut }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await fetchAllReviews();
    setLoading(false);
    if (result.unauthorized) {
      onSignedOut();
      return;
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRows(result.rows);
  }, [onSignedOut]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(row) {
    const label = row.name || 'this review';
    if (!window.confirm('Delete the review from "' + label + '"? This cannot be undone.')) return;
    setDeletingId(row.id);
    setError('');
    const result = await deleteReview(row.id);
    setDeletingId('');
    if (result.unauthorized) {
      onSignedOut();
      return;
    }
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRows((prev) => prev.filter((item) => item.id !== row.id));
  }

  async function handleSignOut() {
    await signOut();
    onSignedOut();
  }

  return (
    <div className="admin-panel">
      <header className="admin-topbar">
        <div>
          <h1 className="admin-title">Reviews</h1>
          <p className="admin-sub">
            Signed in as {session.email} · {rows.length} review{rows.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="admin-topbar-actions">
          <button type="button" className="admin-btn admin-btn-ghost" onClick={load} disabled={loading}>
            <RefreshCw size={15} /> {loading ? 'Loading…' : 'Refresh'}
          </button>
          <button type="button" className="admin-btn admin-btn-ghost" onClick={handleSignOut}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </header>

      {error ? <p className="admin-alert admin-alert-error">{error}</p> : null}

      {loading ? (
        <p className="admin-empty">Loading reviews…</p>
      ) : rows.length === 0 ? (
        <p className="admin-empty">No reviews yet. New reviews show up here as soon as a guest sends one.</p>
      ) : (
        <ul className="admin-list">
          {rows.map((row) => (
            <li key={row.id} className="admin-review">
              <div className="admin-review-head">
                <div>
                  <span className="admin-review-name">{row.name}</span>
                  <span className={'admin-badge admin-badge-' + (row.status || 'pending')}>
                    {STATUS_LABEL[row.status] || row.status}
                  </span>
                </div>
                <div className="admin-stars" aria-label={(row.rating || 0) + ' out of 5'}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={13}
                      className={n <= (Number(row.rating) || 0) ? 'is-on' : ''}
                      fill={n <= (Number(row.rating) || 0) ? 'currentColor' : 'none'}
                    />
                  ))}
                </div>
              </div>

              <p className="admin-review-meta">
                {row.event || 'GUEST REVIEW'} · {row.date || 'Recent'} · {formatDate(row.created_at)}
              </p>
              <p className="admin-review-message">{row.message}</p>

              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={() => handleDelete(row)}
                disabled={deletingId === row.id}
              >
                <Trash2 size={15} /> {deletingId === row.id ? 'Deleting…' : 'Delete'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState(() => savedSession());

  useEffect(() => {
    document.title = 'Reviews Admin — Rabat Banquet Hall';
  }, []);

  if (!session) {
    return (
      <div className="admin-page">
        <LoginScreen onDone={() => setSession(savedSession())} />
      </div>
    );
  }

  return (
    <div className="admin-page">
      <ReviewsPanel session={session} onSignedOut={() => setSession(null)} />
    </div>
  );
}
