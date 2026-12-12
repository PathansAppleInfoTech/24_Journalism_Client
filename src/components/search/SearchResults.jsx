import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import SectionHead from '../common/SectionHead';
import SearchResultCard from './SearchResultCard';
import { CATEGORIES } from '../../data/categories';
import { buildIndex, searchArticles, categoryFeed, keyOf } from '../../utils/search';

const RECENT_KEY = '24j:recent-searches';
const STEP = 6;

const loadRecent = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(RECENT_KEY));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const storeRecent = (list) => {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
};

const categoryKey = (result) => (result.item.category || '').toLowerCase();

function describe(view) {
  const { kind, label } = view;

  if (kind === 'matches') {
    return {
      primary: {
        title: 'Top matches',
        description: `${view.primary.length} ${view.primary.length === 1 ? 'story' : 'stories'} for “${label}”`,
      },
      secondary: {
        title: 'Related stories',
        description: 'Similar topics and keywords from across our coverage.',
      },
    };
  }

  if (kind === 'related') {
    return {
      secondary: {
        title: `Stories related to “${label}”`,
        description: 'The closest topics and keywords across our coverage.',
      },
    };
  }

  if (kind === 'fallback') {
    return {
      secondary: {
        title: 'Popular right now',
        description: `Here is what readers are following while you explore “${label}”.`,
      },
    };
  }

  if (kind === 'category') {
    return {
      primary: { title: `Latest in ${label}` },
      secondary: {
        title: 'More you may like',
        description: 'Related reads from other sections.',
      },
    };
  }

  return {
    secondary: {
      title: `Related to ${label}`,
      description: `Fresh ${label} stories are on the way. Meanwhile, here are related reads.`,
    },
  };
}

export default function SearchResults({ items = [], loading = false, q = '', category = '' }) {
  const [params, setParams] = useSearchParams();
  const [value, setValue] = useState(q);
  const [recent, setRecent] = useState(loadRecent);
  const [filter, setFilter] = useState('all');
  const [morePrimary, setMorePrimary] = useState(0);
  const [moreSecondary, setMoreSecondary] = useState(0);
  const inputRef = useRef(null);

  // keep the box in sync when the header search changes the URL
  useEffect(() => setValue(q), [q]);

  useEffect(() => {
    setFilter('all');
    setMorePrimary(0);
    setMoreSecondary(0);
  }, [q, category]);

  const commit = (term) => {
    const next = term.trim();
    if (!next) return;
    const nextParams = new URLSearchParams(params);
    nextParams.set('q', next);
    nextParams.delete('category');
    setParams(nextParams, { replace: true });
  };

  // results update while typing
  useEffect(() => {
    const next = value.trim();
    if (!next || next === q) return;
    const id = window.setTimeout(() => commit(next), 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // remember searches
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const next = [
      term,
      ...loadRecent().filter((item) => item.toLowerCase() !== term.toLowerCase()),
    ].slice(0, 6);
    storeRecent(next);
    setRecent(next);
  }, [q]);

  const index = useMemo(() => buildIndex(items), [items]);

  const view = useMemo(() => {
    if (q) {
      const found = searchArticles(items, q, index);
      return {
        kind: found.fallback ? 'fallback' : found.matches.length ? 'matches' : 'related',
        primary: found.matches,
        secondary: found.related,
        terms: found.terms,
        label: q,
      };
    }

    if (category) {
      const found = categoryFeed(items, category);
      return {
        kind: found.exact.length ? 'category' : 'category-empty',
        primary: found.exact,
        secondary: found.related,
        terms: [],
        label: found.label,
      };
    }

    return null;
  }, [items, index, q, category]);

  // filter pills: only categories that exist in the results
  const pills = useMemo(() => {
    if (!view || !q) return [];
    const counts = new Map();
    [...view.primary, ...view.secondary].forEach((result) => {
      const key = categoryKey(result);
      if (!key) return;
      const entry = counts.get(key) || { key, label: result.item.category, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    });
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [view, q]);

  const clear = () => {
    setValue('');
    inputRef.current?.focus();
  };

  const header = (
    <header>
      {category && !q ? (
        <h1 className="mb-6 font-serif text-4xl font-bold capitalize tracking-tight text-ink sm:text-5xl">
          {view?.label || category}
        </h1>
      ) : (
        <h1 className="sr-only">Search results</h1>
      )}

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          commit(value);
        }}
        className="relative"
      >
        <label htmlFor="page-search" className="sr-only">
          Search stories
        </label>

        <Search
          size={category && !q ? 22 : 28}
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-steel"
        />

        <input
          id="page-search"
          ref={inputRef}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search stories, topics, people"
          className={`w-full border-0 border-b-2 border-ink bg-transparent pr-12 font-serif text-ink outline-none transition-colors placeholder:text-slate-300 focus:border-signal ${
            category && !q ? 'py-3 pl-9 text-xl sm:text-2xl' : 'py-4 pl-11 text-2xl sm:text-4xl'
          }`}
        />

        {value && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute right-0 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-steel transition-colors hover:bg-fog hover:text-ink"
          >
            <X size={18} />
          </button>
        )}
      </form>

      <div className="mt-5 flex flex-col gap-3">
        {recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-ink">Recent</span>
            {recent.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setValue(term);
                  commit(term);
                }}
                className="rounded-full bg-fog px-3.5 py-1.5 text-sm text-ink-2 transition-colors hover:bg-line"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                storeRecent([]);
                setRecent([]);
              }}
              className="text-xs font-semibold text-steel underline-offset-4 hover:text-signal hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-ink">Topics</span>
          {CATEGORIES.map((name) => {
            const active = category && category.toLowerCase() === name.toLowerCase() && !q;
            return (
              <Link
                key={name}
                to={'/?category=' + encodeURIComponent(name.toLowerCase())}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active ? 'bg-ink !text-white' : 'border border-line text-ink hover:border-ink'
                }`}
              >
                {name}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );

  if (!view) return <div className="space-y-12">{header}</div>;

  if (!items.length) {
    return (
      <div className="space-y-12">
        {header}
        <p className="py-10 text-center text-sm text-steel">
          {loading ? 'Finding stories…' : 'Fresh stories are being added. Check back in a moment.'}
        </p>
      </div>
    );
  }

  const copy = describe(view);
  const keep = (result) => filter === 'all' || categoryKey(result) === filter;
  const primary = view.primary.filter(keep);
  const secondary = view.secondary.filter(keep);

  const [lead, ...afterLead] = primary;
  const side = afterLead.slice(0, 3);
  const restPrimary = afterLead.slice(3, 3 + STEP + morePrimary);
  const primaryLeft = afterLead.length - 3 - restPrimary.length;

  const trio = secondary.slice(0, 3);
  const restSecondary = secondary.slice(3, 3 + STEP + moreSecondary);
  const secondaryLeft = secondary.length - 3 - restSecondary.length;

  const moreButton = (left, onClick) =>
    left > 0 && (
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onClick}
          className="rounded-full border border-ink px-7 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:!text-white"
        >
          Show more ({left})
        </button>
      </div>
    );

  return (
    <div className="space-y-12">
      {header}

      {/* FILTER PILLS */}
      {pills.length > 1 && (
        <div
          role="tablist"
          aria-label="Filter results by section"
          className="no-scrollbar -mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          {[{ key: 'all', label: 'All results' }, ...pills].map((pill) => (
            <button
              key={pill.key}
              type="button"
              role="tab"
              aria-selected={filter === pill.key}
              onClick={() => {
                setFilter(pill.key);
                setMorePrimary(0);
                setMoreSecondary(0);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                filter === pill.key ? 'bg-ink !text-white' : 'bg-fog text-ink-2 hover:bg-line'
              }`}
            >
              {pill.label}
              {pill.count ? <span className="ml-1.5 text-xs opacity-70">{pill.count}</span> : null}
            </button>
          ))}
        </div>
      )}

      {/* TOP MATCHES / CATEGORY STORIES */}
      {lead && copy.primary && (
        <section aria-label={copy.primary.title}>
          <SectionHead
            title={copy.primary.title}
            description={copy.primary.description}
          />

          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
            <div className={side.length ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <SearchResultCard result={lead} terms={view.terms} variant="feature" large />
            </div>

            {side.length > 0 && (
              <div className="lg:col-span-5 lg:border-l lg:border-line lg:pl-8">
                {side.map((result) => (
                  <SearchResultCard
                    key={keyOf(result.item)}
                    result={result}
                    terms={view.terms}
                    variant="row"
                  />
                ))}
              </div>
            )}
          </div>

          {restPrimary.length > 0 && (
            <div className="mt-8 border-t border-line pt-6">
              {restPrimary.map((result) => (
                <SearchResultCard
                  key={keyOf(result.item)}
                  result={result}
                  terms={view.terms}
                  variant="row"
                />
              ))}
            </div>
          )}

          {moreButton(primaryLeft, () => setMorePrimary((n) => n + STEP))}
        </section>
      )}

      {/* RELATED STORIES (always filled) */}
      {trio.length > 0 && (
        <section aria-label={copy.secondary.title}>
          <SectionHead
            title={copy.secondary.title}
            description={copy.secondary.description}
          />

          <div className="grid gap-x-8 gap-y-8 md:grid-cols-12">
            <div className={trio.length > 1 ? 'md:col-span-6' : 'md:col-span-12'}>
              <SearchResultCard result={trio[0]} terms={view.terms} variant="feature" />
            </div>

            {trio.slice(1).map((result) => (
              <div
                key={keyOf(result.item)}
                className={`md:border-l md:border-line md:pl-6 ${
                  trio.length === 2 ? 'md:col-span-6' : 'md:col-span-3'
                }`}
              >
                <SearchResultCard result={result} terms={view.terms} variant="compact" />
              </div>
            ))}
          </div>

          {restSecondary.length > 0 && (
            <div className="mt-8 border-t border-line pt-6">
              {restSecondary.map((result) => (
                <SearchResultCard
                  key={keyOf(result.item)}
                  result={result}
                  terms={view.terms}
                  variant="row"
                />
              ))}
            </div>
          )}

          {moreButton(secondaryLeft, () => setMoreSecondary((n) => n + STEP))}
        </section>
      )}
    </div>
  );
}