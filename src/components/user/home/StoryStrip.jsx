import { useEffect, useMemo, useState } from 'react';

import StoryViewer from './StoryViewer';
import usePublicStories from '../../../hooks/usePublicStories';
import { FALLBACK_IMAGE } from '../../../data/sample';

// API configuration
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');

const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');

// Resolve backend image paths
const getImageUrl = (imageUrl) => {
  if (!imageUrl) return FALLBACK_IMAGE;

  // Keep external, data and blob URLs unchanged
  if (
    /^(https?:)?\/\//i.test(imageUrl) ||
    /^(data:|blob:)/i.test(imageUrl)
  ) {
    return imageUrl;
  }

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

export default function StoryStrip({ stories: suppliedStories }) {
  const {
    stories: liveStories = [],
    loading,
  } = usePublicStories();

  const stories = suppliedStories ?? liveStories;

  // Resolve cover and slide images using the API URL
  const resolvedStories = useMemo(() => {
    return stories.map((story) => ({
      ...story,

      cover: getImageUrl(story.cover),

      slides: (story.slides || []).map((slide) => ({
        ...slide,
        image: getImageUrl(slide.image),
      })),
    }));
  }, [stories]);

  const [activeIndex, setActiveIndex] = useState(null);
  const [seen, setSeen] = useState(() => new Set());

  useEffect(() => {
    if (
      activeIndex !== null &&
      activeIndex >= resolvedStories.length
    ) {
      setActiveIndex(null);
    }
  }, [resolvedStories.length, activeIndex]);

  if (!resolvedStories.length) {
    if (loading) {
      return (
        <section aria-label="Newsroom updates">
          <div className="mb-4 h-7 w-48 animate-pulse rounded bg-fog" />

          <div className="no-scrollbar flex gap-3 overflow-hidden">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-[175px] w-[132px] shrink-0 animate-pulse rounded-xl bg-fog sm:h-[205px] sm:w-[150px]"
              />
            ))}
          </div>
        </section>
      );
    }

    return null;
  }

  const markSeen = (id) => {
    setSeen((previous) => {
      if (previous.has(id)) return previous;

      return new Set([...previous, id]);
    });
  };

  return (
    <section aria-labelledby="stories-heading">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-signal">
            24 Journalism
          </p>

          <h2
            id="stories-heading"
            className="mt-1 font-serif text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            Newsroom Updates
          </h2>
        </div>

        <p className="pb-1 text-[11px] text-steel sm:text-xs">
          Swipe to explore
        </p>
      </div>

      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:gap-4">
        {resolvedStories.map((story, index) => {
          const isSeen = seen.has(story.id);

          return (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Open ${story.title} stories`}
              className="group relative h-[175px] w-[132px] shrink-0 snap-start overflow-hidden rounded-xl bg-navy text-left shadow-sm outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 sm:h-[205px] sm:w-[150px] lg:h-[220px] lg:w-[160px]"
            >
              <img
                src={story.cover}
                alt=""
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
                className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${
                  isSeen ? 'saturate-[0.75]' : ''
                }`}
              />

              <span className="absolute inset-0 bg-gradient-to-t from-[#061124]/95 via-[#08142a]/20 to-[#08142a]/15" />

              <span
                className={`absolute inset-x-0 top-0 h-[3px] ${
                  isSeen
                    ? 'bg-white/40'
                    : 'bg-gradient-to-r from-signal via-red-400 to-[#f5a524]'
                }`}
              />

              <span className="absolute left-2.5 top-3 rounded-md border border-white/30 bg-black/30 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-white backdrop-blur-sm">
                {story.slides.length} Updates
              </span>

              <span className="absolute right-2.5 top-3 grid size-7 place-items-center rounded-full border border-white/35 bg-black/25 backdrop-blur-sm">
                <span className="size-2 rounded-full bg-white" />
              </span>

              <span className="absolute inset-x-3 bottom-3">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.14em] text-white/70">
                  {story.publisher_label || '24 Journalism'}
                </span>

                <span className="line-clamp-2 block font-serif text-[15px] font-bold leading-tight text-white sm:text-base">
                  {story.title}
                </span>

                {isSeen && (
                  <span className="mt-1.5 block text-[9px] font-medium uppercase tracking-wider text-white/60">
                    Viewed
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {activeIndex !== null && resolvedStories[activeIndex] && (
        <StoryViewer
          stories={resolvedStories}
          startIndex={activeIndex}
          onSeen={markSeen}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}