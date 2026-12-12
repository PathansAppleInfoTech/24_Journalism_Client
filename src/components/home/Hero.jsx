import NewsCard from '../common/NewsCard';

export default function Hero({ lead, side = [] }) {
  if (!lead) return null;

  const [feature, ...rest] = side.filter(Boolean);
  const headlines = rest.slice(0, 3);
  const hasSide = Boolean(feature || headlines.length);

  return (
    <section aria-label="Top stories" className="grid gap-x-10 gap-y-9 lg:grid-cols-12">
      <div className={hasSide ? 'min-w-0 lg:col-span-7' : 'min-w-0 lg:col-span-12'}>
        <NewsCard item={lead} variant="lead" large />
      </div>

      {hasSide && (
        <div className="grid min-w-0 content-start gap-7 lg:col-span-5 lg:border-l lg:border-line lg:pl-9">
          {feature && <NewsCard item={feature} variant="media" />}

          {headlines.length > 0 && (
            <div className="border-t border-line pt-4">
              {headlines.map((article) => (
                <NewsCard
                  key={article.id || article.slug}
                  item={article}
                  variant="text"
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}