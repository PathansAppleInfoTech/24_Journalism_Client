import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';

const DURATION = 5000;

const CSS = `
@keyframes bnWipe {
  from { clip-path: inset(100% 0 0 0) }
  to { clip-path: inset(0) }
}

@keyframes bnRise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes bnTimer {
  from { transform: scaleX(0) }
  to { transform: scaleX(1) }
}

.bn-wipe {
  animation: bnWipe .6s ease-out both;
}

.bn-rise {
  animation: bnRise .45s ease-out both;
}

@media (prefers-reduced-motion: reduce) {
  .bn-wipe,
  .bn-rise {
    animation: none;
  }
}
`;

const keyOf = (a) => a.id || a.slug;

// Rolling news desk: one lead story, with the next ones queued below it.
export default function BreakingNews({ items = [] }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);

  const count = items.length;

  if (!count) return null;

  const current = index % count;
  const article = items[current];

  const queue = Array.from(
    { length: Math.min(3, count - 1) },
    (_, i) => (current + i + 1) % count
  );

  return (
    <div
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') {
          setHovered(true);
        }
      }}
      onPointerLeave={() => setHovered(false)}
    >
      <style>{CSS}</style>

      {/* Breaking News Header */}
      <div className="flex items-center border-t-4 border-[#ce2032]">
        <span className="bg-[#ce2032] px-3 pb-1.5 pt-0.5 text-sm font-bold !text-white">
          {article.badge === 'Breaking'
            ? 'Breaking news'
            : article.badge || 'Latest'}
        </span>
      </div>

      {/* Auto Rotation Timer */}
      {count > 1 && (
        <div className="mb-3 mt-1 h-[3px] bg-line">
          <div
            key={current}
            onAnimationEnd={() => {
              setIndex((prev) => (prev + 1) % count);
            }}
            className="h-full origin-left bg-[#ce2032]"
            style={{
              animation: `bnTimer ${DURATION}ms linear both`,
              animationPlayState: hovered ? 'paused' : 'running',
            }}
          />
        </div>
      )}

      {/* Main Breaking News Story */}
      <Link
        key={keyOf(article)}
        to={'/news/' + article.slug}
        className="group block"
      >
        <div className="aspect-[16/9] overflow-hidden rounded-sm bg-fog">
          <img
            src={article.featured_image || FALLBACK_IMAGE}
            alt=""
            className="bn-wipe h-full w-full object-cover"
          />
        </div>

        <div className="bn-rise">
          <p className="mt-4 flex gap-3 text-sm">
            <span className="font-bold capitalize text-signal">
              {article.category || 'News'}
            </span>

            {article.published_at && (
              <span className="text-steel">
                {timeAgo(article.published_at)}
              </span>
            )}
          </p>

          <h2 className="mt-1 line-clamp-3 min-h-[4.2em] font-serif text-xl font-bold leading-[1.4] text-ink group-hover:underline sm:text-2xl">
            {article.title}
          </h2>
        </div>
      </Link>

      {/* Upcoming Stories Queue */}
      {queue.length > 0 && (
        <ol className="mt-3 overflow-hidden border-t border-line">
          {queue.map((storyIndex, position) => {
            const story = items[storyIndex];

            return (
              <li
                key={position}
                className="border-b border-line last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => setIndex(storyIndex)}
                  className="group block w-full py-2.5 text-left"
                >
                  <span
                    key={keyOf(story)}
                    className="bn-rise flex items-center gap-3"
                  >
                    <img
                      src={story.featured_image || FALLBACK_IMAGE}
                      alt=""
                      className="h-14 w-20 shrink-0 rounded-sm object-cover"
                    />

                    <span className="min-w-0">
                      {story.badge && (
                        <span className="block text-xs font-bold text-[#ce2032]">
                          {story.badge}
                        </span>
                      )}

                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-ink group-hover:underline">
                        {story.title}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}