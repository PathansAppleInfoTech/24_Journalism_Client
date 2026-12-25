
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Clock3,
} from 'lucide-react';

import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';

const ADVANCE_MS = 3000;

function getHeadlineFontSize(title) {
  const text = String(title || "").trim().normalize("NFC");

  let length;

  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter("ml", {
      granularity: "grapheme",
    });

    length = Array.from(segmenter.segment(text)).length;
  } else {
    length = Array.from(text.replace(/\p{M}/gu, "")).length;
  }

  if (length > 110) {
    return "clamp(0.9rem, 1.5vw, 1.3rem)";
  }

  if (length > 90) {
    return "clamp(1rem, 1.7vw, 1.45rem)";
  }

  if (length > 70) {
    return "clamp(1.05rem, 1.9vw, 1.6rem)";
  }

  if (length > 50) {
    return "clamp(1.15rem, 2.1vw, 1.8rem)";
  }

  return "clamp(1.25rem, 2.4vw, 2rem)";
}

export default function BreakingNews({ items = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const count = items.length;
  const current = count ? activeIndex % count : 0;
  const article = items[current];

  const stopped = focused || userPaused;

  useEffect(() => {
    setActiveIndex((index) => (count ? index % count : 0));
  }, [count]);

  useEffect(() => {
    if (count < 2 || stopped) return undefined;

    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % count);
    }, ADVANCE_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, count, stopped]);

  if (!count) return null;

  const go = (step) => {
    setActiveIndex((index) => (index + step + count) % count);
  };

  const controlClass =
    'grid size-9 shrink-0 place-items-center rounded-full border border-white/35 bg-black/15 !text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white hover:!text-black active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <section
      aria-label="Breaking news highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
      className="relative isolate w-full overflow-hidden bg-neutral-900"
    >
      <style>{`
        @keyframes breakingZoomOut {
          from {
            transform: scale(1.13);
          }
          to {
            transform: scale(1);
          }
        }

        @keyframes breakingContentIn {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes breakingProgress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }

        @keyframes breakingPulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: .45;
          }
        }

        .breaking-zoom {
          animation: breakingZoomOut 6.5s ease-out both;
        }

        .breaking-content {
          animation: breakingContentIn .55s ease-out both;
        }

        .breaking-pulse {
          animation: breakingPulse 1.4s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .breaking-zoom,
          .breaking-content,
          .breaking-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {/* BACKGROUND IMAGE */}
      <div className="absolute inset-0 overflow-hidden bg-neutral-900">
        <img
          key={article.id || article.slug || current}
          src={article.featured_image || FALLBACK_IMAGE}
          alt=""
          fetchPriority="high"
          className="breaking-zoom absolute inset-0 h-full w-full object-cover"
          style={{
            animationPlayState: stopped ? 'paused' : 'running',
          }}
        />

        {/* SOFT DARK GRADIENT — NO HEAVY BLUE TINT */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/10" />

        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      </div>

      {/* TOP INFORMATION */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6 lg:px-9">

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-sm bg-[#ce2032] px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.12em] !text-white sm:text-[10px]">
            <span className="breaking-pulse size-1.5 rounded-full bg-white" />
            Breaking News
          </span>

          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] !text-white/80 sm:text-[10px]">
            24 Journalism
          </span>
        </div>

        {/* TOP RIGHT CONTROLS */}
        {count > 1 && (
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-[11px] font-medium tabular-nums !text-white/80 sm:block">
              {String(current + 1).padStart(2, '0')}
              <span className="mx-1.5 !text-white/50">/</span>
              {String(count).padStart(2, '0')}
            </span>

            <button
              type="button"
              onClick={() => setUserPaused((value) => !value)}
              aria-label={userPaused ? 'Resume carousel' : 'Pause carousel'}
              aria-pressed={userPaused}
              className="grid size-8 place-items-center rounded-full border border-white/35 bg-black/15 !text-white transition hover:bg-white hover:!text-black"
            >
              {userPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          </div>
        )}
      </div>

      {/* MAIN CONTENT */}
      <div
        aria-live={stopped ? 'polite' : 'off'}
        aria-atomic="true"
        className="relative z-10 flex min-h-[310px] flex-col justify-end px-5 pb-6 pt-14 sm:min-h-[365px] sm:px-7 sm:pb-8 lg:min-h-[420px] lg:px-9 lg:pb-10"
      >
        <div
          key={article.id || article.slug || current}
          className="breaking-content max-w-[780px]"
        >
          {/* CATEGORY */}
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] !text-red-300 sm:text-[11px]">
              {article.category || 'News'}
            </span>

            {article.published_at && (
              <>
                <span className="size-1 rounded-full bg-white/65" />

                <span className="inline-flex items-center gap-1.5 text-[10px] !text-white/80 sm:text-[11px]">
                  <Clock3 size={11} />
                  {timeAgo(article.published_at)}
                </span>
              </>
            )}
          </div>

          {/* HEADLINE */}
          {/* HEADLINE */}
          <Link
            to={"/news/" + article.slug}
            className="group block w-full"
          >
            <h2
              style={{
                fontSize: getHeadlineFontSize(article.title),
              }}
              className="max-w-[900px] font-serif font-bold leading-[1.2] !text-white transition-colors duration-300 group-hover:!text-red-200"
            >
              {article.title}
            </h2>
          </Link>

          {/* DESCRIPTION */}
          {/* {article.excerpt && (
            <p className="mt-3 max-w-[600px] line-clamp-3 text-[12px] leading-[1.7] !text-white/85 sm:text-[13px] md:text-[14px]">
              {article.excerpt}
            </p>
          )} */}

          {/* AUTHOR */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] !text-white/75 sm:text-[11px]">
            <span className="font-semibold !text-white">
              {article.author || '24 Journalism Desk'}
            </span>

            <span className="size-1 rounded-full bg-white/55" />

            <span>Developing Story</span>
          </div>
        </div>

        {/* BOTTOM CONTROLS */}
        {count > 1 && (
          <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/25 pt-3.5">

            {/* PROGRESS INDICATORS */}
            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:max-w-[320px]">
              {items.map((item, index) => {
                const isActive = current === index;
                const isComplete = index < current;

                return (
                  <button
                    key={item.id || item.slug || index}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Show breaking story ${index + 1}`}
                    aria-pressed={isActive}
                    className="relative h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-white/35"
                  >
                    <span
                      className={`absolute inset-0 origin-left rounded-full ${isComplete || isActive
                        ? 'bg-white'
                        : 'bg-transparent'
                        }`}
                      style={
                        isActive
                          ? {
                            animation: `breakingProgress ${ADVANCE_MS}ms linear both`,
                            animationPlayState: stopped ? 'paused' : 'running',
                          }
                          : undefined
                      }
                    />
                  </button>
                );
              })}
            </div>

            {/* PREVIOUS / NEXT */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous breaking story"
                className={controlClass}
              >
                <ChevronLeft size={17} />
              </button>

              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next breaking story"
                className={controlClass}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
