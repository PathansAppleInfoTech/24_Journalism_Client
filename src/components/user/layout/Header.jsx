import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, Menu, ChevronDown, ArrowUpRight, History, Clock3 } from 'lucide-react';
import usePublicCategories from '../../../hooks/usePublicCategories';

const DESKTOP_CATEGORY_COUNT = 9;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const RECENT_SEARCH_KEY = '24j:recent-searches';
const MAX_RECENT_SEARCHES = 6;

function readRecentSearches() {
  try {
    if (typeof window === 'undefined') return [];
    const stored = JSON.parse(window.localStorage.getItem(RECENT_SEARCH_KEY));
    return Array.isArray(stored)
      ? stored.filter((item) => typeof item === 'string' && item.trim()).slice(0, MAX_RECENT_SEARCHES)
      : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(searches) {
  try {
    window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(searches));
  } catch {
    // Storage can be unavailable in private browsing or restricted contexts.
  }
}

function rememberSearch(term) {
  const query = term.trim();
  if (query.length < 2) return readRecentSearches();

  const next = [
    query,
    ...readRecentSearches().filter(
      (item) => item.toLowerCase() !== query.toLowerCase()
    ),
  ].slice(0, MAX_RECENT_SEARCHES);

  writeRecentSearches(next);
  return next;
}

/**
 * Keeps an element mounted while its exit animation plays.
 * mounted -> render it, visible -> apply the "open" classes.
 */
function usePresence(open, duration = 300) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer;

    if (open) {
      setMounted(true);
      timer = setTimeout(() => setVisible(true), 20);
    } else {
      setVisible(false);
      timer = setTimeout(() => setMounted(false), duration);
    }

    return () => clearTimeout(timer);
  }, [open, duration]);

  return { mounted, visible };
}

function SearchModal({ open, onClose }) {
  const [term, setTerm] = useState('');
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { mounted, visible } = usePresence(open, 250);

  useEffect(() => {
    if (!open) return undefined;

    setRecentSearches(readRecentSearches());

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // The presence hook mounts the modal after opening; focus once the input exists.
  useEffect(() => {
    if (open && mounted) inputRef.current?.focus();
  }, [open, mounted]);

  if (!mounted) return null;

  const searchFor = (value) => {
    const query = value.trim();

    if (!query) {
      inputRef.current?.focus();
      return;
    }

    const nextRecent = rememberSearch(query);
    setRecentSearches(nextRecent);
    setTerm(query);
    onClose();
    navigate('/?q=' + encodeURIComponent(query));
  };

  const submit = (event) => {
    event.preventDefault();
    searchFor(term);
  };

  const clearRecentSearches = () => {
    writeRecentSearches([]);
    setRecentSearches([]);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-navy/65 px-4 pb-8 pt-[10vh] backdrop-blur-sm transition-opacity duration-250 motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'
        }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-modal-title"
        style={{ transitionTimingFunction: EASE }}
        className={`w-full max-w-xl overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl transition-all duration-300 motion-reduce:transition-none ${visible ? 'translate-y-0 scale-100 opacity-100' : '-translate-y-3 scale-[0.97] opacity-0'
          }`}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-signal">
              24 Journalism
            </p>
            <h2 id="search-modal-title" className="mt-1 font-serif text-xl font-bold tracking-tight text-ink">
              Search the newsroom
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Find reports, topics and stories
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="grid size-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-fog hover:text-ink"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-fog px-4 py-2 transition-colors focus-within:border-ink/30 focus-within:bg-white">
            <Search size={19} className="shrink-0 text-slate-400" />

            <input
              ref={inputRef}
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="What are you looking for?"
              aria-label="Search news and topics"
              className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-sm text-ink outline-none ring-0 placeholder:text-slate-400 focus:border-0 focus:outline-none focus:ring-0"
            />

            {term && (
              <button
                type="button"
                onClick={() => setTerm('')}
                className="text-xs font-medium text-slate-500 transition-colors hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400">Press Enter to search</p>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold !text-white transition-colors hover:bg-signal"
            >
              <Search size={15} />
              Search
            </button>
          </div>
        </form>

        {/* RECENT SEARCHES LIVE IN THE HEADER MODAL */}
        {recentSearches.length > 0 && (
          <div className="border-t border-line bg-[#fafbfc] px-5 py-4 sm:px-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <History size={15} className="text-signal" />
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-ink">
                  Recent searches
                </h3>
              </div>

              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[11px] font-semibold text-slate-500 underline-offset-4 transition-colors hover:text-signal hover:underline"
              >
                Clear history
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {recentSearches.map((query) => (
                <button
                  key={query}
                  type="button"
                  onClick={() => searchFor(query)}
                  className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-xs font-medium text-ink-2 transition-all duration-200 hover:border-signal hover:text-ink"
                >
                  <Clock3 size={12} className="shrink-0 text-slate-400" />
                  <span className="max-w-[220px] truncate">{query}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  MOBILE MENU (animated drawer)                                      */
/* ------------------------------------------------------------------ */
function MobileMenu({ active, categories = [] }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const { mounted, visible } = usePresence(open, 420);

  const closeMenu = () => setOpen(false);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;

    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => closeButtonRef.current?.focus(), 60);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }

      // Keep keyboard focus inside the drawer.
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'a[href], button:not([disabled])'
        );
        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  // Staggered entrance for each row (capped so long lists don't feel slow)
  const stagger = (index) => ({
    transitionDelay: visible ? `${Math.min(140 + index * 28, 520)}ms` : '0ms',
    transitionTimingFunction: EASE,
  });

  const itemMotion = visible
    ? 'translate-x-0 opacity-100'
    : 'translate-x-6 opacity-0';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls="mobile-category-drawer"
        className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-navy px-4 text-[12px] font-semibold !text-white shadow-sm transition-all duration-200 hover:bg-signal active:scale-95"
      >
        <Menu size={17} />
        <span>Menu</span>
      </button>

      {mounted && (
        <div className="fixed inset-0 z-[90]">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeMenu}
            className={`absolute inset-0 size-full cursor-default bg-navy/55 backdrop-blur-sm transition-opacity duration-400 ease-out motion-reduce:transition-none ${visible ? 'opacity-100' : 'opacity-0'
              }`}
          />

          {/* Drawer */}
          <aside
            id="mobile-category-drawer"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-menu-title"
            style={{ transitionTimingFunction: EASE }}
            className={`absolute inset-y-0 right-0 z-10 flex h-dvh w-[min(88vw,420px)] max-w-full flex-col rounded-l-3xl bg-white shadow-2xl transition-transform duration-[420ms] motion-reduce:transition-none ${visible ? 'translate-x-0' : 'translate-x-full'
              }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-5">
              <div
                style={stagger(0)}
                className={`transition-all duration-500 motion-reduce:transition-none ${visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                  }`}
              >
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-signal">
                  24 Journalism
                </p>
                <h2 id="mobile-menu-title" className="mt-1 text-lg font-semibold text-ink">
                  Explore Categories
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                className="group grid size-10 shrink-0 place-items-center rounded-full bg-fog text-ink transition-all duration-300 hover:bg-navy hover:!text-white"
              >
                <X
                  size={19}
                  className="transition-transform duration-300 group-hover:rotate-90"
                />
              </button>
            </div>

            <nav
              aria-label="Mobile navigation"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
            >
              <div
                style={stagger(1)}
                className={`transition-all duration-500 motion-reduce:transition-none ${itemMotion}`}
              >
                <Link
                  to="/"
                  onClick={closeMenu}
                  aria-current={!active ? 'page' : undefined}
                  className={`mb-2 flex items-center rounded-xl px-4 py-3.5 text-sm font-semibold transition-colors ${!active
                    ? 'bg-navy !text-white'
                    : 'bg-fog text-ink hover:bg-slate-200'
                    }`}
                >
                  Home
                </Link>
              </div>

              <p
                style={stagger(2)}
                className={`mb-2 mt-5 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 transition-all duration-500 motion-reduce:transition-none ${itemMotion}`}
              >
                All categories
              </p>

              <div className="space-y-1">
                {categories.map((category, index) => {
                  const selected = active === category.slug.toLowerCase();

                  return (
                    <div
                      key={category}
                      style={stagger(index + 3)}
                      className={`transition-all duration-500 motion-reduce:transition-none ${itemMotion}`}
                    >
                      <Link
                        to={
                          '/?category=' +
                          encodeURIComponent(category.slug)
                        }
                        onClick={closeMenu}
                        aria-current={selected ? 'page' : undefined}
                        className={`group flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-[13px] transition-colors duration-200 ${selected
                          ? 'bg-navy !text-white shadow-sm'
                          : 'text-ink-2 hover:bg-fog hover:text-ink'
                          }`}
                      >
                        <span
                          className={`shrink-0 text-[10px] font-semibold tabular-nums ${selected ? 'text-white/60' : 'text-slate-400'
                            }`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">
                          {category.name}
                        </span>
                        <ArrowUpRight
                          size={14}
                          className={`shrink-0 transition-all duration-200 ${selected
                            ? 'opacity-70'
                            : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60'
                            }`}
                        />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </nav>

            <div className="shrink-0 border-t mb-15 border-line bg-[#fafbfc] px-5 py-4">
              <p className="text-center text-[10px] leading-relaxed text-slate-400">
                Independent perspectives. Timely reporting.
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  DESKTOP "MORE" DROPDOWN                                            */
/* ------------------------------------------------------------------ */
function MoreMenu({ active, categories = [] }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const { mounted, visible } = usePresence(open, 220);
  const extraCategories = categories.slice(
    DESKTOP_CATEGORY_COUNT
  );
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!extraCategories.length) return null;

  const extraCategoryIsActive = extraCategories.some(
    (category) =>
      active === category.slug.toLowerCase()
  );

  return (
    <div ref={wrapperRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        className={`relative ml-1 inline-flex items-center gap-1 rounded-full border px-3 py-2 text-[11px] font-semibold transition-all duration-200 ${open || extraCategoryIsActive
          ? 'border-navy bg-navy !text-white shadow-sm'
          : 'border-line text-ink-2 hover:border-navy/30 hover:bg-fog hover:text-ink'
          }`}
      >
        More
        <ChevronDown
          size={13}
          strokeWidth={2.5}
          className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {mounted && (
        <div
          style={{ transitionTimingFunction: EASE }}
          className={`absolute right-0 top-full z-50 mt-3 w-[min(540px,calc(100vw-2rem))] origin-top-right transition-all duration-[220ms] motion-reduce:transition-none ${visible
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-2 scale-[0.97] opacity-0'
            }`}
        >
          {/* Caret */}
          <span
            aria-hidden="true"
            className="absolute -top-1.5 right-7 size-3 rotate-45 border-l border-t border-line bg-white"
          />

          <div className="relative overflow-hidden rounded-2xl border border-line bg-white/95 shadow-[0_24px_60px_-24px_rgba(8,20,42,0.35)] backdrop-blur-xl">
            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-3 pt-5">
              <div className="flex items-center gap-2.5">
                <span className="h-4 w-[3px] rounded-full bg-signal" />
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
                  More Sections
                </p>
              </div>
              <span className="text-[11px] font-medium tabular-nums text-slate-400">
                {extraCategories.length} categories
              </span>
            </div>

            <div className="mx-6 h-px bg-gradient-to-r from-line via-line to-transparent" />

            {/* Links */}
            <nav
              aria-label="More categories"
              className="grid max-h-[min(54vh,420px)] grid-cols-2 gap-x-2 gap-y-0.5 overflow-y-auto p-3"
            >
              {extraCategories.map((category, index) => {
                const selected = active === category.slug.toLowerCase();
                return (
                  <div
                    key={category}
                    style={{
                      transitionDelay: visible ? `${60 + index * 22}ms` : '0ms',
                      transitionTimingFunction: EASE,
                    }}
                    className={`transition-all duration-300 motion-reduce:transition-none ${visible ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
                      }`}
                  >
                    <Link
                      key={category.id || category.slug}
                      to={
                        '/?category=' +
                        encodeURIComponent(category.slug)
                      }
                      onClick={() => setOpen(false)}
                      aria-current={selected ? 'page' : undefined}
                      className={`group relative flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors duration-200 ${selected
                        ? 'bg-fog text-signal'
                        : 'text-ink-2 hover:bg-fog hover:text-ink'
                        }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`size-1.5 shrink-0 rounded-full transition-all duration-200 ${selected
                            ? 'bg-signal'
                            : 'bg-slate-300 group-hover:scale-125 group-hover:bg-signal'
                            }`}
                        />
                        <span className="truncate">{category.name}</span>
                      </span>

                      <ArrowUpRight
                        size={14}
                        className={`shrink-0 transition-all duration-200 ${selected
                          ? 'opacity-70'
                          : '-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-60'
                          }`}
                      />
                    </Link>
                  </div>
                );
              })}
            </nav>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-line bg-[#fafbfc] px-6 py-3">
              <p className="text-[11px] text-slate-400">
                Independent perspectives. Timely reporting.
              </p>
              <Link
                to="/"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-ink transition-colors hover:text-signal"
              >
                All stories →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryMenu({
  active,
  mobile = false,
  categories = [],
}) {
  return mobile ? (
    <MobileMenu
      active={active}
      categories={categories}
    />
  ) : (
    <MoreMenu
      active={active}
      categories={categories}
    />
  );
}

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [logoOk, setLogoOk] = useState(true);

  const [params] = useSearchParams();

  const active = params.get('category');

  const {
    categories = [],
  } = usePublicCategories({
    navigationOnly: true,
  });

  const mainCategories = categories.slice(
    0,
    DESKTOP_CATEGORY_COUNT
  );

  const categoryClass = (selected) =>
    `shrink-0 rounded-full px-2.5 py-2 text-[11px] font-semibold transition-all duration-200 ${selected
      ? 'bg-navy !text-white shadow-sm'
      : 'text-ink-2 hover:bg-fog hover:text-ink'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/95 shadow-[0_4px_18px_-16px_rgba(11,27,51,0.35)] backdrop-blur-xl">
        <div className="wrap">
          {/* DESKTOP HEADER: Home + 9 categories = 10 visible navigation items */}
          <div className="hidden min-h-[92px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 xl:grid">
            <Link
              to="/"
              aria-label="24 Journalism home"
              className="min-w-0 justify-self-start"
            >
              {logoOk ? (
                <img
                  src="/logo.webp"
                  alt="24 Journalism"
                  onError={() => setLogoOk(false)}
                  className="h-[62px] w-auto max-w-[210px] object-contain"
                />
              ) : (
                <span className="whitespace-nowrap font-serif text-[28px] font-semibold tracking-tight text-ink">
                  <span className="mr-1 rounded-lg bg-signal px-2.5 py-1 !text-white">
                    24
                  </span>
                  Journalism
                </span>
              )}
            </Link>

            <nav
              aria-label="Main navigation"
              className="flex min-w-0 items-center justify-center"
            >
              <div className="flex items-center justify-center gap-0.5 whitespace-nowrap">
                <Link
                  to="/"
                  aria-current={!active ? 'page' : undefined}
                  className={categoryClass(!active)}
                >
                  Home
                </Link>

                {mainCategories.map((category) => {
                  const selected =
                    active === category.slug.toLowerCase();

                  return (
                    <Link
                      key={category.id || category.slug}
                      to={
                        '/?category=' +
                        encodeURIComponent(category.slug)
                      }
                      aria-current={selected ? 'page' : undefined}
                      className={categoryClass(selected)}
                    >
                      {category.name}
                    </Link>
                  );
                })}

                {categories.length > DESKTOP_CATEGORY_COUNT && (
                  <CategoryMenu
                    active={active}
                    categories={categories}
                  />
                )}
              </div>
            </nav>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="grid size-11 shrink-0 place-items-center justify-self-end rounded-full border border-line bg-white text-ink transition-all duration-200 hover:border-navy hover:bg-navy hover:!text-white"
            >
              <Search size={20} strokeWidth={2} />
            </button>
          </div>

          {/* TABLET + MOBILE HEADER: one row, with Menu and Search together */}
          <div className="flex min-h-[72px] items-center justify-between gap-2 py-2 xl:hidden">
            <Link
              to="/"
              aria-label="24 Journalism home"
              className="min-w-0 flex-1"
            >
              {logoOk ? (
                <img
                  src="/logo.webp"
                  alt="24 Journalism"
                  onError={() => setLogoOk(false)}
                  className="h-[46px] w-auto max-w-[min(44vw,190px)] object-contain sm:h-[52px]"
                />
              ) : (
                <span className="whitespace-nowrap font-serif text-[23px] font-semibold tracking-tight text-ink sm:text-[25px]">
                  <span className="mr-1 rounded-lg bg-signal px-2 py-1 !text-white">
                    24
                  </span>
                  Journalism
                </span>
              )}
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              <CategoryMenu
                active={active}
                mobile
                categories={categories}
              />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-navy hover:bg-navy hover:!text-white"
              >
                <Search size={19} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </>
  );
}