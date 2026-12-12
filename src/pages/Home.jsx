import { useSearchParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import StoryStrip from '../components/home/StoryStrip';
import Hero from '../components/home/Hero';
import BreakingNews from '../components/home/BreakingNews';
import LatestFeed from '../components/home/LatestFeed';
import CategorySection from '../components/home/CategorySection';
import Sidebar from '../components/home/Sidebar';
import SearchResults from '../components/search/SearchResults';
import Ad from '../components/common/Ad';
import { CATEGORIES } from '../data/categories';
import useArticles from '../hooks/useArticles';
import { ADVERTISEMENTS } from '../data/sample';

const isBreaking = (article) =>
  article?.is_breaking === true || article?.isBreaking === true || article?.breaking === true;

const keyOf = (article) => article.id || article.slug;

// Section layouts rotate so no two neighbours look the same
const SECTION_LAYOUTS = [
  { layout: 'split', reverse: false },
  { layout: 'trio', reverse: false },
  { layout: 'banner', reverse: false },
  { layout: 'split', reverse: true },
];

const bannerAd = ADVERTISEMENTS.find((ad) => ad.placement === 'homepage_banner');

export default function Home() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';

  // All articles: search and category matching happen in SearchResults
  const { items = [], loading } = useArticles();

  const filtered = Boolean(q || category);
  const breakingItems = items.filter(isBreaking);
  const regularItems = items.filter((article) => !isBreaking(article));
  const editorialItems = regularItems.length ? regularItems : items;

  // Front page: 1 lead + 4 supporting, then the live feed
  const heroItems = editorialItems.slice(0, 5);
  const feedItems = editorialItems.slice(5);
  const heroKeys = new Set(heroItems.map(keyOf));

  // Category sections skip stories already shown in the hero
  const sections = CATEGORIES.map((name) => ({
    name,
    items: items.filter(
      (article) =>
        (article.category || '').toLowerCase() === name.toLowerCase() &&
        !heroKeys.has(keyOf(article)),
    ),
  })).filter((section) => section.items.length > 0);

  const mostRead = [...items]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 5);

  return (
    <Layout tickerItems={items}>
      <div className="wrap py-6 lg:py-9">
        {filtered ? (
          /* SEARCH / CATEGORY: always shows matching or related stories */
          <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
            <main className="min-w-0">
              <SearchResults
                items={items}
                loading={loading}
                q={q}
                category={category}
              />
            </main>

            <Sidebar items={items} mostRead={mostRead} />
          </div>
        ) : (
          <>
            {/* FRONT PAGE */}
            <div className="space-y-8 lg:space-y-10">
              {breakingItems.length > 0 && <BreakingNews items={breakingItems} />}

              <StoryStrip />

              {heroItems.length > 0 && (
                <Hero lead={heroItems[0]} side={heroItems.slice(1)} />
              )}
            </div>

            {loading && !items.length && (
              <p className="py-10 text-center text-sm text-steel">Loading the latest news…</p>
            )}

            <Ad ad={bannerAd} className="mt-12" />

            {/* FEED + SECTIONS + STICKY SIDEBAR */}
            <div className="mt-12 grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
              <main className="min-w-0 space-y-14">
                <LatestFeed items={feedItems} pool={items} />

                {sections.map((section, index) => {
                  const preset = SECTION_LAYOUTS[index % SECTION_LAYOUTS.length];

                  return (
                    <div key={section.name} className="space-y-14">
                      <CategorySection
                        title={section.name}
                        items={section.items}
                        layout={preset.layout}
                        reverse={preset.reverse}
                      />

                      {(index + 1) % 2 === 0 && index !== sections.length - 1 && (
                        <Ad ad={bannerAd} />
                      )}
                    </div>
                  );
                })}
              </main>

              <Sidebar items={items} mostRead={mostRead} />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}