import { useState } from 'react';
import { Link } from 'react-router-dom';

import { FALLBACK_IMAGE } from '../../../data/sample';
import { timeAgo } from '../../../utils/format';
import usePublicCategories from '../../../hooks/usePublicCategories';

// API configuration
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || '/api'
).replace(/\/+$/, '');

const API_ORIGIN = API_BASE_URL.replace(/\/api$/i, '');

// Resolve database image paths using the API server URL
const getImageUrl = (imageUrl) => {
  if (!imageUrl) return FALLBACK_IMAGE;

  // Keep external, data and blob URLs unchanged
  if (/^(https?:)?\/\//i.test(imageUrl) ||
      /^(data:|blob:)/i.test(imageUrl)) {
    return imageUrl;
  }

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

const INFO = [
  { label: 'About us', path: '/about' },
  { label: 'Contact us', path: '/contact' },
  { label: 'Privacy policy', path: '/privacy-policy' },
  { label: 'Terms and conditions', path: '/terms-and-conditions' },
  { label: 'Editorial policy', path: '/editorial-policy' },
  { label: 'Disclaimer', path: '/disclaimer' },
];

const linkClass =
  'group flex w-fit items-center py-1.5 text-[13px] font-normal text-slate-400 transition-colors duration-200 hover:!text-white';

const headingClass =
  'mb-5 text-[13px] font-medium uppercase tracking-[0.12em] !text-white';

export default function Footer({ items = [] }) {
  const [logoOk, setLogoOk] = useState(true);

  const { categories = [] } = usePublicCategories();

  const latest = items.slice(0, 3);
  const footerCategories = categories.slice(0, 6);

  return (
    <footer className="relative mt-20 overflow-hidden rounded-t-2xl bg-[#08142a] text-slate-400 sm:rounded-t-3xl">
      <div className="h-[3px] w-full bg-gradient-to-r from-signal via-red-400 to-transparent" />

      <div className="wrap grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-12 lg:gap-10 lg:py-16">
        {/* BRAND */}
        <div className="md:col-span-2 lg:col-span-4">
          <Link
            to="/"
            aria-label="24 Journalism home"
            className="inline-flex items-center rounded-lg bg-white px-4 py-3"
          >
            {logoOk ? (
              <img
                src="/logo.webp"
                alt="24 Journalism"
                onError={() => setLogoOk(false)}
                className="h-10 w-auto object-contain"
              />
            ) : (
              <span className="flex items-center gap-2 font-serif text-2xl font-medium tracking-tight text-ink">
                <span className="bg-signal px-2 py-1 text-white">
                  24
                </span>
                Journalism
              </span>
            )}
          </Link>

          <p className="max-w-sm pt-5 text-[14px] font-normal leading-[1.9] text-slate-400">
            Independent perspectives. Timely reporting. Bringing you the
            stories that matter, from Kerala to the wider world.
          </p>
        </div>

        {/* DYNAMIC CATEGORIES */}
        <div className="lg:col-span-2">
          <h4 className={headingClass}>Explore</h4>

          <div className="flex flex-col items-start">
            <Link to="/" className={linkClass}>
              Home
            </Link>

            {footerCategories.map((category) => (
              <Link
                key={category.id || category.slug}
                to={'/?category=' + encodeURIComponent(category.slug)}
                className={linkClass}
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>

        {/* INFORMATION */}
        <div className="lg:col-span-2">
          <h4 className={headingClass}>Information</h4>

          <div className="flex flex-col items-start">
            {INFO.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={linkClass}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* LATEST NEWS FROM DATABASE */}
        <div className="md:col-span-2 lg:col-span-4">
          <div className="mb-5 flex items-center justify-between">
            <h4 className={`${headingClass} mb-0`}>
              Latest News
            </h4>

            <Link
              to="/"
              className="text-[12px] text-slate-400 transition-colors hover:!text-white"
            >
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {latest.length > 0 ? (
              latest.map((article) => (
                <Link
                  key={article.id || article.slug}
                  to={'/news/' + article.slug}
                  className="group flex items-center gap-4 rounded-lg py-2 transition-colors hover:bg-white/[0.04]"
                >
                  <img
                    src={getImageUrl(article.featured_image)}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="size-[72px] shrink-0 rounded-md object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-medium text-red-400">
                      {article.category || 'News'}
                    </span>

                    <h5 className="mt-1 line-clamp-2 font-serif text-[15px] font-medium leading-snug text-white transition-colors group-hover:text-red-300">
                      {article.title}
                    </h5>

                    <time
                      dateTime={article.published_at || ''}
                      className="mt-1.5 block text-[11px] text-slate-500"
                    >
                      {timeAgo(article.published_at)}
                    </time>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-[13px] text-slate-500">
                Latest stories will appear here.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left">
          <p className="text-[12px] leading-relaxed text-slate-500">
            © {new Date().getFullYear()} 24 Journalism. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-2 text-[12px] text-slate-500">
            <span>Powered by</span>

            <a
              href="https://pathansapple.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-300 transition-colors hover:!text-white"
            >
              Pathans Apple Info Tech
            </a>
          </div>

          <button
            type="button"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: 'smooth',
              })
            }
            className="rounded-full px-3 py-1.5 text-[12px] text-slate-400 transition-colors hover:bg-white/10 hover:!text-white"
          >
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}