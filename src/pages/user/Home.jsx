import { Fragment, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import Layout from '../../components/user/layout/Layout';
import StoryStrip from '../../components/user/home/StoryStrip';
import Hero from '../../components/user/home/Hero';
import LatestFeed from '../../components/user/home/LatestFeed';
import CategorySection from '../../components/user/home/CategorySection';
import Sidebar from '../../components/user/home/Sidebar';
import SearchResults from '../../components/user/search/SearchResults';
import Ad from '../../components/user/common/Ad';
import useArticles from '../../hooks/useArticles';
import usePublicCategories from '../../hooks/usePublicCategories';

const API_ORIGIN = (import.meta.env.VITE_API_URL || '/api')
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const getImageUrl = (url) => {
  if (!url || /^((https?:)?\/\/|data:|blob:)/i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? url : `/${url}`}`;
};

const flag = (value) => [true, 1, '1', 'true'].includes(value);
const keyOf = (a) => a.id || a.slug;

const badgeOf = (a) => {
  if ([a.is_breaking, a.isBreaking, a.breaking].some(flag)) return 'Breaking';
  if ([a.is_featured, a.isFeatured, a.featured].some(flag)) return 'Featured';
  return '';
};

const LAYOUTS = ['split', 'trio', 'banner', 'split'];

export default function Home() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const { items = [], loading, error } = useArticles();
  const { categories = [], loading: categoriesLoading } = usePublicCategories();

  // Newest first, with one resolved image field for every component.
  const all = useMemo(
    () =>
      items
        .map((a) => ({
          ...a,
          badge: badgeOf(a),
          featured_image: getImageUrl(
            a.featured_image || a.image_url || a.featured_image_thumb || a.image_thumb_url
          ),
        }))
        .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0)),
    [items]
  );

  // Breaking first, then featured, then latest.
  const priority = [
    ...all.filter((a) => a.badge === 'Breaking'),
    ...all.filter((a) => a.badge === 'Featured'),
  ];
  const top = [...priority, ...all.filter((a) => !a.badge)].slice(0, priority.length >= 5 ? 5 : 4);

  // Prefer unused stories; repeat only when there are too few to fill a column.
  const used = new Set(top.map(keyOf));
  const take = (count) => {
    const list = [
      ...all.filter((a) => !used.has(keyOf(a))),
      ...all.filter((a) => used.has(keyOf(a))),
    ].slice(0, count);
    list.forEach((a) => used.add(keyOf(a)));
    return list;
  };
  const latest = take(6);
  const more = take(6);

  const sections = categories
    .map((c) => {
      const matches = all.filter((a) => {
        const slug = (a.category_slug || '').toLowerCase();
        return slug
          ? slug === c.slug.toLowerCase()
          : (a.category || '').toLowerCase() === c.name.toLowerCase();
      });
      // Stories already shown at the top go last, so sections stay full.
      const topKeys = new Set(top.map(keyOf));
      matches.sort((a, b) => topKeys.has(keyOf(a)) - topKeys.has(keyOf(b)));
      return { name: c.name, slug: c.slug, items: matches };
    })
    .filter((s) => s.items.length);

  const mostRead = [...all]
    .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
    .slice(0, 5);

  const sidebar = <Sidebar items={all} mostRead={mostRead} />;
  const columns = 'grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_340px]';

  return (
    <Layout tickerItems={all}>
      <div className="wrap py-5 lg:py-7">
        {q || category ? (
          <div className={columns}>
            <main className="min-w-0">
              <SearchResults items={all} loading={loading} q={q} category={category} />
            </main>
            {sidebar}
          </div>
        ) : (
          <>
            <div className="space-y-6">
              <StoryStrip />
              {all.length > 0 && <Hero top={top} latest={latest} more={more} />}
            </div>

            {!all.length && (
              <p className={`py-10 text-center text-sm ${error ? 'text-red-600' : 'text-steel'}`}>
                {loading ? 'Loading the latest news…' : error || 'No published stories are available yet.'}
              </p>
            )}

            <Ad placement="homepage_banner" className="mt-8" />

            <div className={`mt-8 ${columns}`}>
              <main className="min-w-0 space-y-10">
                <LatestFeed items={all} />

                {!categoriesLoading &&
                  sections.map((s, i) => (
                    <Fragment key={s.slug || s.name}>
                      <CategorySection
                        title={s.name}
                        items={s.items}
                        layout={LAYOUTS[i % LAYOUTS.length]}
                        reverse={i % LAYOUTS.length === 3}
                      />
                      {(i % 2 === 1 || sections.length === 1) && <Ad placement="homepage_banner" />}
                    </Fragment>
                  ))}
              </main>
              {sidebar}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}