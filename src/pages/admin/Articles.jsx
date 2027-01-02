import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Plus, RefreshCw, AlertCircle } from "lucide-react";

import ArticleFilters from "../../components/admin/articles/ArticleFilters";
import ArticlesTable from "../../components/admin/articles/ArticlesTable";
import ArticlePagination from "../../components/admin/articles/ArticlePagination";

import {
  STATUS_OPTIONS,
  SORT_OPTIONS,
} from "../../components/admin/articles/articleStatus";

import {
  getAdminArticles,
  getAdminCategories,
} from "../../services/admin/articleService";

// ==========================================
// DEFAULT FILTERS
// ==========================================

const DEFAULT_FILTERS = {
  search: "",
  status: "all",
  category_id: "",
  sort: "recent",

  featured: false,
  breaking: false,
  trending: false,
};

// ==========================================
// FILTERS <-> URL
// URL IS THE SOURCE OF TRUTH
// ==========================================

function readFilters(searchParams) {
  const status =
    searchParams.get("status") ||
    DEFAULT_FILTERS.status;

  const sort =
    searchParams.get("sort") ||
    DEFAULT_FILTERS.sort;

  const isEnabled = (key) => {
    const value = String(
      searchParams.get(key) || ""
    ).toLowerCase();

    return value === "true" || value === "1";
  };

  return {
    search: searchParams.get("search") || "",

    status: STATUS_OPTIONS.some(
      (option) => option.value === status
    )
      ? status
      : DEFAULT_FILTERS.status,

    category_id:
      searchParams.get("category_id") || "",

    sort: SORT_OPTIONS.some(
      (option) => option.value === sort
    )
      ? sort
      : DEFAULT_FILTERS.sort,

    featured: isEnabled("featured"),
    breaking: isEnabled("breaking"),
    trending: isEnabled("trending"),
  };
}

// ==========================================
// WRITE FILTERS TO URL
// ==========================================

function writeFilters(filters) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== DEFAULT_FILTERS[key]
    ) {
      params.set(key, String(value));
    }
  });

  return params;
}

// ==========================================
// HELPERS
// ==========================================

function isCanceledRequest(error, signal) {
  return (
    signal?.aborted ||
    error?.name === "AbortError" ||
    error?.name === "CanceledError" ||
    error?.code === "ERR_CANCELED"
  );
}

function normalizeCategories(response) {
  const data = response?.data || response || {};

  const categories =
    data.categories ||
    data.items ||
    data.data?.categories ||
    data.data?.items ||
    (Array.isArray(data.data) ? data.data : null) ||
    (Array.isArray(data) ? data : []);

  return categories.filter(
    (category) =>
      category &&
      category.id !== undefined &&
      category.name
  );
}

// ==========================================
// ARTICLES PAGE
// ==========================================

export default function Articles() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  // ==========================================
  // URL FILTERS
  // ==========================================

  const filtersKey = searchParams.toString();

  const filters = useMemo(
    () => readFilters(searchParams),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtersKey]
  );

  // ==========================================
  // ACTIVE FILTER CHECK
  // ==========================================

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.status !== DEFAULT_FILTERS.status ||
    Boolean(filters.category_id) ||
    filters.sort !== DEFAULT_FILTERS.sort ||
    filters.featured ||
    filters.breaking ||
    filters.trending;

  // ==========================================
  // DATA STATE
  // ==========================================

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ==========================================
  // PAGINATION
  // ==========================================

  const [limit, setLimit] = useState(20);

  // Page belongs to the active filter combination.
  // Any filter change automatically starts at page 1.

  const [pageState, setPageState] = useState({
    page: 1,
    key: filtersKey,
  });

  const page =
    pageState.key === filtersKey
      ? pageState.page
      : 1;

  const setPage = (nextPage) => {
    setPageState({
      page: nextPage,
      key: filtersKey,
    });
  };

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  // ==========================================
  // LOAD CATEGORIES FOR FILTER
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadCategories = async () => {
      try {
        const response = await getAdminCategories({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setCategories(
          normalizeCategories(response)
        );
      } catch (err) {
        if (
          isCanceledRequest(
            err,
            controller.signal
          )
        ) {
          return;
        }

        console.error(
          "Load article filter categories:",
          err
        );
      }
    };

    loadCategories();

    return () => controller.abort();
  }, []);

  // ==========================================
  // LOAD ARTICLES
  // ==========================================

  const loadArticles = useCallback(
    async (signal) => {
      try {
        setError("");

        // Base query parameters.
        const params = {
          page,
          limit,
          sort: filters.sort,
        };

        // SEARCH
        if (filters.search.trim()) {
          params.search = filters.search.trim();
        }

        // STATUS
        if (filters.status !== "all") {
          params.status = filters.status;
        }

        // CATEGORY
        if (filters.category_id) {
          params.category_id =
            filters.category_id;
        }

        // ======================================
        // ARTICLE TYPE FILTERS
        // ======================================

        if (filters.featured) {
          params.featured = "true";
        }

        if (filters.breaking) {
          params.breaking = "true";
        }

        if (filters.trending) {
          params.trending = "true";
        }

        // ======================================
        // API REQUEST
        // ======================================

        const response = await getAdminArticles(
          params,
          { signal }
        );

        if (signal?.aborted) return;

        if (response?.success === false) {
          throw new Error(
            response.message ||
              "Unable to load articles."
          );
        }

        const data = response?.data || response;

        const articleRows = Array.isArray(
          data.articles
        )
          ? data.articles
          : Array.isArray(data.items)
            ? data.items
            : [];

        const pageInfo = data.pagination || {};

        setArticles(articleRows);

        setPagination({
          page: Number(pageInfo.page || page),
          limit: Number(pageInfo.limit || limit),

          total: Number(pageInfo.total || 0),

          totalPages: Number(
            pageInfo.totalPages || 0
          ),

          hasNextPage: Boolean(
            pageInfo.hasNextPage
          ),

          hasPreviousPage: Boolean(
            pageInfo.hasPreviousPage
          ),
        });
      } catch (err) {
        if (isCanceledRequest(err, signal)) {
          return;
        }

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load articles. Please try again."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [page, limit, filters]
  );

  // ==========================================
  // LOAD EFFECT
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);

    loadArticles(controller.signal);

    return () => controller.abort();
  }, [loadArticles, reloadKey]);

  // ==========================================
  // FILTER HANDLERS
  // ==========================================

  const applyFilters = (overrides = {}) => {
    const updatedFilters = {
      ...filters,
      ...overrides,
    };

    setSearchParams(
      writeFilters(updatedFilters)
    );
  };

  // ==========================================
  // RESET ALL FILTERS
  // ==========================================

  const resetFilters = () => {
    setSearchParams(
      new URLSearchParams()
    );
  };

  // ==========================================
  // REFRESH ARTICLES
  // ==========================================

  const refreshArticles = () => {
    setRefreshing(true);

    setReloadKey(
      (current) => current + 1
    );
  };

  // ==========================================
  // PAGE CHANGE
  // ==========================================

  const changePage = (nextPage) => {
    if (nextPage < 1) return;

    if (
      pagination.totalPages > 0 &&
      nextPage > pagination.totalPages
    ) {
      return;
    }

    setPage(nextPage);
  };

  // ==========================================
  // PAGE SIZE CHANGE
  // ==========================================

  const changeLimit = (nextLimit) => {
    setLimit(nextLimit);
    setPage(1);
  };

  // ==========================================
  // SUMMARY
  // ==========================================

  const total = pagination.total;

  let countLine;

  if (loading && !articles.length) {
    countLine = "Loading the library…";
  } else if (hasActiveFilters) {
    countLine = `${total.toLocaleString("en-IN")} ${
      total === 1
        ? "article matches"
        : "articles match"
    } your filters.`;
  } else {
    countLine = `${total.toLocaleString("en-IN")} ${
      total === 1
        ? "article"
        : "articles"
    } in the library.`;
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">

      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

        <div>
          <h1 className="font-[family-name:var(--admin-heading-font)] text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]">
            Articles
          </h1>

          <p className="mt-3 text-[14px] text-[#7d8491]">
            {countLine}
          </p>
        </div>

        <div className="flex items-center gap-3">

          {/* REFRESH */}

          <button
            type="button"
            onClick={refreshArticles}
            disabled={loading || refreshing}
            aria-label="Refresh articles"
            title="Refresh articles"
            className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
          </button>

          {/* CREATE ARTICLE */}

          <Link
            to="/admin/articles/new"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            <Plus
              size={17}
              strokeWidth={2.4}
            />

            Create article
          </Link>

        </div>
      </div>

      {/* ======================================
          ERROR
      ====================================== */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#fff4f5] px-5 py-4 text-[#b42332] ring-1 ring-[#f6d3d8]"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">

            <strong className="text-[13.5px] font-bold">
              Articles could not be loaded
            </strong>

            <span className="break-words text-[13px] text-[#8f414a]">
              {error}
            </span>

          </div>

          <button
            type="button"
            onClick={refreshArticles}
            disabled={refreshing}
            className="rounded-full bg-white px-5 py-2 text-[13px] font-bold text-[#b42332] ring-1 ring-[#efc3ca] transition-colors hover:bg-[#ce2638] hover:text-white disabled:opacity-60"
          >
            {refreshing
              ? "Retrying…"
              : "Try again"}
          </button>

        </div>
      )}

      {/* ======================================
          ARTICLES LIBRARY
      ====================================== */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">

        {/* FILTERS */}

        <ArticleFilters
          values={filters}
          categories={categories}
          hasActiveFilters={hasActiveFilters}
          onApply={applyFilters}
          onReset={resetFilters}
        />

        {/* TABLE */}

        <ArticlesTable
          articles={articles}
          loading={loading}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        {/* PAGINATION */}

        <ArticlePagination
          pagination={pagination}
          onPageChange={changePage}
          onLimitChange={changeLimit}
          loading={loading}
        />

      </section>
    </div>
  );
}