import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';

// layout: 'split' | 'trio' | 'banner'
export default function CategorySection({
  title,
  items = [],
  layout = 'split',
  reverse = false,
}) {
  if (!items.length) return null;

  const [lead, ...rest] = items;
  const url = '/?category=' + encodeURIComponent(title.toLowerCase());

  return (
    <section aria-label={`${title} news`}>
      <SectionHead title={title} to={url} linkText={`More About ${title}`} />

      {/* BANNER: cinematic lead, three text columns under it */}
      {layout === 'banner' && (
        <>
          <NewsCard item={lead} variant="overlay" />

          {rest.length > 0 && (
            <div className="mt-6 grid gap-x-8 sm:grid-cols-3 sm:divide-x sm:divide-line">
              {rest.slice(0, 3).map((article, index) => (
                <div
                  key={article.id || article.slug}
                  className={index > 0 ? 'sm:pl-8' : ''}
                >
                  <NewsCard item={article} variant="text" />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TRIO: wide lead plus two narrow columns */}
      {layout === 'trio' && (
        <div className="grid gap-x-8 gap-y-8 md:grid-cols-12">
          <div className={rest.length ? 'md:col-span-6' : 'md:col-span-12'}>
            <NewsCard item={lead} variant="lead" />
          </div>

          {rest.slice(0, 2).map((article, _, side) => (
            <div
              key={article.id || article.slug}
              className={`md:border-l md:border-line md:pl-6 ${
                side.length === 1 ? 'md:col-span-6' : 'md:col-span-3'
              }`}
            >
              <NewsCard item={article} variant="compact" />
            </div>
          ))}
        </div>
      )}

      {/* SPLIT: lead beside a headline list (can be mirrored) */}
      {layout === 'split' && (
        <div className="grid gap-x-9 gap-y-8 md:grid-cols-12">
          <div
            className={`min-w-0 ${rest.length ? 'md:col-span-7' : 'md:col-span-12'} ${
              reverse ? 'md:order-2' : ''
            }`}
          >
            <NewsCard item={lead} variant="lead" />
          </div>

          {rest.length > 0 && (
            <div
              className={`min-w-0 md:col-span-5 ${
                reverse
                  ? 'md:order-1 md:border-r md:border-line md:pr-8'
                  : 'md:border-l md:border-line md:pl-8'
              }`}
            >
              {rest.slice(0, 4).map((article, index) => (
                <NewsCard
                  key={article.id || article.slug}
                  item={article}
                  variant={index < 2 ? 'row' : 'text'}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}