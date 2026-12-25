import { Link } from 'react-router-dom';
import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';
import SaveButton from '../common/SaveButton';
import { Tag } from '../common/NewsCard';

// ----------------------------------------
// DYNAMIC MALAYALAM HEADLINE FONT SIZE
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

function getSearchHeadlineFontSize(title, variant = 'row', large = false) {
  const length = getTextLength(title);

  const configurations = {
    feature: large
      ? { min: 20, max: 32, fluid: 2.3 }
      : { min: 19, max: 26, fluid: 1.9 },

    compact: { min: 14, max: 16, fluid: 1.3 },

    row: { min: 15, max: 19, fluid: 1.65 },
  };

  const config = configurations[variant] || configurations.row;

  let scale = 1;

  if (length > 110) {
    scale = 0.72;
  } else if (length > 90) {
    scale = 0.78;
  } else if (length > 70) {
    scale = 0.84;
  } else if (length > 50) {
    scale = 0.91;
  }

  return `clamp(
    ${(config.min * scale).toFixed(1)}px,
    ${(config.fluid * scale).toFixed(2)}vw,
    ${(config.max * scale).toFixed(1)}px
  )`;
}

// ----------------------------------------
// LINK STYLES
// ----------------------------------------

const stretch =
  'outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-signal';

const titleHover =
  'decoration-1 underline-offset-[5px] group-hover:underline';

// ----------------------------------------
// SEARCH HIGHLIGHT
// ----------------------------------------

export function Highlight({ text = '', terms = [] }) {
  const safe = terms
    .filter((term) => typeof term === 'string' && term.length > 1)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (!safe.length || !text) return <>{text}</>;

  const parts = String(text).split(
    new RegExp(`(${safe.join('|')})`, 'gi')
  );

  return (
    <>
      {parts.map((part, index) =>
        index % 2 ? (
          <mark
            key={index}
            className="rounded-sm bg-signal/15 px-0.5 text-inherit"
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

// ----------------------------------------
// CATEGORY + REASON
// ----------------------------------------

function Label({ item, reason }) {
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      <Tag>{item.category || 'News'}</Tag>

      {reason && (
        <>
          <span className="size-1 shrink-0 rounded-full bg-slate-300" />

          <span className="min-w-0 text-xs font-semibold text-steel">
            {reason}
          </span>
        </>
      )}
    </p>
  );
}

// ----------------------------------------
// AUTHOR + PUBLISHED TIME
// ----------------------------------------

function Meta({ item }) {
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-steel">
      <span className="font-semibold">
        {item.author || '24 Journalism'}
      </span>

      {item.published_at && (
        <>
          <span className="size-1 shrink-0 rounded-full bg-current opacity-50" />

          <time dateTime={item.published_at}>
            {timeAgo(item.published_at)}
          </time>
        </>
      )}
    </p>
  );
}

// ----------------------------------------
// IMAGE + SAVE BUTTON
// ----------------------------------------

function Thumb({ item, ratio, small = false }) {
  return (
    <div
      className={`relative w-full self-start overflow-hidden rounded-sm bg-fog ${ratio}`}
    >
      <img
        src={item.featured_image || FALLBACK_IMAGE}
        alt=""
        loading="lazy"
        className="block h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />

      <SaveButton
        slug={item.slug}
        reveal
        size={small ? 'sm' : 'md'}
        className={`absolute z-10 ${
          small ? 'right-1.5 top-1.5' : 'right-3 top-3'
        }`}
      />
    </div>
  );
}

// ----------------------------------------
// MAIN SEARCH RESULT CARD
// variant: feature | compact | row
// ----------------------------------------

export default function SearchResultCard({
  result,
  terms = [],
  variant = 'row',
  large = false,
}) {
  if (!result?.item) return null;

  const { item, reason } = result;
  const to = '/news/' + item.slug;

  // ----------------------------------------
  // FEATURE
  // ----------------------------------------

  if (variant === 'feature') {
    return (
      <article className="group relative flex min-w-0 flex-col">
        <Thumb
          item={item}
          ratio="aspect-[16/10]"
        />

        <div className="mt-4 grid min-w-0 gap-2.5">
          <Label
            item={item}
            reason={reason}
          />

          <h3
            style={{
              fontSize: getSearchHeadlineFontSize(
                item.title,
                'feature',
                large
              ),
            }}
            className="min-w-0 font-serif font-bold leading-[1.2] tracking-tight text-ink"
          >
            <Link
              to={to}
              className={`${stretch} ${titleHover}`}
            >
              <Highlight
                text={item.title}
                terms={terms}
              />
            </Link>
          </h3>

          {item.excerpt && (
            <p className="line-clamp-3 text-[15px] leading-relaxed text-ink-2">
              <Highlight
                text={item.excerpt}
                terms={terms}
              />
            </p>
          )}

          <Meta item={item} />
        </div>
      </article>
    );
  }

  // ----------------------------------------
  // COMPACT
  // ----------------------------------------

  if (variant === 'compact') {
    return (
      <article className="group relative flex h-full min-w-0 flex-col">
        <Thumb
          item={item}
          ratio="aspect-[4/3]"
        />

        <div className="mt-3 grid min-w-0 gap-1.5">
          <Label
            item={item}
            reason={reason}
          />

          <h3
            style={{
              fontSize: getSearchHeadlineFontSize(
                item.title,
                'compact'
              ),
            }}
            className="min-w-0 font-serif font-bold leading-[1.4] tracking-tight text-ink"
          >
            <Link
              to={to}
              className={`${stretch} ${titleHover}`}
            >
              <Highlight
                text={item.title}
                terms={terms}
              />
            </Link>
          </h3>

          <Meta item={item} />
        </div>
      </article>
    );
  }

  // ----------------------------------------
  // ROW: RESPONSIVE IMAGE + TEXT ALIGNMENT
  // ----------------------------------------

  return (
    <article
      className="
        group relative grid min-w-0
        grid-cols-[minmax(0,1fr)_clamp(112px,26%,190px)]
        items-start gap-3
        border-b border-line
        py-5 first:pt-0 last:border-b-0
        sm:gap-5
      "
    >
      {/* TEXT CONTENT */}
      <div className="flex min-w-0 flex-col items-start gap-2">
        <Label
          item={item}
          reason={reason}
        />

        <h3
          style={{
            fontSize: getSearchHeadlineFontSize(
              item.title,
              'row'
            ),
          }}
          className="w-full min-w-0 font-serif font-bold leading-[1.4] tracking-tight text-ink"
        >
          <Link
            to={to}
            className={`${stretch} ${titleHover}`}
          >
            <Highlight
              text={item.title}
              terms={terms}
            />
          </Link>
        </h3>

        {item.excerpt && (
          <p className="line-clamp-2 w-full text-sm leading-relaxed text-ink-2">
            <Highlight
              text={item.excerpt}
              terms={terms}
            />
          </p>
        )}

        <Meta item={item} />
      </div>

      {/* IMAGE */}
      <Thumb
        item={item}
        ratio="aspect-[4/3]"
        small
      />
    </article>
  );
}