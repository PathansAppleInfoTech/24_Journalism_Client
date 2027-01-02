import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';

const key = (a) => a.id || a.slug;

const Grid = ({ items }) =>
  items.length > 0 && (
    <div className="mt-6 grid gap-x-8 border-t border-line pt-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
      {items.map((a) => (
        <NewsCard key={key(a)} item={a} variant="text" />
      ))}
    </div>
  );

// The layout adapts to the story count, so there are no empty columns.
export default function CategorySection({ title, items = [], layout = 'split', reverse = false }) {
  if (!items.length) return null;

  const [lead, ...rest] = items;
  const count = items.length;
  let body;

  if (count === 1) {
    body = <NewsCard item={lead} variant="overlay" />;
  } else if (count === 2) {
    body = (
      <div className="grid gap-7 sm:grid-cols-2">
        {items.map((a) => (
          <NewsCard key={key(a)} item={a} variant="media" />
        ))}
      </div>
    );
  } else if (layout === 'split' && count >= 4) {
    body = (
      <div className="grid gap-8 md:grid-cols-12">
        <div className={`min-w-0 md:col-span-7 ${reverse ? 'md:order-2' : ''}`}>
          <NewsCard item={lead} variant="lead" />
        </div>
        <div className="min-w-0 md:col-span-5">
          {rest.slice(0, 4).map((a) => (
            <NewsCard key={key(a)} item={a} variant="text" />
          ))}
        </div>
      </div>
    );
  } else if (layout === 'banner') {
    body = (
      <>
        <NewsCard item={lead} variant="overlay" />
        <Grid items={rest.slice(0, 4)} />
      </>
    );
  } else {
    body = (
      <>
        <div className="grid gap-6 sm:grid-cols-3">
          {items.slice(0, 3).map((a) => (
            <NewsCard key={key(a)} item={a} variant="compact" />
          ))}
        </div>
        <Grid items={items.slice(3, 7)} />
      </>
    );
  }

  return (
    <section aria-label={`${title} news`}>
      <SectionHead
        title={title}
        to={'/?category=' + encodeURIComponent(title.toLowerCase())}
        linkText={`More About ${title}`}
      />
      {body}
    </section>
  );
}