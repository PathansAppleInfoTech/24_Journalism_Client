import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { timeAgo } from '../../utils/format';

const ADVANCE_MS = 6000;

export default function BreakingNews({ items = [] }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const count = items.length;
  const current = count ? index % count : 0;
  const stopped = hovered || userPaused;

  useEffect(() => {
    if (count < 2 || stopped) return;
    const id = window.setTimeout(
      () => setIndex((value) => (value + 1) % count),
      ADVANCE_MS,
    );
    return () => window.clearTimeout(id);
  }, [index, count, stopped]);

  if (!count) return null;

  const article = items[current];
  const go = (step) => setIndex((current + step + count) % count);

  const control =
    'grid size-8 place-items-center rounded-full text-steel transition-colors hover:bg-fog hover:text-ink';

  return (
    <section
      aria-label="Breaking news"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex items-center gap-3 border-y border-line py-2.5 sm:gap-4"
    >
      <style>{`
        @keyframes breakingIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: none; }
        }
        .breaking-in { animation: breakingIn .45s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .breaking-in { animation: none; } }
      `}</style>

      <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#d32832] px-3 py-1 text-xs font-bold !text-white">
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
        Breaking
      </span>

      <div aria-live={stopped ? 'polite' : 'off'} className="min-w-0 flex-1">
        <Link
          key={article.id || article.slug || current}
          to={'/news/' + article.slug}
          className="breaking-in block truncate font-serif text-[15px] font-semibold text-ink transition-colors hover:text-signal sm:text-base"
        >
          {article.title}
          {article.published_at && (
            <span className="ml-3 hidden font-sans text-xs font-normal text-steel sm:inline">
              {timeAgo(article.published_at)}
            </span>
          )}
        </Link>
      </div>

      {count > 1 && (
        <div className="flex shrink-0 items-center gap-0.5">
          <span className="mr-1 hidden text-xs tabular-nums text-steel sm:inline">
            {current + 1}/{count}
          </span>

          <button type="button" onClick={() => go(-1)} aria-label="Previous breaking story" className={control}>
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => setUserPaused((value) => !value)}
            aria-label={userPaused ? 'Resume auto-play' : 'Pause auto-play'}
            className={control}
          >
            {userPaused ? <Play size={15} /> : <Pause size={15} />}
          </button>

          <button type="button" onClick={() => go(1)} aria-label="Next breaking story" className={control}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}