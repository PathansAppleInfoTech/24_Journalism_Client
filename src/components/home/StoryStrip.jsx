
import { useState } from 'react';
import { STORIES } from '../../data/sample';
import StoryViewer from './StoryViewer';

export default function StoryStrip({ stories = STORIES }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [seen, setSeen] = useState(() => new Set());

  if (!stories?.length) return null;

  const markSeen = (id) => {
    setSeen((previous) => {
      if (previous.has(id)) return previous;
      return new Set([...previous, id]);
    });
  };

  return (
    <section aria-labelledby="stories-heading">

      {/* SECTION HEADER */}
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

      {/* RECTANGULAR STORY CARDS */}
      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:gap-4">

        {stories.map((story, index) => {
          const isSeen = seen.has(story.id);

          return (
            <button
              key={story.id || index}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Open ${story.title} stories`}
              className="group relative h-[175px] w-[132px] shrink-0 snap-start overflow-hidden rounded-xl bg-navy text-left shadow-sm outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 sm:h-[205px] sm:w-[150px] lg:h-[220px] lg:w-[160px]"
            >

              {/* IMAGE */}
              <img
                src={story.cover}
                alt=""
                loading="lazy"
                className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${
                  isSeen ? 'saturate-[0.75]' : ''
                }`}
              />

              {/* GRADIENT */}
              <span className="absolute inset-0 bg-gradient-to-t from-[#061124]/95 via-[#08142a]/20 to-[#08142a]/15" />

              {/* VIEW STATUS */}
              <span
                className={`absolute inset-x-0 top-0 h-[3px] ${
                  isSeen
                    ? 'bg-white/40'
                    : 'bg-gradient-to-r from-signal via-red-400 to-[#f5a524]'
                }`}
              />

              {/* UPDATE COUNT */}
              <span className="absolute left-2.5 top-3 rounded-md border border-white/30 bg-black/30 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] !text-white backdrop-blur-sm">
                {story.slides?.length || 1} Updates
              </span>

              {/* STORY ICON */}
              <span className="absolute right-2.5 top-3 grid size-7 place-items-center rounded-full border border-white/35 bg-black/25 backdrop-blur-sm">
                <span className="size-2 rounded-full bg-white" />
              </span>

              {/* STORY TITLE */}
              <span className="absolute inset-x-3 bottom-3">
                <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.14em] !text-white/70">
                  24 Journalism
                </span>

                <span className="line-clamp-2 block font-serif text-[15px] font-bold leading-tight !text-white sm:text-base">
                  {story.title}
                </span>

                {isSeen && (
                  <span className="mt-1.5 block text-[9px] font-medium uppercase tracking-wider !text-white/60">
                    Viewed
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* STORY VIEWER */}
      {activeIndex !== null && (
        <StoryViewer
          stories={stories}
          startIndex={activeIndex}
          onSeen={markSeen}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}
