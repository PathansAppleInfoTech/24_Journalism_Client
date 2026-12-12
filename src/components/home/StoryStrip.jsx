import { useState } from 'react';
import { STORIES } from '../../data/sample';
import StoryViewer from './StoryViewer';

export default function StoryStrip({ stories = STORIES }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const [seen, setSeen] = useState(() => new Set());

  if (!stories?.length) return null;

  const markSeen = (id) =>
    setSeen((previous) => (previous.has(id) ? previous : new Set(previous).add(id)));

  return (
    <section aria-labelledby="stories-heading">
      <h2 id="stories-heading" className="mb-3 text-sm font-bold text-ink">
        Newsroom updates
        <span className="ml-2 font-normal text-steel">Tap a circle to watch</span>
      </h2>

      <div className="no-scrollbar flex gap-5 overflow-x-auto pb-1 mt-5">
        {stories.map((story, index) => {
          const isSeen = seen.has(story.id);

          return (
            <button
              key={story.id || index}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Open ${story.title} stories`}
              className="group flex w-[76px] shrink-0 flex-col items-center gap-2 sm:w-[88px]"
            >
              <span
                className={`rounded-full p-[3px] transition-colors duration-500 ${
                  isSeen ? 'bg-line' : 'bg-gradient-to-tr from-signal to-[#f5a524]'
                }`}
              >
                <span className="block rounded-full bg-white p-[3px]">
                  <img
                    src={story.cover}
                    alt=""
                    loading="lazy"
                    className="size-[62px] rounded-full object-cover transition-transform duration-500 group-hover:scale-105 sm:size-[74px]"
                  />
                </span>
              </span>

              <span
                className={`line-clamp-2 text-center text-xs font-semibold leading-tight ${
                  isSeen ? 'text-steel' : 'text-ink'
                }`}
              >
                {story.title}
              </span>
            </button>
          );
        })}
      </div>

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