import { Link } from 'react-router-dom';
import { FALLBACK_IMAGE } from '../../data/sample';
import { timeAgo } from '../../utils/format';
import SaveButton from '../common/SaveButton';
import { Tag } from '../common/NewsCard';

const stretch =
  'outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-signal';
const titleHover = 'decoration-1 underline-offset-[5px] group-hover:underline';

// Wraps the searched words in <mark>
export function Highlight({ text = '', terms = [] }) {
  const safe = terms
    .filter((term) => term.length > 1)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (!safe.length || !text) return <>{text}</>;

  const parts = String(text).split(new RegExp(`(${safe.join('|')})`, 'gi'));

  return (
    <>
      {parts.map((part, index) =>
        index % 2 ? (
          <mark key={index} className="rounded-sm bg-signal/15 px-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Label({ item, reason }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Tag>{item.category || 'News'}</Tag>
      {reason && (
        <>
          <span className="size-1 rounded-full bg-slate-300" />
          <span className="text-xs font-semibold text-steel">{reason}</span>
        </>
      )}
    </p>
  );
}

function Meta({ item }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-xs text-steel">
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

function Thumb({ item, ratio, small = false }) {
  return (
    <div className={`relative overflow-hidden rounded-sm bg-fog ${ratio}`}>
      <img
        src={item.featured_image || FALLBACK_IMAGE}
        alt=""
        loading="lazy"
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

// variant: 'feature' | 'compact' | 'row'
export default function SearchResultCard({
  result,
  terms = [],
  variant = 'row',
  large = false,
}) {
  if (!result?.item) return null;

  const { item, reason } = result;
  const to = '/news/' + item.slug;

  if (variant === 'feature') {
    return (
      <article className="group relative flex flex-col">
        <Thumb item={item} ratio="aspect-[16/10]" />

        <div className="mt-4 grid gap-2.5">
          <Label item={item} reason={reason} />

          <h3
            className={`font-serif font-bold leading-[1.12] tracking-tight text-ink ${
              large ? 'text-3xl sm:text-4xl' : 'text-2xl'
            }`}
          >
            <Link to={to} className={`${stretch} ${titleHover}`}>
              <Highlight text={item.title} terms={terms} />
            </Link>
          </h3>

          {item.excerpt && (
            <p className="line-clamp-3 text-[15px] leading-relaxed text-ink-2">
              <Highlight text={item.excerpt} terms={terms} />
            </p>
          )}

          <Meta item={item} />
        </div>
      </article>
    );
  }

  if (variant === 'compact') {
    return (
      <article className="group relative flex h-full flex-col">
        <Thumb item={item} ratio="aspect-[4/3]" />

        <div className="mt-3 grid gap-1.5">
          <Label item={item} reason={reason} />

          <h3 className="font-serif text-[17px] font-bold leading-snug tracking-tight text-ink">
            <Link to={to} className={`${stretch} ${titleHover}`}>
              <Highlight text={item.title} terms={terms} />
            </Link>
          </h3>

          <Meta item={item} />
        </div>
      </article>
    );
  }

  return (
    <article className="group relative grid grid-cols-[minmax(0,1fr)_112px] items-start gap-4 border-b border-line py-5 first:pt-0 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_190px] sm:gap-6">
      <div className="grid min-w-0 gap-2">
        <Label item={item} reason={reason} />

        <h3 className="font-serif text-lg font-bold leading-snug tracking-tight text-ink sm:text-xl">
          <Link to={to} className={`${stretch} ${titleHover}`}>
            <Highlight text={item.title} terms={terms} />
          </Link>
        </h3>

        {item.excerpt && (
          <p className="line-clamp-2 hidden text-sm leading-relaxed text-ink-2 sm:block">
            <Highlight text={item.excerpt} terms={terms} />
          </p>
        )}

        <Meta item={item} />
      </div>

      <Thumb item={item} ratio="aspect-[4/3]" small />
    </article>
  );
}