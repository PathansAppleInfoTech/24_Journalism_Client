import { ChevronLeft, ChevronRight } from "lucide-react";

import { PAGE_SIZE } from "./commentHelpers";

function getPageItems(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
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

const stepButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-[#343943] ring-1 ring-[#e6e8ec] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

export default function CommentsPagination({
  total,
  currentPage,
  totalPages,
  loading = false,
  onPageChange,
}) {
  if (loading || total <= 0) return null;

  const firstItem = (currentPage - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(currentPage * PAGE_SIZE, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-4 border-t border-[#eceef1] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <span className="text-[13px] text-[#7d8491]">
        Showing{" "}
        <strong className="font-extrabold text-[#16181d]">
          {firstItem}–{lastItem}
        </strong>{" "}
        of{" "}
        <strong className="font-extrabold text-[#16181d]">
          {total.toLocaleString("en-IN")}
        </strong>{" "}
        comments
      </span>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className={stepButton}
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <span className="text-[13px] text-[#7d8491] md:hidden">
          Page{" "}
          <strong className="font-extrabold text-[#16181d]">{currentPage}</strong>{" "}
          of {totalPages}
        </span>

        <div className="hidden items-center gap-1 md:flex">
          {getPageItems(currentPage, totalPages).map((item) =>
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
                onClick={() => onPageChange(item)}
                aria-label={`Page ${item}`}
                aria-current={item === currentPage ? "page" : undefined}
                className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                  item === currentPage
                    ? "bg-[#16181d] text-white"
                    : "text-[#626a76] hover:bg-[#f1f2f5]"
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className={stepButton}
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}