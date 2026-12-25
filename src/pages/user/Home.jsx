import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import Layout from '../../components/user/layout/Layout';
import StoryStrip from '../../components/user/home/StoryStrip';
import Hero from '../../components/user/home/Hero';
import BreakingNews from '../../components/user/home/BreakingNews';
import LatestFeed from '../../components/user/home/LatestFeed';
import CategorySection from '../../components/user/home/CategorySection';
import Sidebar from '../../components/user/home/Sidebar';
import SearchResults from '../../components/user/search/SearchResults';
import Ad from '../../components/user/common/Ad';

import useArticles from '../../hooks/useArticles';
import usePublicCategories from '../../hooks/usePublicCategories';

// API configuration
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');

const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');

// Resolve backend image paths
const getImageUrl = (imageUrl) => {
  if (!imageUrl) return imageUrl;

  // Preserve external, data and blob URLs
  if (
    /^(https?:)?\/\//i.test(imageUrl) ||
    /^(data:|blob:)/i.test(imageUrl)
  ) {
    return imageUrl;
  }

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

const isBreaking = (article) =>
  article?.is_breaking === true ||
  article?.isBreaking === true ||
  article?.breaking === true;

const keyOf = (article) => article.id || article.slug;

// Keep the existing rotating section layouts.
const SECTION_LAYOUTS = [
  { layout: 'split', reverse: false },
  { layout: 'trio', reverse: false },
  { layout: 'banner', reverse: false },
  { layout: 'split', reverse: true },
];

export default function Home() {
  const [params] = useSearchParams();

  const q = params.get('q') || '';
  const category = params.get('category') || '';

  // Live published articles.
  const {
    items = [],
    loading,
    error,
  } = useArticles();

  // Live active categories from the backend.
  const {
    categories = [],
    loading: categoriesLoading,
  } = usePublicCategories();

  // Resolve all article image URLs using the backend API domain.
  const resolvedItems = useMemo(() => {
    return items.map((article) => ({
      ...article,

      featured_image: getImageUrl(article.featured_image),
      featured_image_thumb: getImageUrl(
        article.featured_image_thumb
      ),

      // Support additional image field names if supplied.
      image_url: getImageUrl(article.image_url),
      image_thumb_url: getImageUrl(article.image_thumb_url),
    }));
  }, [items]);

  const filtered = Boolean(q || category);

  const breakingItems = resolvedItems.filter(isBreaking);

  const regularItems = resolvedItems.filter(
    (article) => !isBreaking(article)
  );

  const editorialItems = regularItems.length
    ? regularItems
    : resolvedItems;

  // Main hero section.
  const heroItems = editorialItems.slice(0, 5);
  const feedItems = editorialItems.slice(5);

  const heroKeys = new Set(
    heroItems.map(keyOf)
  );

  // Dynamic category sections.
  const sections = categories
    .map((categoryItem) => {
      const sectionItems = resolvedItems.filter((article) => {
        const articleSlug = (
          article.category_slug || ''
        ).toLowerCase();

        const articleName = (
          article.category || ''
        ).toLowerCase();

        return (
          articleSlug === categoryItem.slug.toLowerCase() ||
          (
            !articleSlug &&
            articleName === categoryItem.name.toLowerCase()
          )
        ) && !heroKeys.has(keyOf(article));
      });

      return {
        name: categoryItem.name,
        slug: categoryItem.slug,
        items: sectionItems,
      };
    })
    .filter((section) => section.items.length > 0);

  // Most read.
  const mostRead = [...resolvedItems]
    .sort(
      (a, b) =>
        Number(b.views || 0) - Number(a.views || 0)
    )
    .slice(0, 5);


  return (
    <Layout tickerItems={resolvedItems}>
      <div className="wrap py-6 lg:py-9">
        {filtered ? (
          <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
            <main className="min-w-0">
              <SearchResults
                items={resolvedItems}
                loading={loading}
                q={q}
                category={category}
              />
            </main>

            <Sidebar
              items={resolvedItems}
              mostRead={mostRead}
            />
          </div>
        ) : (
          <>
            {/* FRONT PAGE */}
            <div className="space-y-8 lg:space-y-10">
              {breakingItems.length > 0 && (
                <BreakingNews items={breakingItems} />
              )}

              <StoryStrip />

              {heroItems.length > 0 && (
                <Hero
                  lead={heroItems[0]}
                  side={heroItems.slice(1)}
                />
              )}
            </div>

            {loading && !resolvedItems.length && (
              <p className="py-10 text-center text-sm text-steel">
                Loading the latest news…
              </p>
            )}

            {!loading && error && !resolvedItems.length && (
              <p className="py-10 text-center text-sm text-red-600">
                {error}
              </p>
            )}

            {!loading && !error && !resolvedItems.length && (
              <p className="py-10 text-center text-sm text-steel">
                No published stories are available yet.
              </p>
            )}

            {/* LIVE HOMEPAGE AD */}
            <Ad
              placement="homepage_banner"
              className="mt-12"
            />

            {/* FEED + CATEGORY SECTIONS + SIDEBAR */}
            <div className="mt-12 grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">
              <main className="min-w-0 space-y-14">
                <LatestFeed
                  items={feedItems}
                  pool={resolvedItems}
                />

                {!categoriesLoading &&
                  sections.map((section, index) => {
                    const preset =
                      SECTION_LAYOUTS[
                        index % SECTION_LAYOUTS.length
                      ];

                    return (
                      <div
                        key={section.slug || section.name}
                        className="space-y-14"
                      >
                        <CategorySection
                          title={section.name}
                          items={section.items}
                          layout={preset.layout}
                          reverse={preset.reverse}
                        />

                        {(index + 1) % 2 === 0 &&
                          index !== sections.length - 1 && (
                            <Ad placement="homepage_banner" />
                          )}
                      </div>
                    );
                  })}
              </main>

              <Sidebar
                items={resolvedItems}
                mostRead={mostRead}
              />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}