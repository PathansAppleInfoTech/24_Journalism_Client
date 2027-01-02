import { Link } from 'react-router-dom';
import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';
import SaveButton from './SaveButton';

// Smaller type for longer headlines (counts Malayalam graphemes correctly).
function headlineSize(title, max) {
  const text = String(title || '').trim().normalize('NFC');
  const length =
    typeof Intl !== 'undefined' && Intl.Segmenter
      ? Array.from(new Intl.Segmenter('ml').segment(text)).length
      : Array.from(text.replace(/\p{M}/gu, '')).length;
  const scale = length > 90 ? 0.8 : length > 60 ? 0.9 : 1;
  return `${Math.max(14, max * scale)}px`;
}

export function Tag({ children, solid = false, light = false }) {
  const style = solid
    ? 'rounded-full bg-signal px-3 py-1 text-xs !text-white'
    : `text-[13px] ${light ? 'text-white/85' : 'text-signal'}`;
  return <span className={`w-fit font-bold capitalize ${style}`}>{children}</span>;
}

const STYLES = {
  lead: { box: 'flex h-full flex-col gap-3', ratio: 'aspect-[3/2]', size: 24 },
  media: { box: 'flex h-full flex-col gap-2.5', ratio: 'aspect-[16/10]', size: 19 },
  compact: { box: 'flex h-full flex-col gap-2', ratio: 'aspect-[4/3]', size: 17 },
  overlay: {
    box: 'grid gap-4 sm:grid-cols-2 sm:gap-6',
    ratio: 'aspect-[16/10]',
    size: 25,
  },
  row: {
    box: 'grid grid-cols-[minmax(0,1fr)_110px] items-start gap-4 border-b border-line py-4 first:pt-0 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_170px]',
    ratio: 'order-2 aspect-[4/3]',
    size: 18,
  },
  text: {
    box: 'grid grid-cols-[92px_minmax(0,1fr)] items-start gap-3 border-b border-line py-3 last:border-b-0',
    ratio: 'aspect-[4/3]',
    size: 15,
  },
};

export default function NewsCard({ item, variant = 'media', large = false }) {
  if (!item) return null;

  const style = STYLES[variant] || STYLES.media;
  const small = variant === 'text';
  const showExcerpt = ['lead', 'media', 'overlay'].includes(variant) || (variant === 'row' && large);

  return (
    <article className={`group relative ${style.box}`}>
      <div className={`relative w-full self-start overflow-hidden rounded-sm bg-fog ${style.ratio}`}>
        <img
          src={item.featured_image || FALLBACK_IMAGE}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {!small && (
          <SaveButton slug={item.slug} reveal size="sm" className="absolute right-2 top-2 z-10" />
        )}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-1.5">
        {!small && <Tag>{item.category || 'News'}</Tag>}
        <h3
          style={{ fontSize: headlineSize(item.title, style.size) }}
          className="line-clamp-4 font-serif font-bold leading-snug text-ink"
        >
          <Link
            to={'/news/' + item.slug}
            className="underline-offset-4 after:absolute after:inset-0 group-hover:underline focus-visible:after:ring-2 focus-visible:after:ring-signal"
          >
            {item.title}
          </Link>
        </h3>
        {showExcerpt && item.excerpt && (
          <p className="line-clamp-2 text-sm leading-relaxed text-ink-2">{item.excerpt}</p>
        )}
        <p className="flex flex-wrap gap-x-3 text-xs text-steel">
          {!small && <span className="font-semibold">{item.author || '24 Journalism'}</span>}
          {item.published_at && <time dateTime={item.published_at}>{timeAgo(item.published_at)}</time>}
        </p>
      </div>
    </article>
  );
}