import { useEffect, useMemo, useRef, useState } from 'react';
import { ZoomIcon } from './Icons.jsx';

const INITIAL_TITLE = 'Hall 16 Grand Dome';
const INITIAL_DESC = 'Grand ballroom bathed in warm candlelight and Moroccan chandeliers.';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Interactive coverflow gallery — the replacement for the old 3D photo sphere.
 *
 * Center slide sits face-on at full size; neighbours are pushed back in Z,
 * rotated and dimmed. Supports arrow buttons, position dots, keyboard arrows,
 * pointer/touch dragging (the track follows the finger and springs back) and a
 * gentle autoplay that pauses on hover, focus and drag. Clicking the active
 * slide (or the gold zoom button) opens it in the lightbox via onOpen(index).
 */
export default function PhotoCoverflow({ items, onOpen }) {
  const total = items.length;
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const dragRef = useRef({ dragging: false, startX: 0, dx: 0, moved: false });
  const pausedRef = useRef(false);

  const reduceMotion = useMemo(prefersReducedMotion, []);

  const wrap = (index) => ((index % total) + total) % total;
  const go = (delta) => setActive((prev) => wrap(prev + delta));

  /* ---------- autoplay: slow browse, pauses whenever the user is engaged ---------- */
  useEffect(() => {
    if (reduceMotion || total < 2) return undefined;
    const id = window.setInterval(() => {
      if (!pausedRef.current && !dragRef.current.dragging) setActive((prev) => wrap(prev + 1));
    }, 6500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, reduceMotion]);

  /* ---------- pointer drag: track follows, springs back on release ---------- */
  function onPointerDown(event) {
    if (
      event.target.closest &&
      (event.target.closest('.cf-arrow') ||
        event.target.closest('.cf-dot') ||
        event.target.closest('.showcase-action'))
    ) {
      return;
    }
    const drag = dragRef.current;
    drag.dragging = true;
    drag.startX = event.clientX;
    drag.dx = 0;
    drag.moved = false;
    setDragging(true);
    const stage = stageRef.current;
    if (stage && stage.setPointerCapture) {
      try {
        stage.setPointerCapture(event.pointerId);
      } catch (err) {
        /* pointer capture is best-effort */
      }
    }
  }

  function onPointerMove(event) {
    const drag = dragRef.current;
    if (!drag.dragging) return;
    drag.dx = event.clientX - drag.startX;
    if (Math.abs(drag.dx) > 6) drag.moved = true;
    if (trackRef.current) trackRef.current.style.transform = 'translateX(' + drag.dx + 'px)';
  }

  function endDrag(event) {
    const drag = dragRef.current;
    if (!drag.dragging) return;
    drag.dragging = false;
    setDragging(false);
    if (trackRef.current) trackRef.current.style.transform = '';

    if (drag.moved) {
      // a real drag: advance when the swipe was far enough
      const width = (stageRef.current && stageRef.current.offsetWidth) || 400;
      const threshold = Math.min(90, width * 0.12);
      if (Math.abs(drag.dx) > threshold) go(drag.dx < 0 ? 1 : -1);
    } else if (event && typeof event.clientX === 'number') {
      // a tap: pointer capture retargets the click to the stage, so hit-test
      // manually — tap the active slide to open it, a neighbour to select it
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const slide = hit && hit.closest ? hit.closest('.cf-slide') : null;
      if (slide) {
        const index = Number(slide.getAttribute('data-index'));
        if (!Number.isNaN(index)) {
          if (index === wrap(active)) onOpen(index);
          else setActive(index);
        }
      }
    }
    drag.dx = 0;
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(1);
    }
  }

  function setPaused(paused) {
    pausedRef.current = paused;
  }

  /* ---------- active slide + caption ---------- */
  const activeItem = total > 0 ? items[wrap(active)] : null;
  const eyebrow = (activeItem && (activeItem.badge || (activeItem.cat && activeItem.cat.toUpperCase()))) || 'PHOTO VIEW';
  const title = (activeItem && activeItem.title) || INITIAL_TITLE;
  const desc = (activeItem && activeItem.desc) || INITIAL_DESC;
  const counter = total > 0 ? String(wrap(active) + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0') : '';

  return (
    <div
      className="showcase-panel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="showcase-glow" aria-hidden="true" />
      <span className="showcase-art" aria-hidden="true">
        <svg viewBox="0 0 220 130" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
          <path d="M16 122c28 0 50-11 63-28 11-15 13-33 9-50-17 2-31 11-40 24-10 14-12 33-7 50" />
          <path d="M50 106c15-7 26-20 30-35 3-13 2-26-2-37" />
          <path d="M86 78c13-4 23-14 27-26" />
          <path d="M32 118c9-15 22-26 37-31 13-4 27-4 39 0" />
          <path d="M140 116c16-6 27-18 31-33" />
        </svg>
      </span>

      {/* ---------- left column ---------- */}
      <div className="showcase-copy">
        <div className="showcase-copy-top">
          <span className="explore-pill">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 7 4 11l4 4" />
              <path d="M16 7l4 4-4 4" />
              <path d="M4 11h16" />
            </svg>
            SWIPE TO BROWSE THE ARCHIVE
          </span>
          <p className="explore-sub">Drag, swipe or use the arrows to explore</p>
        </div>

        <div className="showcase-copy-main">
          <h3 className="explore-title">A World of Unforgettable Celebrations</h3>
          <span className="gold-rule" aria-hidden="true" />
          <p className="explore-body">Discover our elegant halls, signature décor and exceptional catering.</p>
        </div>
      </div>

      {/* ---------- centre: interactive coverflow ---------- */}
      <div
        className={'showcase-stage' + (dragging ? ' dragging' : '')}
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Interactive photo coverflow — drag or use the arrow keys to browse"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
      >
        <span className="showcase-halo" aria-hidden="true" />

        <div className={'cf-track' + (dragging ? ' dragging' : '')} ref={trackRef}>
          {items.map((item, index) => {
            const offset = index - wrap(active);
            const distance = Math.abs(offset);
            const hidden = distance > 2;
            return (
              <div
                className={
                  'cf-slide' + (offset === 0 ? ' is-active' : '') + (hidden ? ' is-hidden' : '')
                }
                data-index={index}
                role="button"
                tabIndex={-1}
                aria-hidden={hidden ? 'true' : undefined}
                aria-label={'View ' + (item.title || 'photo ' + (index + 1))}
                key={'slide-' + index}
                style={{
                  transform:
                    'translateX(' +
                    (offset * 72) +
                    '%) translateZ(' +
                    -distance * 150 +
                    'px) rotateY(' +
                    -offset * 34 +
                    'deg) scale(' +
                    (offset === 0 ? 1 : 0.84) +
                    ')',
                  zIndex: 20 - distance,
                  opacity: hidden ? 0 : 1 - distance * 0.24,
                }}
              >
                <img src={item.img} alt={item.alt || ''} loading="lazy" draggable={false} />
              </div>
            );
          })}
        </div>

        {total > 1 && (
          <button
            className="cf-arrow prev"
            type="button"
            aria-label="Previous photograph"
            onClick={() => go(-1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        {total > 1 && (
          <button
            className="cf-arrow next"
            type="button"
            aria-label="Next photograph"
            onClick={() => go(1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        )}

        {total > 1 && (
          <div className="cf-dots" role="tablist" aria-label="Choose photograph">
            {items.map((item, index) => (
              <button
                className={'cf-dot' + (index === wrap(active) ? ' is-active' : '')}
                type="button"
                role="tab"
                aria-selected={index === wrap(active)}
                aria-label={'Photograph ' + (index + 1)}
                key={'dot-' + index}
                onClick={() => setActive(index)}
              />
            ))}
          </div>
        )}

        <button
          className="showcase-action"
          type="button"
          aria-label={'View details of ' + title}
          onClick={() => onOpen(wrap(active))}
        >
          <ZoomIcon size={20} strokeWidth={2.2} />
        </button>
      </div>

      {/* ---------- photo facing the viewer ---------- */}
      <div className="showcase-caption" aria-live="polite">
        <span className="showcase-caption-eyebrow">
          {eyebrow} &bull; {counter}
        </span>
        <span className="showcase-caption-title">{title}</span>
        <span className="showcase-caption-desc">{desc}</span>
      </div>
    </div>
  );
}
