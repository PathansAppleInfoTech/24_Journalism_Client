import { Search, X, RotateCcw } from "lucide-react";

export default function CommentsToolbar({
  searchInput,
  onSearchChange,
  hasActiveFilters,
  onReset,
}) {
  return (
    <div className="box-border grid w-full min-w-0 grid-cols-1 gap-3 border-b border-[#eceef1] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6">

      {/* SEARCH BOX */}

      <div className="w-full min-w-0">
        <div className="box-border flex h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-full bg-[#f1f2f5] px-3.5 text-[#8a909b] transition-all duration-200 focus-within:bg-white focus-within:text-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)] sm:gap-3 sm:pl-4 sm:pr-2">

          <Search
            size={18}
            className="shrink-0"
            aria-hidden="true"
          />

          <input
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search comments, names or email"
            aria-label="Search comments"
            className="h-full w-0 min-w-0 flex-1 appearance-none bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
          />

          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              title="Clear search"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <X size={16} />
            </button>
          )}

        </div>
      </div>

      {/* CLEAR FILTERS */}

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:w-auto"
        >
          <RotateCcw size={14} />
          Clear filters
        </button>
      )}

    </div>
  );
}