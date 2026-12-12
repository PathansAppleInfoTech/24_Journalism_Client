import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import CategorySection from '../home/CategorySection';

export default function RelatedStories({ current, items = [], exclude }) {
  const others = items.filter(
    (article) => article.slug !== current.slug && article.slug !== exclude,
  );

  if (!others.length) return null;

  // Next story after this one in the feed, wrapping to the first
  const index = items.findIndex((article) => article.slug === current.slug);
  const nextStory =
    items
      .slice(index + 1)
      .find((article) => article.slug !== current.slug && article.slug !== exclude) ||
    others[0];

  const category = (current.category || '').toLowerCase();
  const sameCategory = others
    .filter(
      (article) =>
        article.slug !== nextStory?.slug &&
        (article.category || '').toLowerCase() === category,
    )
    .slice(0, 3);

  const used = new Set([nextStory, ...sameCategory].filter(Boolean).map((a) => a.slug));
  const latest = others.filter((article) => !used.has(article.slug)).slice(0, 4);

  return (
    <div className="space-y-14 border-t border-line pt-12">
      {/* UP NEXT */}
      {nextStory && (
        <section aria-label="Up next">
          <SectionHead title="Up next" />
          <NewsCard item={nextStory} variant="overlay" />
        </section>
      )}

      {/* MORE FROM THE SAME CATEGORY */}
      {sameCategory.length > 0 && (
        <CategorySection
          title={current.category || 'News'}
          items={sameCategory}
          layout="trio"
        />
      )}

      {/* LATEST STORIES */}
      {latest.length > 0 && (
        <section aria-label="Latest stories">
          <SectionHead title="Latest stories" to="/" linkText="Go to homepage" />

          <div className="grid gap-x-10 gap-y-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <NewsCard item={latest[0]} variant="media" />
            </div>

            {latest.length > 1 && (
              <div className="md:col-span-7 md:border-l md:border-line md:pl-9">
                {latest.slice(1).map((article) => (
                  <NewsCard
                    key={article.id || article.slug}
                    item={article}
                    variant="row"
                    large
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}