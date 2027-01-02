import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import Ad from '../common/Ad';
import NewsCard from '../common/NewsCard';
import SectionHead from '../common/SectionHead';
import ReaderPoll from './ReaderPoll';
import { FALLBACK_IMAGE } from '../../../data/sample';

export default function Sidebar({ items = [], mostRead = [] }) {
  const popular = (
    mostRead.length ? mostRead : [...items].sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
  ).slice(0, 5);

  return (
    <aside className="flex min-w-0 flex-col gap-8 self-stretch">
      <section aria-label="Most read">
        <SectionHead title="Most read" compact />
        <ol>
          {popular.map((a, i) => (
            <li key={a.id || a.slug} className="border-b border-line last:border-b-0">
              <Link to={'/news/' + a.slug} className="group flex items-start gap-3 py-3.5">
                <span className="w-6 shrink-0 font-serif text-3xl font-bold leading-none text-slate-300">
                  {i + 1}
                </span>
                <span className="line-clamp-3 min-w-0 flex-1 font-serif text-[15px] font-semibold leading-snug text-ink group-hover:underline">
                  {a.title}
                </span>
                <img
                  src={a.featured_image || FALLBACK_IMAGE}
                  alt=""
                  loading="lazy"
                  className="h-16 w-[72px] shrink-0 rounded-sm object-cover"
                />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <Ad placement="sidebar_rectangle" />
      <ReaderPoll />

      <section aria-label="Just in">
        <SectionHead title="Just in" compact />
        {items.slice(0, 6).map((a) => (
          <NewsCard key={a.id || a.slug} item={a} variant="text" />
        ))}
      </section>

      <section className="border-t border-line pt-5">
        <h2 className="font-serif text-lg font-bold text-ink">Have a story for us?</h2>
        <a
          href="mailto:news@24journalism.com"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-signal"
        >
          <Mail size={16} />
          news@24journalism.com
        </a>
      </section>

      {/* Stays on screen while the main column keeps going */}
      <div className="xl:sticky xl:top-24">
        <Ad placement="sidebar_rectangle" />
      </div>
    </aside>
  );
}