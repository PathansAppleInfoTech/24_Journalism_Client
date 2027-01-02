import { Fragment, useMemo, useState } from 'react';
import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import Ad from '../common/Ad';
import useBookmarks from '../../../hooks/useBookmarks';

export default function LatestFeed({ items = [], pool = items, title = 'Latest News', pageSize = 6 }) {
  const { saved } = useBookmarks();
  const [tab, setTab] = useState('all');
  const [visible, setVisible] = useState(pageSize);

  const categories = useMemo(() => {
    const map = new Map();
    items.forEach((a) => {
      const label = (a.category || '').trim();
      if (label) map.set(label.toLowerCase(), label);
    });
    return [...map].slice(0, 7);
  }, [items]);

  const savedItems = pool.filter((a) => saved.includes(a.slug));
  if (!items.length && !savedItems.length) return null;

  const list =
    tab === 'saved'
      ? savedItems
      : items.filter((a) => tab === 'all' || (a.category || '').trim().toLowerCase() === tab);
  const shown = list.slice(0, visible);

  const tabs = [['all', 'All'], ...categories, ['saved', `Saved (${savedItems.length})`]];

  return (
    <section aria-label={title}>
      <SectionHead title={title} />

      <div role="tablist" className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setVisible(pageSize);
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize ${
              tab === key ? 'bg-ink !text-white' : 'bg-fog text-ink-2 hover:bg-line'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {!shown.length && (
          <p className="py-8 text-center text-sm text-steel">
            {tab === 'saved' ? 'Tap the bookmark on any story to save it.' : 'No stories here yet.'}
          </p>
        )}
        {shown.map((a, i) => (
          <Fragment key={a.id || a.slug}>
            <NewsCard item={a} variant="row" large />
            {i % 2 === 1 && <Ad placement="homepage_banner" className="my-4" />}
          </Fragment>
        ))}
      </div>

      {list.length > shown.length && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + pageSize)}
            className="rounded-full border border-ink px-7 py-2.5 text-sm font-semibold text-ink hover:bg-ink hover:text-white"
          >
            Load more stories ({list.length - shown.length})
          </button>
        </div>
      )}
    </section>
  );
}