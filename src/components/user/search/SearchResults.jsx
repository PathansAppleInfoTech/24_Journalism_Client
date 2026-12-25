import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';

import SectionHead from '../common/SectionHead';
import SearchResultCard from './SearchResultCard';
import Ad from '../common/Ad';

import usePublicCategories from '../../../hooks/usePublicCategories';
import usePublicAdvertisements from '../../../hooks/usePublicAdvertisements';
import {
    buildIndex,
    searchArticles,
    categoryFeed,
    keyOf,
} from '../../../utils/search';

const STEP = 6;
const numberFormat = new Intl.NumberFormat('en-IN');

const categoryKey = (result) =>
    (result?.item?.category || '').toLowerCase();

function describe(view) {
    const { kind, label } = view;

    if (kind === 'matches') {
        return {
            secondary: {
                title: 'Related Stories',
                description: 'More reporting and perspectives connected to this search.',
            },
        };
    }

    if (kind === 'related') {
        return {
            secondary: {
                title: `Stories Related to “${label}”`,
                description: 'Explore related topics and coverage from our newsroom.',
            },
        };
    }

    if (kind === 'fallback') {
        return {
            secondary: {
                title: 'Popular Stories',
                description: `Explore stories readers are following while you search for “${label}”.`,
            },
        };
    }

    if (kind === 'category') {
        return {
            secondary: {
                title: 'More Stories to Explore',
                description: 'Additional coverage from across 24 Journalism.',
            },
        };
    }

    return {
        secondary: {
            title: `Related to ${label}`,
            description: `Explore other stories from our newsroom while fresh ${label} coverage is being added.`,
        },
    };
}

function TopicLinks({ category, categories = [] }) {
    return (
        <section
            aria-label="Browse news categories"
            className="border-b border-line pb-4"
        >
            <div className="mb-3 flex items-center gap-2">
                <TrendingUp size={14} className="text-signal" />

                <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-steel">
                    Browse sections
                </h2>
            </div>

            <div className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
                {categories.map((item) => {
                    const active =
                        category.toLowerCase() ===
                        item.slug.toLowerCase();

                    return (
                        <Link
                            key={item.id || item.slug}
                            to={
                                '/?category=' +
                                encodeURIComponent(item.slug)
                            }
                            aria-current={active ? 'page' : undefined}
                            className={`shrink-0 snap-start rounded-full px-3.5 py-2 text-[11px] font-semibold transition-all duration-200 ${active
                                ? 'bg-navy !text-white shadow-sm'
                                : 'border border-line bg-white text-ink-2 hover:border-navy hover:bg-fog hover:text-ink'
                                }`}
                        >
                            {item.name}
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}

function PageIntro({ q, category, view, categories = [] }) {
    const isCategory = Boolean(category && !q);
    const heading = q
        ? `Results for “${q}”`
        : isCategory
            ? view?.label || category
            : 'Explore the Newsroom';

    const description = q
        ? 'Explore matching reports, related coverage and journalism from across our newsroom.'
        : isCategory
            ? `Reports, updates and developments from ${view?.label || category}.`
            : 'Discover reports, updates and stories from across our coverage.';



    return (
        <header className="space-y-5">
            <div className="border-b border-line pb-5 sm:pb-6">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-signal">
                    24 Journalism <span className="mx-1 text-slate-300">/</span> {q ? 'Search' : 'Sections'}
                </p>

                <h1 className="max-w-[850px] pt-3  font-serif text-3xl font-bold leading-[1.08] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                    {heading}
                </h1>

                <p className="mt-3 max-w-[680px] text-sm leading-relaxed text-steel sm:text-[15px]">
                    {description}
                </p>
            </div>

            {/* Recent searches live in the header search modal. */}
            {q && (
                <TopicLinks
                    category={category}
                    categories={categories}
                />
            )}        </header>
    );
}

function MoreButton({ remaining, onClick }) {
    if (remaining <= 0) return null;

    return (
        <div className="mt-7 flex justify-center">
            <button
                type="button"
                onClick={onClick}
                className="rounded-full border border-ink px-7 py-3 text-sm font-semibold text-ink transition-all duration-200 hover:bg-ink hover:!text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2"
            >
                Show more ({numberFormat.format(remaining)})
            </button>
        </div>
    );
}


export default function SearchResults({
    items = [],
    loading = false,
    q = '',
    category = '',
}) {

    const { categories = [] } = usePublicCategories();

    const {
        advertisements: searchAdvertisements = [],
    } = usePublicAdvertisements([
        'search_banner',
        'homepage_banner',
    ]);

    console.log(searchAdvertisements)

    const searchAd = searchAdvertisements[0] || null;

    const categoryName =
        categories.find(
            (item) =>
                item.slug.toLowerCase() === category.toLowerCase() ||
                item.name.toLowerCase() === category.toLowerCase()
        )?.name || category;

    const [filter, setFilter] = useState('all');
    const [morePrimary, setMorePrimary] = useState(0);
    const [moreSecondary, setMoreSecondary] = useState(0);

    useEffect(() => {
        setFilter('all');
        setMorePrimary(0);
        setMoreSecondary(0);
    }, [q, category]);

    const index = useMemo(() => buildIndex(items), [items]);

    const view = useMemo(() => {
        if (q) {
            const found = searchArticles(items, q, index);
            const matches = found.matches || [];
            const related = found.related || [];

            return {
                kind: found.fallback
                    ? 'fallback'
                    : matches.length
                        ? 'matches'
                        : 'related',
                primary: matches,
                secondary: related,
                terms: found.terms || [],
                label: q,
            };
        }

        if (category) {
            const found = categoryFeed(items, categoryName);
            const exact = found.exact || [];

            return {
                kind: exact.length ? 'category' : 'category-empty',
                primary: exact,
                secondary: found.related || [],
                terms: [],
                label: found.label || category,
            };
        }

        return null;
    }, [items, index, q, category]);

    const pills = useMemo(() => {
        if (!view || !q) return [];

        const counts = new Map();
        [...view.primary, ...view.secondary].forEach((result) => {
            const key = categoryKey(result);
            if (!key) return;

            const current = counts.get(key) || {
                key,
                label: result.item.category,
                count: 0,
            };
            current.count += 1;
            counts.set(key, current);
        });

        return [...counts.values()]
            .sort((a, b) => b.count - a.count)
            .slice(0, 6);
    }, [view, q]);

    if (!view) return null;

    if (loading && !items.length) {
        return (
            <div className="space-y-8">
                <PageIntro
                    q={q}
                    category={category}
                    view={view}
                    categories={categories}
                />                <p className="py-12 text-center text-sm text-steel">Finding the latest stories…</p>
            </div>
        );
    }

    if (!items.length) {
        return (
            <div className="space-y-8">
                <PageIntro
                    q={q}
                    category={category}
                    view={view}
                    categories={categories}
                />                <div className="rounded-xl border border-line bg-white px-5 py-14 text-center">
                    <h2 className="font-serif text-xl font-bold text-ink">Stories are being updated</h2>
                    <p className="mt-2 text-sm text-steel">Please check back shortly for fresh coverage.</p>
                </div>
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
    const primaryRemaining = Math.max(0, afterLead.length - 3 - restPrimary.length);

    const trio = secondary.slice(0, 3);
    const restSecondary = secondary.slice(3, 3 + STEP + moreSecondary);
    const secondaryRemaining = Math.max(0, secondary.length - 3 - restSecondary.length);

    const visiblePrimary = Math.min(primary.length, (lead ? 1 : 0) + side.length + restPrimary.length);


    const intro = (
        <PageIntro
            q={q}
            category={category}
            view={view}
            categories={categories}
        />);

    return (
        <div className="space-y-9 sm:space-y-11">
            {intro}

            {/* RESULT CATEGORY FILTERS */}
            {pills.length > 1 && (
                <nav
                    aria-label="Filter search results by section"
                    className="no-scrollbar -mt-3 flex gap-2 overflow-x-auto border-b border-line pb-4"
                >
                    {[{ key: 'all', label: 'All results', count: view.primary.length + view.secondary.length }, ...pills].map((pill) => (
                        <button
                            key={pill.key}
                            type="button"
                            aria-pressed={filter === pill.key}
                            onClick={() => {
                                setFilter(pill.key);
                                setMorePrimary(0);
                                setMoreSecondary(0);
                            }}
                            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${filter === pill.key
                                ? 'bg-navy !text-white shadow-sm'
                                : 'bg-fog text-ink-2 hover:bg-line hover:text-ink'
                                }`}
                        >
                            {pill.label}
                            {typeof pill.count === 'number' && (
                                <span className="ml-1.5 text-[10px] opacity-70">{numberFormat.format(pill.count)}</span>
                            )}
                        </button>
                    ))}
                </nav>
            )}

            {/* One concise count line; the page heading above remains the only main heading. */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <p className="text-xs text-steel">
                    {primary.length > 0 ? (
                        <span className="font-semibold text-ink">
                            {visiblePrimary === 1
                                ? `Showing 1 of ${numberFormat.format(primary.length)}`
                                : `Showing 1–${numberFormat.format(visiblePrimary)} of ${numberFormat.format(primary.length)}`}
                            {' '}
                            {q ? 'matching stories' : `${view.label} stories`}
                        </span>
                    ) : secondary.length > 0 ? (
                        <span className="font-medium text-ink">
                            No exact matches · {numberFormat.format(secondary.length)} related {secondary.length === 1 ? 'story' : 'stories'} below
                        </span>
                    ) : (
                        <span className="font-medium text-ink">No stories found for this search</span>
                    )}
                </p>
                {q && primary.length > 0 && (
                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
                        Relevance sorted
                    </span>
                )}
            </div>

            {/* Primary results: no duplicate Latest in... or Top Matches heading. */}
            {lead && (
                <section aria-label={q ? 'Matching stories' : `${view.label} stories`}>
                    <div className="grid gap-x-9 gap-y-8 lg:grid-cols-12">
                        <div className={side.length ? 'lg:col-span-7' : 'lg:col-span-12'}>
                            <SearchResultCard result={lead} terms={view.terms} variant="feature" large />
                        </div>

                        {side.length > 0 && (
                            <div className="lg:col-span-5 lg:border-l lg:border-line lg:pl-7">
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

                    {/* Ad after the first group of primary results. */}
                    {searchAd && primary.length > 4 && (
                        <div className="my-8 border-y border-line py-5 sm:my-9">
                            <Ad ad={searchAd} />
                        </div>
                    )}

                    {restPrimary.length > 0 && (
                        <div className="mt-7 border-t border-line pt-5">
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

                    <MoreButton
                        remaining={primaryRemaining}
                        onClick={() => setMorePrimary((count) => count + STEP)}
                    />
                </section>
            )}

            {/* Ad between primary results and related coverage when primary list is short. */}
            {lead && trio.length > 0 && primary.length <= 4 && searchAd && (
                <div className="border-y border-line py-5">
                    <Ad ad={searchAd} />
                </div>
            )}

            {/* RELATED / SUGGESTED STORIES */}
            {trio.length > 0 && (
                <section aria-label={copy.secondary.title} className="pt-2">
                    <SectionHead title={copy.secondary.title} description={copy.secondary.description} />

                    <div className="grid gap-x-8 gap-y-8 md:grid-cols-12">
                        <div className={trio.length > 1 ? 'md:col-span-6' : 'md:col-span-12'}>
                            <SearchResultCard result={trio[0]} terms={view.terms} variant="feature" />
                        </div>

                        {trio.slice(1).map((result) => (
                            <div
                                key={keyOf(result.item)}
                                className={`md:border-l md:border-line md:pl-6 ${trio.length === 2 ? 'md:col-span-6' : 'md:col-span-3'
                                    }`}
                            >
                                <SearchResultCard result={result} terms={view.terms} variant="compact" />
                            </div>
                        ))}
                    </div>

                    {/* Second ad slot only when a separate active ad is available. */}
                    {searchAd && (
                        <div className="my-8 border-y border-line py-5 sm:my-9">
                            <Ad ad={searchAd} />
                        </div>
                    )}

                    {restSecondary.length > 0 && (
                        <div className="mt-7 border-t border-line pt-5">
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

                    <MoreButton
                        remaining={secondaryRemaining}
                        onClick={() => setMoreSecondary((count) => count + STEP)}
                    />
                </section>
            )}

            {/* EMPTY RESULTS */}
            {!lead && !trio.length && (
                <div className="rounded-xl border border-line bg-white px-5 py-14 text-center">
                    <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-fog">
                        <TrendingUp size={20} className="text-steel" />
                    </div>
                    <h2 className="font-serif text-xl font-bold text-ink">No stories found</h2>
                    <p className="mt-2 text-sm text-steel">
                        Try another topic or choose a section above to discover more stories.
                    </p>
                </div>
            )}
        </div>
    );
}
