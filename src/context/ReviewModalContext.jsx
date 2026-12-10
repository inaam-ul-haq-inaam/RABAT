import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ReviewModal from '../components/ReviewModal.jsx';
import { fetchApprovedReviews, submitReview, reviewsApiConfigured } from '../lib/reviewsApi.js';

const ReviewModalContext = createContext(null);

/** Shown until the Sheet's approved reviews arrive. */
const FALLBACK_RATING = { average: 4.9, count: 0 };

export function useReviewModal() {
  const context = useContext(ReviewModalContext);
  if (!context) {
    throw new Error('useReviewModal must be used within a ReviewModalProvider');
  }
  return context;
}

export function ReviewModalProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  /* reviews the author wrote on THIS device — instant feedback, not public */
  const [userReviews, setUserReviews] = useState([]);
  /* approved reviews from the Google Sheet — visible to every visitor */
  const [remoteReviews, setRemoteReviews] = useState([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('rabat_user_reviews');
      if (saved) {
        setUserReviews(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Could not load saved reviews from localStorage', e);
    }
  }, []);

  /* ---------- load the public feed (approved rows) ---------- */
  useEffect(() => {
    if (!reviewsApiConfigured()) return undefined;
    let alive = true;
    fetchApprovedReviews()
      .then((slides) => {
        if (alive) setRemoteReviews(slides);
      })
      .catch((err) => {
        console.warn('[reviews] could not load live reviews, keeping static testimonials', err);
      });
    return () => {
      alive = false;
    };
  }, []);

  const openReviewModal = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeReviewModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const addUserReview = useCallback((review) => {
    /* 1) local — the author sees their review straight away on this device */
    setUserReviews((prev) => {
      const updated = [review, ...prev];
      try {
        localStorage.setItem('rabat_user_reviews', JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not save review to localStorage', e);
      }
      return updated;
    });

    /* 2) server — lands in the Sheet as "pending", public once approved */
    if (reviewsApiConfigured()) {
      submitReview(review)
        .then((result) => {
          if (!result.ok) console.warn('[reviews] submit failed:', result.error);
        })
        .catch((err) => console.warn('[reviews] submit failed:', err));
    }
  }, []);

  /* live average once approved reviews exist, otherwise the classic 4.9 */
  const ratingSummary = useMemo(() => {
    if (!remoteReviews.length) return FALLBACK_RATING;
    const sum = remoteReviews.reduce((acc, item) => acc + (Number(item.rating) || 5), 0);
    return {
      average: Math.round((sum / remoteReviews.length) * 10) / 10,
      count: remoteReviews.length,
    };
  }, [remoteReviews]);

  return (
    <ReviewModalContext.Provider
      value={{
        isOpen,
        openReviewModal,
        closeReviewModal,
        userReviews,
        remoteReviews,
        ratingSummary,
        addUserReview,
      }}
    >
      {children}
      <ReviewModal isOpen={isOpen} onClose={closeReviewModal} onSubmitReview={addUserReview} />
    </ReviewModalContext.Provider>
  );
}
