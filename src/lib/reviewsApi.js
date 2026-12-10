/**
 * Live reviews transport — Google Sheets Apps Script web app.
 *
 *   GET  → { ok, reviews: [...] }   approved reviews, newest first
 *   POST → review is appended to the Sheet as Status = "pending"
 *
 * The POST body is sent as text/plain on purpose: Apps Script web apps cannot
 * answer the CORS preflight (OPTIONS) that a application/json body triggers.
 *
 * Config: VITE_REVIEWS_API_URL = the Apps Script /exec URL
 *   - Vercel: Settings ▸ Environment Variables, then redeploy
 *   - local:  .env.local
 * Without it the site keeps working with the static testimonials + localStorage.
 */
const API_URL = (import.meta.env.VITE_REVIEWS_API_URL || '').trim();

const CACHE_KEY = 'rabat_reviews_cache';
const FALLBACK_IMG = 'images/pavilion/rabat_grand_hall_hero_1790426090821.webp';

export const reviewsApiConfigured = () => API_URL.length > 0;

/** Sheet row → testimonial slide shape used by the carousel. */
export function toSlide(row) {
  const event = row.event || 'GUEST REVIEW';
  return {
    id: row.id,
    name: row.name,
    event: event,
    date: row.date || 'Recent',
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    quote: row.message || row.quote || '',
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
 * Approved reviews from the Sheet. Falls back to the last successful fetch
 * (localStorage cache) when the network or Apps Script is unavailable, so the
 * carousel never goes empty on a flaky connection.
 */
export async function fetchApprovedReviews() {
  if (!reviewsApiConfigured()) return [];

  try {
    const res = await fetch(API_URL + (API_URL.includes('?') ? '&' : '?') + 't=' + Date.now(), {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const rows = Array.isArray(data) ? data : data && Array.isArray(data.reviews) ? data.reviews : [];
    const slides = rows.filter((row) => row && row.name && (row.message || row.quote)).map(toSlide);
    if (rows.length) writeCache(slides);
    return slides;
  } catch (err) {
    const cached = readCache();
    if (cached.length) return cached;
    throw err;
  }
}

/** Sends a new review to the Sheet (Status = pending until approved). */
export async function submitReview(review) {
  if (!reviewsApiConfigured()) return { ok: false, offline: true };

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({
        name: review.name,
        event: review.event,
        date: review.date,
        rating: review.rating,
        quote: review.quote,
        website: '', // honeypot — bots fill hidden fields, humans never see it
      }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return { ok: data.ok !== false, error: data.error };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}
