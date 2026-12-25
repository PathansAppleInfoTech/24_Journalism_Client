import { Link } from 'react-router-dom';
import { Mail, Eye } from 'lucide-react';

import Ad from '../common/Ad';
import SectionHead from '../common/SectionHead';
import ReaderPoll from './ReaderPoll';

import { FALLBACK_IMAGE } from '../../../data/sample';
function getSidebarHeadlineFontSize(title) {
  const text = String(title || '').trim().normalize('NFC');

  let length;

  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter('ml', {
      granularity: 'grapheme',
    });

    length = Array.from(segmenter.segment(text)).length;
  } else {
    length = Array.from(text.replace(/\p{M}/gu, '')).length;
  }

  if (length > 100) return '14px';
  if (length > 80) return '14.5px';
  if (length > 60) return '15px';
  if (length > 40) return '15.5px';

  return '16px';
}

export default function Sidebar({
  items = [],
  mostRead = [],
}) {
  const popular = (
    mostRead.length
      ? mostRead
      : [...items].sort(
        (a, b) =>
          Number(b.views || 0) -
          Number(a.views || 0)
      )
  ).slice(0, 5);

  return (
    <aside className="no-scrollbar grid content-start gap-10 xl:sticky xl:top-24 xl:max-h-[calc(100vh-112px)] xl:self-start xl:overflow-y-auto">
      {/* MOST READ */}
      <section aria-label="Most read">
        <SectionHead
          title="Most read"
          compact
        />

        <ol>
          {popular.map((article, index) => (
            <li
              key={article.id || article.slug}
              className="border-b border-line last:border-b-0"
            >
              <Link
                to={'/news/' + article.slug}
                className="group flex items-start gap-3.5 py-4 first:pt-4"
              >
                <span className="w-7 shrink-0 font-serif text-3xl font-bold leading-none text-slate-300 transition-colors group-hover:text-signal">
                  {index + 1}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-bold capitalize text-signal">
                    {article.category || 'News'}
                  </span>

                  <span
                    style={{
                      fontSize: getSidebarHeadlineFontSize(article.title),
                    }}
                    className="mt-1 block font-serif font-semibold leading-[1.4] text-ink decoration-1 underline-offset-4 group-hover:underline"
                  >
                    {article.title}
                  </span>

                  <span className="mt-1.5 flex items-center gap-1 text-[11px] text-steel">
                    <Eye size={12} />
                    {Number(
                      article.views || 0
                    ).toLocaleString('en-IN')} views
                  </span>
                </span>

                <img
                  src={
                    article.featured_image ||
                    FALLBACK_IMAGE
                  }
                  alt=""
                  loading="lazy"
                  className="h-16 w-[72px] shrink-0 rounded-sm object-cover"
                />
              </Link>
            </li>
          ))}

          {!popular.length && (
            <li className="py-6 text-sm text-steel">
              Popular stories will appear here.
            </li>
          )}
        </ol>
      </section>

      {/* LIVE READER POLL */}
      <ReaderPoll />

      {/* LIVE SIDEBAR AD */}
      <Ad placement="sidebar_rectangle" />

      {/* NEWSROOM TIP */}
      <section className="border-t border-line pt-5">
        <h2 className="font-serif text-lg font-bold text-ink">
          Have a story for us?
        </h2>

        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          Send news tips, photos or documents straight to the newsroom.
        </p>

        <a
          href="mailto:news@24journalism.com"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-signal transition-colors hover:text-ink"
        >
          <Mail size={16} />
          news@24journalism.com
        </a>
      </section>
    </aside>
  );
}