import { useCallback, useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

// ----------------------------------------
// DYNAMIC MALAYALAM TEXT LENGTH
// ----------------------------------------

function getTextLength(value) {
  const text = String(value || '').trim().normalize('NFC');

  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('ml', {
      granularity: 'grapheme',
    });

    return Array.from(segmenter.segment(text)).length;
  }

  return Array.from(text.replace(/\p{M}/gu, '')).length;
}

// ----------------------------------------
// STORY TITLE FONT SIZE
// ----------------------------------------

function getStoryTitleSize(title) {
  const length = getTextLength(title);

  if (length > 90) return '11px';
  if (length > 65) return '12px';
  if (length > 40) return '13px';

  return '14px';
}

// ----------------------------------------
// CAPTION FONT SIZE
// ----------------------------------------

function getCaptionSize(caption) {
  const length = getTextLength(caption);

  if (length > 110) return '14px';
  if (length > 85) return '15px';
  if (length > 60) return '17px';
  if (length > 35) return '19px';

  return '22px';
}

// ----------------------------------------
// DESCRIPTION FONT SIZE
// ----------------------------------------

function getDescriptionSize(description) {
  const length = getTextLength(description);

  if (length > 140) return '11.5px';
  if (length > 100) return '12px';
  if (length > 65) return '13px';

  return '14px';
}

// ----------------------------------------
// SLIDE DURATION
// Supports seconds and milliseconds.
//
// Examples:
// 5       = 5 seconds
// 5000    = 5 seconds
// "5s"    = 5 seconds
// "5000ms" = 5 seconds
// ----------------------------------------

function getSlideDuration(slide) {
  // Your API sends duration_sec in seconds.
  const seconds = Number(slide?.duration_sec);

  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(Math.max(seconds, 1), 60);
  }

  // Optional fallback for other data formats.
  const durationMs = Number(
    slide?.duration_ms ?? slide?.durationMs
  );

  if (Number.isFinite(durationMs) && durationMs > 0) {
    return Math.min(Math.max(durationMs / 1000, 1), 60);
  }

  return 5;
}

// ----------------------------------------
// STORY VIEWER
// ----------------------------------------

export default function StoryViewer({
  stories = [],
  startIndex = 0,
  onClose,
  onSeen,
}) {
  console.log(stories)
  const [si, setSi] = useState(() =>
    Math.max(
      0,
      Math.min(Number(startIndex) || 0, stories.length - 1)
    )
  );

  const [pi, setPi] = useState(0);
  const [paused, setPaused] = useState(false);

  const story = stories[si];

  const slides = Array.isArray(story?.slides)
    ? story.slides
    : [];

  const slide = slides[pi];

  const duration = getSlideDuration(slide);

  const title = story?.title || '24 Journalism';
  const caption = slide?.caption || '';
  const description =
    slide?.description || story?.description || '';

  // ----------------------------------------
  // NEXT SLIDE / STORY
  // ----------------------------------------

  const next = useCallback(() => {
    if (pi < slides.length - 1) {
      setPi((current) => current + 1);
    } else if (si < stories.length - 1) {
      setSi((current) => current + 1);
      setPi(0);
    } else {
      onClose?.();
    }

    setPaused(false);
  }, [
    pi,
    si,
    slides.length,
    stories.length,
    onClose,
  ]);

  // ----------------------------------------
  // PREVIOUS SLIDE / STORY
  // ----------------------------------------

  const prev = useCallback(() => {
    if (pi > 0) {
      setPi((current) => current - 1);
    } else if (si > 0) {
      setSi((current) => current - 1);
      setPi(0);
    }

    setPaused(false);
  }, [pi, si]);

  // ----------------------------------------
  // MARK STORY AS SEEN
  // ----------------------------------------

  useEffect(() => {
    if (story?.id != null) {
      onSeen?.(story.id);
    }
  }, [story?.id, onSeen]);

  // ----------------------------------------
  // KEYBOARD + BODY SCROLL
  // ----------------------------------------

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose?.();
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') prev();
    };

    window.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [next, prev, onClose]);

  // ----------------------------------------
  // HANDLE INVALID / EMPTY STORIES
  // ----------------------------------------

  if (!story || !slide || !slides.length) {
    return null;
  }

  // ----------------------------------------
  // RENDER
  // ----------------------------------------

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Story: ${title}`}
      className="fixed inset-0 z-[100] grid place-items-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* CLOSE BUTTON */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close story"
        className="absolute right-4 top-4 z-20 rounded-full bg-white/10 p-2 !text-white transition-colors hover:bg-white/20"
      >
        <X size={22} />
      </button>

      {/* DESKTOP PREVIOUS */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          prev();
        }}
        aria-label="Previous story"
        className="absolute left-4 z-20 hidden rounded-full bg-white/10 p-2 !text-white hover:bg-white/20 md:block"
      >
        <ChevronLeft size={24} />
      </button>

      {/* DESKTOP NEXT */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          next();
        }}
        aria-label="Next story"
        className="absolute right-4 z-20 hidden rounded-full bg-white/10 p-2 !text-white hover:bg-white/20"
      >
        <ChevronRight size={24} />
      </button>

      {/* STORY CANVAS */}
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative aspect-[9/16] h-[min(100dvh,860px)] max-w-full overflow-hidden bg-navy md:rounded-xl"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        {/* BACKGROUND IMAGE */}
        <img
          key={`${si}-${pi}`}
          src={slide.image}
          alt={caption || title}
          className="absolute inset-0 h-full w-full object-contain"
          draggable="false"
        />

        {/* IMAGE GRADIENT */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/85" />

        {/* --------------------------------
            PROGRESS BARS
        -------------------------------- */}

        <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
          {slides.map((_, index) => (
            <div
              key={index}
              className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
            >
              {/* COMPLETED */}
              {index < pi && (
                <div className="h-full w-full bg-white" />
              )}

              {/* ACTIVE */}
              {index === pi && (
                <div
                  key={`${si}-${pi}`}
                  className="h-full animate-story bg-white"
                  style={{
                    animationDuration: `${duration}s`,
                    animationPlayState: paused
                      ? 'paused'
                      : 'running',
                  }}
                  onAnimationEnd={next}
                />
              )}
            </div>
          ))}
        </div>

        {/* --------------------------------
            STORY HEADER
        -------------------------------- */}

        <div className="absolute inset-x-3 top-7 z-10 flex min-w-0 items-center gap-2.5 text-white">
          <img
            src={story.cover}
            alt=""
            className="size-9 shrink-0 rounded-full border-2 border-white object-cover"
          />

          <div className="min-w-0 flex-1">
            <p
              style={{
                fontSize: getStoryTitleSize(title),
              }}
              className="break-words font-semibold leading-snug text-white"
            >
              {title}
            </p>

            <p className="mt-0.5 text-[10px] font-medium text-white/70">
              24 Journalism
            </p>
          </div>
        </div>

        {/* --------------------------------
            CAPTION + DESCRIPTION
        -------------------------------- */}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5 pb-10 pt-16">
          <div className="mx-auto max-w-[95%]">
            {/* CAPTION */}
            {caption && (
              <h2
                style={{
                  fontSize: getCaptionSize(caption),
                }}
                className="font-serif font-semibold leading-[1.35] text-white drop-shadow-md"
              >
                {caption}
              </h2>
            )}

            {/* DESCRIPTION */}
            {description && (
              <p
                style={{
                  fontSize: getDescriptionSize(description),
                }}
                className={`max-w-full whitespace-pre-line leading-[1.65] text-white/90 drop-shadow-md ${caption ? 'mt-2.5' : ''
                  }`}
              >
                {description}
              </p>
            )}
          </div>
        </div>

        {/* --------------------------------
            TAP NAVIGATION ZONES
        -------------------------------- */}

        <button
          type="button"
          aria-label="Previous slide"
          onClick={prev}
          className="absolute inset-y-16 left-0 z-[5] w-1/3"
        />

        <button
          type="button"
          aria-label="Next slide"
          onClick={next}
          className="absolute inset-y-16 right-0 z-[5] w-2/3"
        />
      </div>
    </div>
  );
}