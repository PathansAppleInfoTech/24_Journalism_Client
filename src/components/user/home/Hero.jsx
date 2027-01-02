import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import BreakingNews from './BreakingNews';

function Column({ title, items, className }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <SectionHead title={title} compact />
      {items.map((a) => (
        <NewsCard key={a.id || a.slug} item={a} variant="text" />
      ))}
    </div>
  );
}

// Newspaper front page: latest | spotlight | more stories
export default function Hero({ top = [], latest = [], more = [] }) {
  return (
    <section aria-label="Top stories" className="grid gap-7 md:grid-cols-2 xl:grid-cols-12">
      <div className="min-w-0 md:col-span-2 xl:order-2 xl:col-span-6 xl:border-x xl:border-line xl:px-7">
        <BreakingNews items={top} />
      </div>
      <Column title="Latest news" items={latest} className="xl:order-1 xl:col-span-3" />
      <Column title="More top stories" items={more} className="xl:order-3 xl:col-span-3" />
    </section>
  );
}