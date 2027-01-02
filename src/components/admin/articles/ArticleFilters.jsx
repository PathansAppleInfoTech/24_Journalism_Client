import { useEffect, useRef, useState } from "react";

import {
  Search,
  X,
  RotateCcw,
  ChevronDown,
  Check,
  Star,
  Flame,
  TrendingUp,
} from "lucide-react";

import {
  STATUS_OPTIONS,
  SORT_OPTIONS,
} from "./articleStatus";

// ============================================
// STYLES
// ============================================

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

// ============================================
// ARTICLE TYPE FILTER OPTIONS
// ============================================

const ARTICLE_FLAG_OPTIONS = [
  {
    key: "featured",
    label: "Featured",
    icon: Star,
    activeClass:
      "bg-[#fff6e7] text-[#a96d18] ring-1 ring-[#f0d9ac]",
  },
  {
    key: "breaking",
    label: "Breaking",
    icon: Flame,
    activeClass:
      "bg-[#fff0f1] text-[#c12d3e] ring-1 ring-[#f3cbd0]",
  },
  {
    key: "trending",
    label: "Trending",
    icon: TrendingUp,
    activeClass:
      "bg-[#edf4ff] text-[#3562b0] ring-1 ring-[#cbdcf8]",
  },
];

// ============================================
// CUSTOM DROPDOWN
// ============================================

function SelectPill({
  id,
  label,
  value,
  onChange,
  options = [],
}) {
  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef(null);

  const selectedOption = options.find(
    (option) =>
      String(option.value) === String(value)
  );

  // ==========================================
  // OUTSIDE CLICK AND ESCAPE
  // ==========================================

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  // ==========================================
  // SELECT OPTION
  // ==========================================

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      ref={dropdownRef}
      className="relative z-20 w-full min-w-0"
    >

      {/* TRIGGER */}

      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
        className={`flex h-11 w-full min-w-0 items-center gap-2 rounded-full bg-[#f1f2f5] pl-4 pr-4 text-left outline-none ${softFocus} ${
          isOpen
            ? "bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
            : ""
        }`}
      >
        <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
          {label}
        </span>

        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#252a32]">
          {selectedOption?.label || "Select"}
        </span>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${
            isOpen
              ? "rotate-180 text-[#ce2638]"
              : ""
          }`}
        />
      </button>

      {/* DROPDOWN */}

      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+10px)] z-50 w-full min-w-[210px] overflow-hidden rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_14px_40px_rgba(20,25,35,0.13)]">

          <div className="mb-1 px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
            Select {label}
          </div>

          <div
            role="listbox"
            aria-label={`Select ${label}`}
            className="max-h-[260px] space-y-1 overflow-y-auto"
          >
            {options.map((option) => {
              const active =
                String(value) ===
                String(option.value);

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() =>
                    handleSelect(option.value)
                  }
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 ${
                    active
                      ? "bg-[#fff0f2] text-[#ce2638]"
                      : "text-[#424955] hover:bg-[#f5f6f8]"
                  }`}
                >
                  <span
                    className={`min-w-0 truncate text-[13px] ${
                      active
                        ? "font-bold"
                        : "font-semibold"
                    }`}
                  >
                    {option.label}
                  </span>

                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full transition-all ${
                      active
                        ? "bg-[#ce2638] text-white"
                        : "bg-transparent text-transparent group-hover:bg-[#eceef1]"
                    }`}
                  >
                    <Check
                      size={12}
                      strokeWidth={3}
                    />
                  </span>
                </button>
              );
            })}
          </div>

        </div>
      )}

    </div>
  );
}

// ============================================
// ARTICLE FILTERS
// ============================================

export default function ArticleFilters({
  values,
  categories = [],
  hasActiveFilters = false,
  onApply,
  onReset,
}) {
  const currentSearch = String(
    values.search || ""
  );

  const [searchText, setSearchText] =
    useState(currentSearch);

  // ==========================================
  // SYNC SEARCH WITH URL
  // ==========================================

  useEffect(() => {
    setSearchText(currentSearch);
  }, [currentSearch]);

  const searchChanged =
    searchText.trim() !== currentSearch;

  // ==========================================
  // SEARCH HANDLER
  // ==========================================

  const handleSearch = (event) => {
    event.preventDefault();

    onApply({
      search: searchText.trim(),
    });
  };

  const clearSearch = () => {
    setSearchText("");

    if (currentSearch) {
      onApply({
        search: "",
      });
    }
  };

  // ==========================================
  // CATEGORY OPTIONS
  // ==========================================

  const categoryOptions = [
    {
      value: "",
      label: "All Categories",
    },

    ...categories.map((category) => ({
      value: String(category.id),
      label: category.name,
    })),
  ];

  // ==========================================
  // SORT OPTIONS
  // ==========================================

  const sortOptions = SORT_OPTIONS.map(
    (option) => ({
      value: option.value,
      label: option.label,
    })
  );

  // ==========================================
  // ARTICLE TYPE FILTER HANDLER
  // ==========================================

  const toggleArticleFlag = (key) => {
    onApply({
      [key]: !Boolean(values[key]),
    });
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="box-border w-full min-w-0 overflow-visible border-b border-[#eceef1] p-4 sm:p-6">

      <div className="flex w-full min-w-0 flex-col gap-5">

        {/* ====================================
            STATUS FILTERS
        ==================================== */}

        <div
          role="group"
          aria-label="Filter by status"
          className="flex w-full min-w-0 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden px-0.5 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STATUS_OPTIONS.map((option) => {
            const active =
              values.status === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onApply({
                    status: option.value,
                  })
                }
                className={`h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                  active
                    ? "bg-[#16181d] text-white shadow-[0_4px_12px_rgba(22,24,29,0.15)]"
                    : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* ====================================
            FEATURED / BREAKING / TRENDING
        ==================================== */}

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">

          <span className="shrink-0 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
            Article type
          </span>

          <div
            role="group"
            aria-label="Filter by article type"
            className="flex flex-wrap items-center gap-2"
          >
            {ARTICLE_FLAG_OPTIONS.map((option) => {
              const Icon = option.icon;

              const active = Boolean(
                values[option.key]
              );

              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    toggleArticleFlag(option.key)
                  }
                  className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[12px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                    active
                      ? option.activeClass
                      : "bg-[#f1f2f5] text-[#626a76] ring-1 ring-transparent hover:bg-[#e7e9ed]"
                  }`}
                >
                  <Icon
                    size={14}
                    strokeWidth={2.3}
                  />

                  {option.label}

                  {active && (
                    <Check
                      size={13}
                      strokeWidth={2.8}
                    />
                  )}
                </button>
              );
            })}
          </div>

        </div>

        {/* ====================================
            SEARCH AND OTHER FILTERS
        ==================================== */}

        <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-center">

          {/* SEARCH BOX */}

          <form
            role="search"
            onSubmit={handleSearch}
            className={`box-border flex h-12 w-full min-w-0 flex-none self-stretch items-center gap-2 rounded-full bg-[#f1f2f5] px-3 sm:gap-3 sm:pl-4 sm:pr-1.5 xl:min-w-[260px] xl:flex-1 ${softFocus} focus-within:text-[#ce2638]`}
          >
            <Search
              size={18}
              className="shrink-0 text-[#8a909b]"
              aria-hidden="true"
            />

            <input
              type="search"
              value={searchText}
              onChange={(event) =>
                setSearchText(event.target.value)
              }
              placeholder="Search headline, subtitle or slug"
              aria-label="Search articles"
              className="h-full w-full min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
            />

            {/* CLEAR SEARCH */}

            {searchText && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
              >
                <X size={16} />
              </button>
            )}

            {/* APPLY SEARCH */}

            {searchChanged && (
              <button
                type="submit"
                className="h-8 shrink-0 rounded-full bg-[#ce2638] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#b51f30] sm:px-4 sm:text-[12.5px]"
              >
                Search
              </button>
            )}

          </form>

          {/* CATEGORY AND SORT */}

          <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:w-auto xl:flex xl:shrink-0">

            {/* CATEGORY */}

            <div className="w-full min-w-0 xl:w-[190px]">
              <SelectPill
                id="article-category-filter"
                label="Category"
                value={values.category_id}
                onChange={(value) =>
                  onApply({
                    category_id: value,
                  })
                }
                options={categoryOptions}
              />
            </div>

            {/* SORT */}

            <div className="w-full min-w-0 xl:w-[160px]">
              <SelectPill
                id="article-sort-filter"
                label="Sort"
                value={values.sort}
                onChange={(value) =>
                  onApply({
                    sort: value,
                  })
                }
                options={sortOptions}
              />
            </div>

          </div>

          {/* ==================================
              CLEAR ALL FILTERS
          ================================== */}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:w-fit xl:w-auto"
            >
              <RotateCcw size={14} />

              Clear filters
            </button>
          )}

        </div>
      </div>
    </div>
  );
}