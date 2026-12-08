import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Section from './Section.jsx';
import PhotoCoverflow from './PhotoCoverflow.jsx';
import { useLightbox } from '../context/LightboxContext.jsx';
import { ArrowRightIcon, StarIcon, ZoomIcon } from './Icons.jsx';
import { GALLERY_FILTERS, GALLERY_ITEMS } from '../data/gallery.js';

const toLightboxPayload = (item) => ({
  src: item.img,
  alt: item.alt,
  title: item.title,
  tag: item.tag,
});

/**
 * Lightbox payload across the entire archive — mirrors original lbRender()
 * (".gcard-tag · .gcard-title") and image.
 */
const LIGHTBOX_ITEMS = GALLERY_ITEMS.map(toLightboxPayload);

/**
 * Keep the coverflow airy and 60fps by sampling up to 18 featured slides
 * evenly across all categories while preserving each photo's Lightbox index.
 */
const SHOWCASE_MAX_SLIDES = 18;
const SHOWCASE_ITEMS = (() => {
  const byCat = {};
  GALLERY_ITEMS.forEach((item, galleryIndex) => {
    if (!byCat[item.cat]) byCat[item.cat] = [];
    byCat[item.cat].push({ ...item, galleryIndex });
  });

  const picked = [];
  const queues = Object.values(byCat);
  let round = 0;
  while (picked.length < SHOWCASE_MAX_SLIDES) {
    let addedInRound = false;
    for (const q of queues) {
      if (picked.length >= SHOWCASE_MAX_SLIDES) break;
      // Pick from newer real event uploads first when available in queue tail, mixed with opener
      if (q.length > 0 && round < q.length) {
        const pickIdx = round === 0 && q.length > 3 ? 3 : round === 1 && q.length > 6 ? q.length - 1 : round;
        const candidate = q[Math.min(pickIdx, q.length - 1)];
        if (!picked.some((p) => p.galleryIndex === candidate.galleryIndex)) {
          picked.push(candidate);
        }
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }
  return picked;
})();

export default function Gallery() {
  const [filter, setFilter] = useState('all');
  const location = useLocation();
  const { openLightbox } = useLightbox();

  /* 9. GALLERY FILTERS — chips, plus the nav mega-menu's data-filter-trigger */
  useEffect(() => {
    if (location.state && location.state.filter) setFilter(location.state.filter);
  }, [location.key, location.state]);

  const getFilterCount = (cat) => {
    if (cat === 'all') return GALLERY_ITEMS.length;
    return GALLERY_ITEMS.filter((item) => item.cat === cat).length;
  };

  const activeLightbox = useMemo(() => {
    if (filter === 'all') return { items: LIGHTBOX_ITEMS, indices: null };
    const filteredEntries = [];
    const indexMap = new Map();
    GALLERY_ITEMS.forEach((item, origIdx) => {
      if (item.cat === filter) {
        indexMap.set(origIdx, filteredEntries.length);
        filteredEntries.push(toLightboxPayload(item));
      }
    });
    return { items: filteredEntries, indices: indexMap };
  }, [filter]);

  const handleOpenCard = (origIndex) => {
    if (activeLightbox.indices) {
      const localIdx = activeLightbox.indices.get(origIndex) ?? 0;
      openLightbox(activeLightbox.items, localIdx);
    } else {
      openLightbox(LIGHTBOX_ITEMS, origIndex);
    }
  };

  return (
    <Section className="gallery-page reveal reveal-delay-1" id="gallery" aria-labelledby="gallery-title">
      <div className="container">
        <header className="gallery-header">
          <span className="gallery-badge">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            INTERACTIVE COVERFLOW SHOWCASE &bull; REAL EVENT ARCHIVES
          </span>
          <h2 className="gallery-title" id="gallery-title">
            Rabat Event Gallery
          </h2>
          <p className="gallery-body">
            Slide through the interactive coverflow to explore live photographs from Lahore's most distinguished
            Barats, Walimas, Mehndis, and Royal banquets hosted in Hall 16.
          </p>
        </header>

        {/* ========== TOP HORIZONTALLY SCROLLABLE FILTER CHIPS (MOBILE & QUICK FILTERS) ========== */}
        <div className="gallery-top-filter-bar" role="region" aria-label="Event category filters">
          <div className="gallery-filters-scroll" role="tablist" aria-label="Event category filter pills">
            {GALLERY_FILTERS.map((chip) => (
              <button
                key={chip.value}
                className={'gallery-chip' + (filter === chip.value ? ' active' : '')}
                type="button"
                role="tab"
                aria-selected={filter === chip.value}
                data-filter={chip.value}
                onClick={() => setFilter(chip.value)}
              >
                <span>{chip.label}</span>
                <span className="gallery-chip-count">{getFilterCount(chip.value)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ========== INTERACTIVE COVERFLOW ========== */}
        <PhotoCoverflow
          items={SHOWCASE_ITEMS}
          onOpen={(slideIndex) => {
            const target = SHOWCASE_ITEMS[slideIndex];
            openLightbox(LIGHTBOX_ITEMS, target ? target.galleryIndex : slideIndex);
          }}
        />

        {/* ========== ARCHIVAL PHOTO CARDS ========== */}
        <div className="archive-head">
          <div className="archive-head-text">
            <span className="archive-eyebrow">
              <StarIcon size={13} strokeWidth={2} />
              ARCHIVAL EVENT PHOTOGRAPHS
            </span>
            <h3 className="archive-title">Hall 16 Real Celebrations</h3>
          </div>
          <div className="gallery-filters" role="tablist" aria-label="Gallery filters">
            {GALLERY_FILTERS.map((chip) => (
              <button
                className={'gallery-chip' + (filter === chip.value ? ' active' : '')}
                type="button"
                data-filter={chip.value}
                key={chip.value}
                onClick={() => setFilter(chip.value)}
              >
                <span>{chip.label}</span>
                <span className="gallery-chip-count">{getFilterCount(chip.value)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="gcard-grid" id="galleryGrid">
          {GALLERY_ITEMS.map((card, index) => (
            <article
              className={'gcard' + (filter !== 'all' && card.cat !== filter ? ' page-hidden' : '')}
              data-cat={card.cat}
              role="button"
              tabIndex={0}
              aria-label={card.ariaLabel}
              key={card.title + '-' + index}
              onClick={() => handleOpenCard(index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleOpenCard(index);
                }
              }}
            >
              <div className="gcard-img">
                <span className="gcard-cat-badge">{card.badge}</span>
                <span className="gcard-zoom-badge" aria-hidden="true">
                  <ZoomIcon size={13} strokeWidth={2.2} />
                </span>
                <img src={card.img} alt={card.alt} loading="lazy" width={card.width} height={card.height} />
              </div>
              <div className="gcard-body">
                <span className="gcard-eyebrow">{card.eyebrow}</span>
                <h4 className="gcard-title">{card.title}</h4>
                <p className="gcard-desc">{card.desc}</p>
                <div className="gcard-foot">
                  <span className="gcard-tag">{card.tag}</span>
                  <span className="gcard-arrow" aria-hidden="true">
                    <ArrowRightIcon size={15} strokeWidth={2} />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

      </div>
    </Section>
  );
}
