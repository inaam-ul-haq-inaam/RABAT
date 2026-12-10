/**
 * Live reviews transport — Supabase REST API (PostgREST).
 *
 *   GET  /rest/v1/reviews?status=eq.approved → approved reviews, newest first
 *   POST /rest/v1/reviews                   → new row, auto-approved (live at once)
 *
 * RLS (see supabase/schema.sql) guarantees visitors can only READ approved
 * rows and can only INSERT with status 'approved'. Deleting (the admin panel)
 * needs a logged-in session, so the anon key alone is safe.
 *
 * Config (both required):
 *   VITE_SUPABASE_URL       https://xxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY  eyJ...
 *   - Vercel: Settings ▸ Environment Variables, then redeploy
 *   - local:  .env.local
 * Without them the site keeps working with the static testimonials + localStorage.
 */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const CACHE_KEY = 'rabat_reviews_cache';
const FALLBACK_IMG = 'images/pavilion/rabat_grand_hall_hero_1790426090821.webp';

export const reviewsApiConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function apiHeaders(extra) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    ...(extra || {}),
  };
}

/** Supabase row → testimonial slide shape used by the carousel. */
export function toSlide(row) {
  const event = row.event || 'GUEST REVIEW';
  return {
    id: row.id,
    name: row.name,
    event: event,
    date: row.date || 'Recent',
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    quote: row.message || '',
    avatar: 'users',
    img: FALLBACK_IMG,
    alt: event + ' at Rabat Hall',
    isRemoteReview: true,
  };
}

function readCache() {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function writeCache(slides) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(slides));
  } catch (err) {
    /* quota/private mode — cache is best-effort only */
  }
}

/**
 * Approved reviews from Supabase. Falls back to the last successful fetch
 * (localStorage cache) when the network is unavailable, so the carousel
 * never goes empty on a flaky connection.
 */
export async function fetchApprovedReviews() {
  if (!reviewsApiConfigured()) return [];

  try {
    const endpoint =
      SUPABASE_URL +
      '/rest/v1/reviews?status=eq.approved&order=created_at.desc&select=*';
    const res = await fetch(endpoint, { headers: apiHeaders(), cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected response shape');
    const slides = rows.filter((row) => row && row.name && row.message).map(toSlide);
    if (slides.length) writeCache(slides);
    return slides;
  } catch (err) {
    const cached = readCache();
    if (cached.length) return cached;
    throw err;
  }
}

/** Sends a new review to Supabase. Reviews are auto-approved, so it is live at once. */
export async function submitReview(review) {
  if (!reviewsApiConfigured()) return { ok: false, offline: true };

  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/reviews', {
      method: 'POST',
      headers: apiHeaders({ Prefer: 'return=minimal' }),
      body: JSON.stringify({
        name: review.name,
        event: review.event,
        date: review.date,
        rating: review.rating,
        message: review.quote,
        status: 'approved',
      }),
    });
    if (!res.ok && res.status !== 201) {
      let detail = 'HTTP ' + res.status;
      try {
        const err = await res.json();
        if (err && err.message) detail = err.message;
      } catch (ignore) {
        /* non-JSON error body */
      }
      return { ok: false, error: detail };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}
