import { useCallback, useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function StoryViewer({ stories, startIndex, onClose, onSeen }) {
  const [si, setSi] = useState(startIndex); // which story
  const [pi, setPi] = useState(0);          // which slide
  const [paused, setPaused] = useState(false);
  const story = stories[si];
  const slide = story.slides[pi];

  const next = useCallback(() => {
    if (pi < story.slides.length - 1) setPi(pi + 1);
    else if (si < stories.length - 1) { setSi(si + 1); setPi(0); }
    else onClose();
  }, [pi, si, story, stories.length, onClose]);

  const prev = useCallback(() => {
    if (pi > 0) setPi(pi - 1);
    else if (si > 0) { setSi(si - 1); setPi(0); }
  }, [pi, si]);

  useEffect(() => { onSeen?.(story.id); }, [story.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; };
  }, [next, prev, onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Story: ${story.title}`}
      className="fixed inset-0 z-[100] grid place-items-center bg-black/90 backdrop-blur-sm" onClick={onClose}>
      <button onClick={onClose} aria-label="Close story" className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 !text-white hover:bg-white/20">
        <X size={22} />
      </button>

      <button onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Previous"
        className="absolute left-4 hidden rounded-full bg-white/10 p-2 !text-white hover:bg-white/20 md:block"><ChevronLeft size={24} /></button>
      <button onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next"
        className="absolute right-4 hidden rounded-full bg-white/10 p-2 !text-white hover:bg-white/20 md:block"><ChevronRight size={24} /></button>

      <div onClick={(e) => e.stopPropagation()}
        className="relative aspect-[9/16] h-[min(100dvh,860px)] max-w-full overflow-hidden bg-navy md:rounded-xl"
        onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
        <img key={`${si}-${pi}`} src={slide.image} alt="" className="absolute inset-0 h-full w-full object-contain" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />

        {/* progress bars */}
        <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
          {story.slides.map((_, j) => (
            <div key={j} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              {j < pi && <div className="h-full w-full bg-white" />}
              {j === pi && (
                <div key={`${si}-${pi}`} className="h-full animate-story bg-white"
                  style={{ animationPlayState: paused ? 'paused' : 'running' }} onAnimationEnd={next} />
              )}
            </div>
          ))}
        </div>

        {/* header */}
        <div className="absolute inset-x-3 top-7 z-10 flex items-center gap-3 text-white">
          <img src={story.cover} alt="" className="size-9 rounded-full border-2 border-white object-cover" />
          <span className="text-sm font-semibold">{story.title}</span>
          <span className="text-xs text-white/70">24 Journalism</span>
        </div>

        {/* caption */}
        <p className="absolute inset-x-0 bottom-0 z-10 p-6 pb-10 font-serif text-2xl font-semibold leading-tight text-white">{slide.caption}</p>

        {/* tap zones */}
        <button aria-label="Previous slide" onClick={prev} className="absolute inset-y-16 left-0 z-[5] w-1/3" />
        <button aria-label="Next slide" onClick={next} className="absolute inset-y-16 right-0 z-[5] w-2/3" />
      </div>
    </div>
  );
}