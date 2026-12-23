
import { useEffect, useMemo, useRef, useState } from "react";

import {
  ArrowRight,
  ChevronDown,
  Check,
  FileText,
} from "lucide-react";

import AnalyticsStatusPill from "./AnalyticsStatusPill";
import { formatNumber } from "./analyticsHelpers";
import { headingFont } from "../articles/articleEditorStyles";

// --------------------------------------------------
// TABLE STYLES
// --------------------------------------------------

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

// --------------------------------------------------
// DROPDOWN OPTIONS
// --------------------------------------------------

const LIMIT_OPTIONS = [
  { value: "10", label: "Top 10" },
  { value: "20", label: "Top 20" },
  { value: "50", label: "Top 50" },
  { value: "100", label: "Top 100" },
];

// --------------------------------------------------
// CUSTOM LIMIT SELECTOR
// --------------------------------------------------

function LimitSelector({
  value,
  disabled = false,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const selected =
    LIMIT_OPTIONS.find(
      (option) => String(option.value) === String(value)
    ) || LIMIT_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelect = (option) => {
    onChange?.({
      target: {
        value: option.value,
      },
    });

    setOpen(false);
  };

  return (
    <div
      ref={wrapperRef}
      className="relative z-[60] ml-auto w-full shrink-0 sm:ml-0 sm:w-auto"
    >
      {/* SELECT BUTTON */}
      <button
        id="analytics-top-limit"
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-11 w-full min-w-[150px] items-center justify-between gap-4 rounded-full border px-4 transition-all duration-200 sm:w-[158px] ${
          open
            ? "border-[#ce2638]/20 bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.08),0_8px_24px_rgba(18,22,31,0.08)]"
            : "border-transparent bg-[#f1f2f5] hover:bg-[#e9ebef]"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
            Show
          </span>

          <span className="whitespace-nowrap text-[13px] font-bold text-[#252a32]">
            {selected.label}
          </span>
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${
            open ? "rotate-180 text-[#ce2638]" : ""
          }`}
        />
      </button>

      {/* DROPDOWN MENU */}
      {open && (
        <div
          role="listbox"
          aria-labelledby="analytics-top-limit"
          className="absolute right-0 top-[calc(100%+10px)] z-[1000] w-[190px] overflow-hidden rounded-2xl border border-[#e9eaf0] bg-white p-2 shadow-[0_16px_45px_rgba(20,25,40,0.14)] animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="px-3 pb-2 pt-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#a0a5af]">
              Display articles
            </p>
          </div>

          <div className="space-y-1">
            {LIMIT_OPTIONS.map((option) => {
              const active =
                String(option.value) === String(value);

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(option)}
                  className={`flex h-11 w-full items-center justify-between rounded-xl px-3 text-left transition-all duration-150 ${
                    active
                      ? "bg-[#fff0f2] text-[#b32233]"
                      : "text-[#626a76] hover:bg-[#f4f5f7] hover:text-[#16181d]"
                  }`}
                >
                  <span
                    className={`text-[13px] ${
                      active ? "font-bold" : "font-semibold"
                    }`}
                  >
                    {option.label}
                  </span>

                  {active && (
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#ce2638] text-white">
                      <Check size={13} strokeWidth={2.8} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 border-t border-[#eff0f3] px-3 py-2">
            <p className="text-[10px] leading-relaxed text-[#a0a5af]">
              Choose how many articles to display.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// TOP ARTICLES TABLE
// --------------------------------------------------

export default function TopArticlesTable({
  articles = [],
  loading = false,
  limit,
  limitDisabled = false,
  onLimitChange,
  onView,
}) {
  const maxViews = useMemo(
    () =>
      Math.max(
        1,
        ...articles.map((article) =>
          Number(article.views || 0)
        )
      ),
    [articles]
  );

  return (
    <section className="relative isolate min-w-0 overflow-visible rounded-3xl bg-white ring-1 ring-[#e6e8ec]">

      {/* HEADER */}
      <div className="relative z-30 flex flex-col gap-4 rounded-t-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6">

        {/* TITLE */}
        <div className="min-w-0 flex-1">
          <h2
            className={`${headingFont} text-[25px] font-bold leading-tight tracking-[0.2px] text-[#16181d] sm:text-[28px]`}
          >
            Top viewed articles
          </h2>

          <p className="mt-2 text-[13px] leading-relaxed text-[#7d8491]">
            Articles ranked by recorded views during this period.
          </p>
        </div>

        {/* LIMIT SELECTOR */}
        <div className="flex w-full shrink-0 items-center justify-end sm:w-auto">
          <LimitSelector
            value={limit}
            disabled={limitDisabled}
            onChange={onLimitChange}
          />
        </div>
      </div>

      {/* LOADING STATE */}
      {loading ? (
        <div
          className="relative z-0 space-y-3 border-t border-[#eceef1] px-5 py-6 sm:px-6"
          aria-busy="true"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
            />
          ))}
        </div>
      ) : articles.length === 0 ? (

        /* EMPTY STATE */
        <div className="relative z-0 flex min-h-[260px] flex-col items-center justify-center rounded-b-3xl border-t border-[#eceef1] px-6 py-12 text-center">
          <div className="mb-5 grid size-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
            <FileText size={24} />
          </div>

          <h3
            className={`${headingFont} text-[26px] font-bold leading-tight text-[#16181d]`}
          >
            No articles to display
          </h3>

          <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-[#7d8491]">
            No article views were recorded in the selected period.
          </p>
        </div>
      ) : (

        /* ARTICLES TABLE */
        <div className="relative z-0 w-full overflow-x-auto rounded-b-3xl border-t border-[#eceef1]">
          <table className="w-full min-w-[960px] border-separate border-spacing-0 text-left">

            <thead>
              <tr>
                <th className={`${headingCell} w-[80px] text-center`}>
                  Rank
                </th>

                <th className={`${headingCell} min-w-[280px]`}>
                  Article
                </th>

                <th className={`${headingCell} w-[150px]`}>
                  Category
                </th>

                <th className={`${headingCell} w-[130px]`}>
                  Status
                </th>

                <th className={`${headingCell} w-[160px]`}>
                  Views
                </th>

                <th className={`${headingCell} w-[150px]`}>
                  Unique visitors
                </th>

                <th className={`${headingCell} w-[150px] text-right`}>
                  <span className="sr-only">
                    Analytics
                  </span>
                </th>
              </tr>
            </thead>

            <tbody>
              {articles.map((article, index) => {
                const views = Number(article.views || 0);

                const viewPercentage = Math.max(
                  3,
                  (views / maxViews) * 100
                );

                return (
                  <tr
                    key={article.id}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >

                    {/* RANK */}
                    <td className={`${bodyCell} text-center`}>
                      <span
                        className={`${headingFont} inline-block text-[30px] font-bold leading-none ${
                          index < 3
                            ? "text-[#ce2638]"
                            : "text-[#cfd3da]"
                        }`}
                      >
                        {index + 1}
                      </span>
                    </td>

                    {/* ARTICLE */}
                    <td className={bodyCell}>
                      <div className="max-w-[340px]">
                        <strong className="line-clamp-2 break-words text-[14px] font-bold leading-snug text-[#16181d]">
                          {article.title || "Untitled article"}
                        </strong>

                        {article.slug && (
                          <small className="mt-1 block truncate text-[12px] text-[#a3a9b4]">
                            /{article.slug}
                          </small>
                        )}
                      </div>
                    </td>

                    {/* CATEGORY */}
                    <td className={bodyCell}>
                      <span className="inline-flex max-w-full items-center whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-semibold text-[#4b535e]">
                        {article.category_name || "Uncategorized"}
                      </span>
                    </td>

                    {/* STATUS */}
                    <td className={bodyCell}>
                      <AnalyticsStatusPill
                        status={article.status}
                      />
                    </td>

                    {/* VIEWS */}
                    <td className={bodyCell}>
                      <div className="w-[130px]">
                        <strong className="text-[14px] font-extrabold tabular-nums text-[#16181d]">
                          {formatNumber(views)}
                        </strong>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f1f2f5]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              index === 0
                                ? "bg-[#ce2638]"
                                : "bg-[#c3c8d1]"
                            }`}
                            style={{
                              width: `${viewPercentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* UNIQUE VISITORS */}
                    <td className={bodyCell}>
                      <span className="text-[13px] font-semibold tabular-nums text-[#626a76]">
                        {formatNumber(article.unique_visitors || 0)}
                      </span>
                    </td>

                    {/* VIEW DETAILS */}
                    <td className={bodyCell}>
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => onView?.(article.id)}
                          className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#f4f5f7] px-4 text-[13px] font-bold text-[#343943] transition-all duration-200 hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                        >
                          View details
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </td>

                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      )}
    </section>
  );
}
