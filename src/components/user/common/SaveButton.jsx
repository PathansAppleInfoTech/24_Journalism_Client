import { Bookmark } from 'lucide-react';
import useBookmarks from '../../../hooks/useBookmarks';

export default function SaveButton({
  slug,
  className = '',
  size = 'md',
  reveal = false, // on large screens, only show while the card is hovered
}) {
  const { isSaved, toggle } = useBookmarks();
  if (!slug) return null;

  const saved = isSaved(slug);
  const box = size === 'sm' ? 'size-7' : 'size-9';
  const hidden =
    reveal && !saved
      ? 'lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100'
      : '';

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved stories' : 'Save story for later'}
      title={saved ? 'Saved' : 'Save for later'}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle(slug);
      }}
      className={`grid place-items-center rounded-full shadow-sm transition active:scale-90 ${box} ${
        saved ? 'bg-signal !text-white' : 'bg-white/95 text-ink hover:bg-white'
      } ${hidden} ${className}`}
    >
      <Bookmark
        size={size === 'sm' ? 14 : 17}
        fill={saved ? 'currentColor' : 'none'}
      />
    </button>
  );
}