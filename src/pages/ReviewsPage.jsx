import { Star, PenLine, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReviewModal } from '../context/ReviewModalContext.jsx';
import { TESTIMONIALS } from '../data/testimonials.js';
import './ReviewsPage.css';

const AVATAR_ICONS = {
  users: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
};

export default function ReviewsPage() {
  const { openReviewModal, userReviews, remoteReviews, ratingSummary } = useReviewModal();

  const allReviews = [...remoteReviews, ...userReviews, ...TESTIMONIALS];

  const average = ratingSummary.count ? ratingSummary.average : 4.9;
  const count = ratingSummary.count > 0 ? ratingSummary.count : TESTIMONIALS.length;

  return (
    <section className="reviews-page">
      <div className="reviews-page-inner container">
        <Link to="/" className="reviews-back-link">
          <ArrowLeft size={16} strokeWidth={2.4} />
          <span>Back to Home</span>
        </Link>

        <header className="reviews-page-header">
          <span className="reviews-page-eyebrow">RABAT BANQUET HALL</span>
          <h1 className="reviews-page-title">Client Reviews &amp; Verified Wedding Stories</h1>
          <p className="reviews-page-sub">
            Authentic experiences and five-star reviews from Lahore's distinguished wedding &amp; corporate hosts at Rabat Hall.
          </p>

          <div className="reviews-page-summary">
            <div className="reviews-page-stars" aria-label={`${average} star rating`}>
              {Array.from({ length: Math.round(average) }).map((_, i) => (
                <Star key={'s' + i} size={20} fill="#F59E0B" color="#F59E0B" />
              ))}
            </div>
            <span className="reviews-page-score">
              <strong>{average.toFixed(1)} / 5.0</strong> &bull; {count} Verified Review{count === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              className="reviews-page-add-btn"
              onClick={openReviewModal}
              aria-label="Write or add your review"
            >
              <PenLine size={15} strokeWidth={2.4} />
              <span>✍️ Add Your Review</span>
            </button>
          </div>
        </header>

        <div className="reviews-grid">
          {allReviews.map((review, index) => (
            <article className="reviews-card" key={(review.id || review.name) + '-' + index}>
              <div className="reviews-card-topbar">
                <div className="reviews-card-stars" aria-label={`${review.rating || 5} out of 5 stars`}>
                  {Array.from({ length: review.rating || 5 }).map((_, sIdx) => (
                    <Star key={sIdx} size={15} fill="#F59E0B" color="#F59E0B" />
                  ))}
                </div>
                <span className="reviews-card-badge">
                  {review.isCustomUserReview ? 'Verified Guest Story' : 'Verified Host'}
                </span>
              </div>

              <blockquote className="reviews-card-quote">
                <span className="reviews-card-quote-icon" aria-hidden="true">&ldquo;</span>
                <p>{review.quote}</p>
              </blockquote>

              <hr className="reviews-card-line" />

              <div className="reviews-card-author">
                <div className="reviews-card-avatar">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {AVATAR_ICONS[review.avatar] || AVATAR_ICONS.users}
                  </svg>
                </div>
                <div className="reviews-card-author-info">
                  <span className="reviews-card-name">{review.name}</span>
                  <span className="reviews-card-event">{review.event}</span>
                  {review.date && <span className="reviews-card-date">{review.date}</span>}
                </div>
              </div>
            </article>
          ))}
        </div>

        {allReviews.length === 0 && (
          <p className="reviews-empty">No reviews yet. Be the first to share your experience.</p>
        )}
      </div>
    </section>
  );
}