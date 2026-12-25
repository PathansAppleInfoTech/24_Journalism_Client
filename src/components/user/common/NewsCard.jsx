import { Link } from 'react-router-dom';
import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';
import SaveButton from './SaveButton';

function getHeadlineFontSize(title, variant = 'media', large = false) {
  const text = String(title || '').trim().normalize('NFC');

  let length;

  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('ml', {
      granularity: 'grapheme',
    });

    length = Array.from(segmenter.segment(text)).length;
  } else {
    length = Array.from(text.replace(/\p{M}/gu, '')).length;
  }

  const sizes = {
    lead: large
      ? { min: 18, max: 32, fluid: 2.5 }
      : { min: 16, max: 25, fluid: 2.1 },

    overlay: { min: 19, max: 30, fluid: 2.5 },

    row: large
      ? { min: 14, max: 21, fluid: 1.8 }
      : { min: 13, max: 17, fluid: 1.5 },

    text: { min: 13, max: 17, fluid: 1.5 },

    compact: { min: 14, max: 18, fluid: 1.7 },

    media: { min: 15, max: 21, fluid: 1.9 },
  };

  const config = sizes[variant] || sizes.media;

  let scale = 0.90;

  if (length > 110) {
    scale = 0.64;
  } else if (length > 90) {
    scale = 0.70;
  } else if (length > 70) {
    scale = 0.76;
  } else if (length > 50) {
    scale = 0.83;
  }

  const minSize = Math.max(12.5, config.min * scale);
  const maxSize = Math.max(minSize + 1, config.max * scale);
  const fluidSize = config.fluid * scale;

  return `clamp(${minSize.toFixed(1)}px, ${fluidSize.toFixed(2)}vw, ${maxSize.toFixed(1)}px)`;
}
// CATEGORY TAG
export function Tag({ children, solid = false, light = false }) {
  if (solid) {
    return (
      <span className="inline-flex w-fit items-center rounded-full bg-signal px-3 py-1 text-xs font-bold capitalize !text-white">
        {children}
      </span>
    );
  }

  return (
    <span
      className={`w-fit text-[13px] font-bold capitalize ${light ? 'text-white/85' : 'text-signal'
        }`}
    >
      {children}
    </span>
  );
}

// AUTHOR + TIME
function Meta({ item, light = false }) {
  const tone = light ? 'text-slate-300' : 'text-steel';

  return (
    <p className={`flex flex-wrap items-center gap-x-2 text-xs ${tone}`}>
      <span className="font-semibold">{item.author || '24 Journalism'}</span>

      {item.published_at && (
        <>
          <span className="size-1 rounded-full bg-current opacity-50" />
          <time dateTime={item.published_at}>{timeAgo(item.published_at)}</time>
        </>
      )}
    </p>
  );
}

// IMAGE + SAVE BUTTON
function Media({ item, ratio, eager = false, small = false }) {
  return (
    <div className={`relative overflow-hidden rounded-sm bg-fog ${ratio}`}>
      <img
        src={item.featured_image || FALLBACK_IMAGE}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
      <SaveButton
        slug={item.slug}
        reveal
        size={small ? 'sm' : 'md'}
        className={`absolute z-10 ${small ? 'right-1.5 top-1.5' : 'right-3 top-3'}`}
      />
    </div>
  );
}

// The title link stretches over the whole card
const stretch =
  'outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-signal';
const titleHover = 'decoration-1 underline-offset-[5px] group-hover:underline';

export default function NewsCard({
  item,
  variant = 'media',
  large = false,
}) {
  if (!item) return null;

  const to = '/news/' + item.slug;
  const category = item.category || 'News';

  // ----------------------------------------
  // LEAD: big image, headline underneath
  // ----------------------------------------
  if (variant === 'lead') {
    return (
      <article className="group relative flex flex-col">
        <Media item={item} ratio="aspect-[3/2]" eager />

        <div className="mt-5 grid gap-3">
          <Tag>{category}</Tag>

          <h2
            style={{
              fontSize: getHeadlineFontSize(item.title, 'lead', large),
            }}
            className="font-serif font-bold leading-[1.15] tracking-tight text-ink"
          >
            <Link to={to} className={`${stretch} ${titleHover}`}>
              {item.title}
            </Link>
          </h2>

          {item.excerpt && (
            <p className="line-clamp-3 max-w-[62ch] text-base leading-relaxed text-ink-2">
              {item.excerpt}
            </p>
          )}

          <Meta item={item} />
        </div>
      </article>
    );
  }

  // ----------------------------------------
  // OVERLAY: cinematic full-width story
  // ----------------------------------------
  if (variant === 'overlay') {
    return (
      <article className="group relative isolate flex min-h-[380px] items-end overflow-hidden rounded-sm bg-navy sm:min-h-[460px]">
        <img
          src={item.featured_image || FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#061124] via-[#08142a]/55 to-transparent" />

        <SaveButton
          slug={item.slug}
          reveal
          className="absolute right-4 top-4 z-10"
        />

        <div className="grid w-full gap-3 p-6 sm:p-9">
          <Tag solid>{category}</Tag>

          <h3
            style={{
              fontSize: getHeadlineFontSize(item.title, 'overlay'),
            }}
            className="max-w-[26ch] font-serif font-bold leading-[1.15] tracking-tight !text-white"
          >            <Link to={to} className={`${stretch} ${titleHover} !text-white`}>
              {item.title}
            </Link>
          </h3>

          {item.excerpt && (
            <p className="line-clamp-2 max-w-[60ch] text-[15px] leading-relaxed text-slate-200">
              {item.excerpt}
            </p>
          )}

          <Meta item={item} light />
        </div>
      </article>
    );
  }

  // ----------------------------------------
  // ROW: text left, small image right
  // ----------------------------------------
  if (variant === 'row') {
    return (
      <article
        className={`group relative grid items-start gap-4 border-b border-line py-5 first:pt-0 last:border-b-0 ${large
          ? 'grid-cols-[minmax(0,1fr)_120px] sm:grid-cols-[minmax(0,1fr)_220px] sm:gap-6'
          : 'grid-cols-[minmax(0,1fr)_104px] sm:grid-cols-[minmax(0,1fr)_130px]'
          }`}
      >
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Tag>{category}</Tag>

          <h3
            style={{
              fontSize: getHeadlineFontSize(item.title, 'row', large),
            }}
            className="font-serif font-bold leading-snug tracking-tight text-ink"
          >
            <Link to={to} className={`${stretch} ${titleHover}`}>
              {item.title}
            </Link>
          </h3>

          {large && item.excerpt && (
            <p className="line-clamp-2 hidden text-sm leading-relaxed text-ink-2 sm:block">
              {item.excerpt}
            </p>
          )}

          <Meta item={item} />
        </div>

        <Media item={item} ratio="aspect-[4/3]" small={!large} />
      </article>
    );
  }

  // ----------------------------------------
  // TEXT: headline only
  // ----------------------------------------
  if (variant === 'text') {
    return (
      <article className="group relative flex flex-col gap-1.5 border-b border-line py-4 first:pt-0 last:border-b-0">
        <Tag>{category}</Tag>

        <h3
          style={{
            fontSize: getHeadlineFontSize(item.title, 'text'),
          }}
          className="font-serif font-semibold leading-snug tracking-tight text-ink"
        >          <Link to={to} className={`${stretch} ${titleHover}`}>
            {item.title}
          </Link>
        </h3>

        <Meta item={item} />
      </article>
    );
  }

  // ----------------------------------------
  // COMPACT: narrow column card
  // ----------------------------------------
  if (variant === 'compact') {
    return (
      <article className="group relative flex h-full flex-col">
        <Media item={item} ratio="aspect-[4/3]" />

        <div className="mt-3 flex flex-1 flex-col gap-1.5">
          <Tag>{category}</Tag>

          <h3
            style={{
              fontSize: getHeadlineFontSize(item.title, 'compact'),
            }}
            className="font-serif font-bold leading-snug tracking-tight text-ink"
          >            <Link to={to} className={`${stretch} ${titleHover}`}>
              {item.title}
            </Link>
          </h3>

          <div className="mt-auto pt-1">
            <Meta item={item} />
          </div>
        </div>
      </article>
    );
  }

  // ----------------------------------------
  // MEDIA (default): image on top, no border
  // ----------------------------------------
  return (
    <article className="group relative flex h-full flex-col">
      <Media item={item} ratio="aspect-[16/10]" />

      <div className="mt-4 flex flex-1 flex-col gap-2">
        <Tag>{category}</Tag>

        <h3
          style={{
            fontSize: getHeadlineFontSize(item.title, 'media'),
          }}
          className="font-serif font-bold leading-snug tracking-tight text-ink"
        >          <Link to={to} className={`${stretch} ${titleHover}`}>
            {item.title}
          </Link>
        </h3>

        {item.excerpt && (
          <p className="line-clamp-2 text-sm leading-[1.7] text-ink-2">
            {item.excerpt}
          </p>
        )}

        <div className="mt-auto pt-1">
          <Meta item={item} />
        </div>
      </div>
    </article>
  );
}