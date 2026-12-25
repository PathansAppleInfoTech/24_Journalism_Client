import { useMemo, useState } from 'react';
import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import useBookmarks from '../../../hooks/useBookmarks';

export default function LatestFeed({
  items = [],
  pool = items, // every article, so the Saved tab can find any story
  title = 'Latest News',
  pageSize = 6,
}) {
  const { saved } = useBookmarks();
  const [tab, setTab] = useState('all');
  const [visible, setVisible] = useState(pageSize);

  const categories = useMemo(() => {
    const map = new Map();
    items.forEach((article) => {
      const label = (article.category || '').trim();
      if (label && !map.has(label.toLowerCase())) {
        map.set(label.toLowerCase(), label);
      }
    });
    return [...map].slice(0, 7);
  }, [items]);

  const savedItems = useMemo(
    () => pool.filter((article) => saved.includes(article.slug)),
    [pool, saved],
  );

  if (!items.length && !savedItems.length) return null;

  const list =
    tab === 'saved'
      ? savedItems
      : tab === 'all'
        ? items
        : items.filter((article) => (article.category || '').toLowerCase() === tab);

  const shown = list.slice(0, visible);
  const remaining = list.length - shown.length;

  const choose = (next) => {
    setTab(next);
    setVisible(pageSize);
  };

  const tabs = [
    { key: 'all', label: 'All' },
    ...categories.map(([key, label]) => ({ key, label })),
    { key: 'saved', label: 'Saved', count: savedItems.length },
  ];

  return (
    <section aria-label={title}>
      <SectionHead title={title} />

      <div
        role="tablist"
        aria-label="Filter latest news"
        className="no-scrollbar -mt-1 mb-3 flex gap-2 overflow-x-auto pb-2"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => choose(item.key)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                active ? 'bg-ink !text-white' : 'bg-fog text-ink-2 hover:bg-line'
              }`}
            >
              {item.label}
              {item.count > 0 && (
                <span className="ml-1.5 rounded-full bg-signal px-1.5 py-0.5 text-[11px] text-white">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-live="polite">
        {shown.length === 0 ? (
          <p className="py-12 text-center text-sm text-steel">
            {tab === 'saved'
              ? 'Nothing saved yet. Tap the bookmark on any story to read it later.'
              : 'No stories in this section yet.'}
          </p>
        ) : (
          shown.map((article) => (
            <NewsCard
              key={article.id || article.slug}
              item={article}
              variant="row"
              large
            />
          ))
        )}
      </div>

      {remaining > 0 && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((value) => value + pageSize)}
            className="rounded-full border border-ink px-7 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
          >
            Load more stories ({remaining})
          </button>
        </div>
      )}
    </section>
  );
}