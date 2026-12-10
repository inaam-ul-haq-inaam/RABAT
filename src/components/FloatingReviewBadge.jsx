import { useLocation } from 'react-router-dom';
import { Star, PenLine } from 'lucide-react';
import { useReviewModal } from '../context/ReviewModalContext.jsx';
import './FloatingReviewBadge.css';

export default function FloatingReviewBadge() {
  const location = useLocation();
  const { openReviewModal, ratingSummary } = useReviewModal();

  // Hide review badge on Menu page to keep interface clean
  if (location.pathname === '/menu' || location.pathname.startsWith('/menu')) {
    return null;
  }

  /* live average once the Sheet has approved reviews, else the classic 4.9 */
  const score = (ratingSummary.count ? ratingSummary.average : 4.9).toFixed(1);
  const scoreLabel = ratingSummary.count > 0 ? `${score} (${ratingSummary.count})` : score;

  return (
    <aside className="floating-review-badge-wrap" aria-label="Guest reviews and feedback">
      <button
        type="button"
        className="floating-review-badge"
        onClick={openReviewModal}
        aria-label="Add or read reviews for Rabat Banquet Hall"
        title="Click to write or add your review of Rabat Banquet Hall"
      >
        <div className="frb-rating-chip">
          <Star size={15} fill="#F59E0B" color="#F59E0B" />
          <span className="frb-score">{scoreLabel}</span>
        </div>

        <div className="frb-label-box">
          <PenLine size={13} className="frb-pen-icon" strokeWidth={2.4} />
          <span className="frb-action-text">✍️ Add Review</span>
        </div>

        <div className="frb-pulse-glow" aria-hidden="true" />
      </button>
    </aside>
  );
}
