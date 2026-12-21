import { useEffect, useRef, useState } from "react";

import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
} from "lucide-react";

function getPageItems(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from(
      { length: totalPages },
      (_, index) => index + 1
    );
  }

  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) items.push("gap-start");

  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }

  if (end < totalPages - 1) items.push("gap-end");

  items.push(totalPages);

  return items;
}

// ============================================
// BUTTON STYLES
// ============================================

const stepButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-[#343943] ring-1 ring-[#e6e8ec] transition-all duration-200 hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

// ============================================
// CUSTOM ROWS DROPDOWN
// ============================================

function RowsDropdown({
  value,
  onChange,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const options = [10, 20, 50, 100];

  useEffect(() => {
    if (!isOpen) return;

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

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleSelect = (size) => {
    onChange(size);
    setIsOpen(false);
  };

  return (
    <div
      ref={dropdownRef}
      className="relative"
    >
      {/* Trigger */}

      <button
        type="button"
        disabled={disabled}
        aria-label={`Rows per page: ${value}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previous) => !previous)}
        className={`flex h-10 items-center gap-2 rounded-full bg-[#f1f2f5] pl-4 pr-3 text-left outline-none transition-all duration-200 hover:bg-[#e9ebef] focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50 ${
          isOpen
            ? "bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
            : ""
        }`}
      >
        <span className="text-[12px] font-semibold text-[#8a909b]">
          Rows
        </span>

        <span className="min-w-[22px] text-center text-[13px] font-extrabold tabular-nums text-[#252a32]">
          {value}
        </span>

        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`text-[#8a909b] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#ce2638]" : ""
          }`}
        />
      </button>

      {/* Dropdown Panel */}

      {isOpen && (
        <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[180px] overflow-hidden rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_14px_40px_rgba(20,25,35,0.13)]">
          <div className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
            Rows per page
          </div>

          <div
            role="listbox"
            aria-label="Rows per page"
            className="space-y-1"
          >
            {options.map((size) => {
              const active = Number(value) === size;

              return (
                <button
                  key={size}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(size)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 ${
                    active
                      ? "bg-[#fff0f2] text-[#ce2638]"
                      : "text-[#424955] hover:bg-[#f5f6f8]"
                  }`}
                >
                  <span
                    className={`text-[13px] ${
                      active ? "font-extrabold" : "font-semibold"
                    }`}
                  >
                    {size} rows
                  </span>

                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full transition-all ${
                      active
                        ? "bg-[#ce2638] text-white"
                        : "bg-transparent text-transparent group-hover:bg-[#eceef1]"
                    }`}
                  >
                    <Check size={12} strokeWidth={3} />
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
// ARTICLE PAGINATION
// ============================================

export default function ArticlePagination({
  pagination,
  onPageChange,
  onLimitChange,
  loading = false,
}) {
  const page = Number(pagination.page || 1);
  const limit = Number(pagination.limit || 20);
  const total = Number(pagination.total || 0);
  const totalPages = Number(pagination.totalPages || 0);

  if (!loading && total === 0) return null;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const hasPreviousPage =
    pagination.hasPreviousPage ?? page > 1;

  const hasNextPage =
    pagination.hasNextPage ?? page < totalPages;

  return (
    <div className="flex flex-col gap-4 border-t border-[#eceef1] px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">

      {/* RESULTS INFORMATION */}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">

        <span className="text-[13px] text-[#7d8491]">
          Showing{" "}
          <strong className="font-extrabold text-[#16181d]">
            {start}–{end}
          </strong>{" "}
          of{" "}
          <strong className="font-extrabold text-[#16181d]">
            {total.toLocaleString("en-IN")}
          </strong>{" "}
          articles
        </span>

        {/* Custom Rows Selector */}

        <RowsDropdown
          value={limit}
          disabled={loading}
          onChange={onLimitChange}
        />

      </div>

      {/* PAGINATION NAVIGATION */}

      <nav
        aria-label="Pagination"
        className="flex items-center justify-between gap-2 lg:justify-end"
      >

        {/* Previous */}

        <button
          type="button"
          disabled={!hasPreviousPage || loading}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className={stepButton}
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">
            Previous
          </span>
        </button>

        {/* Mobile Page Counter */}

        <span className="text-[13px] text-[#7d8491] md:hidden">
          Page{" "}
          <strong className="font-extrabold text-[#16181d]">
            {page}
          </strong>

          {totalPages > 0 && ` of ${totalPages}`}
        </span>

        {/* Desktop Page Numbers */}

        <div className="hidden items-center gap-1 md:flex">
          {getPageItems(page, totalPages).map((item) =>
            typeof item === "string" ? (
              <span
                key={item}
                aria-hidden="true"
                className="w-6 text-center text-[#a3a9b4]"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={
                  item === page ? "page" : undefined
                }
                className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-[13px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                  item === page
                    ? "bg-[#16181d] text-white shadow-[0_4px_12px_rgba(22,24,29,0.15)]"
                    : "text-[#626a76] hover:bg-[#f1f2f5]"
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>

        {/* Next */}

        <button
          type="button"
          disabled={!hasNextPage || loading}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className={stepButton}
        >
          <span className="hidden sm:inline">
            Next
          </span>
          <ChevronRight size={16} />
        </button>

      </nav>
    </div>
  );
}