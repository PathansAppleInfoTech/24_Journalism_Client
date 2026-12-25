import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { RefreshCw } from "lucide-react";

import AnalyticsStatCards from "../../components/admin/analytics/AnalyticsStatCards";
import DailyViewsChart from "../../components/admin/analytics/DailyViewsChart";
import ReportingPeriod from "../../components/admin/analytics/ReportingPeriod";
import TopArticlesTable from "../../components/admin/analytics/TopArticlesTable";
import ArticleAnalyticsModal from "../../components/admin/analytics/ArticleAnalyticsModal";

import {
  formatDate,
  getDateRange,
} from "../../components/admin/analytics/analyticsHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getArticleAnalyticsOverview,
  getTopViewedArticles,
  getArticleAnalyticsById,
} from "../../services/admin/articleAnalyticsService";

export default function ArticleAnalytics() {
  const initialRange = useMemo(() => getDateRange(30), []);

  const [dateFilters, setDateFilters] = useState(initialRange);
  const [appliedFilters, setAppliedFilters] = useState(initialRange);
  const [topLimit, setTopLimit] = useState("10");

  const [overview, setOverview] = useState(null);
  const [dailyViews, setDailyViews] = useState([]);
  const [topArticles, setTopArticles] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const [selectedArticleId, setSelectedArticleId] = useState(null);
  const [articleDetails, setArticleDetails] = useState(null);
  const [articleDetailsLoading, setArticleDetailsLoading] = useState(false);

  const requestParams = useMemo(() => {
    const params = {};

    if (appliedFilters.date_from) params.date_from = appliedFilters.date_from;
    if (appliedFilters.date_to) params.date_to = appliedFilters.date_to;

    return params;
  }, [appliedFilters]);

  const loadDashboard = useCallback(
    async (filters = requestParams, limit = topLimit) => {
      setDashboardLoading(true);
      setDashboardError("");

      const params = {};

      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;

      try {
        const [overviewResponse, topResponse] = await Promise.all([
          getArticleAnalyticsOverview(params),
          getTopViewedArticles({ ...params, limit: Number(limit) || 10 }),
        ]);

        setOverview(overviewResponse);
        setDailyViews(
          Array.isArray(overviewResponse.daily_views)
            ? overviewResponse.daily_views
            : []
        );
        setTopArticles(
          Array.isArray(topResponse.articles) ? topResponse.articles : []
        );
      } catch (error) {
        console.error("Article analytics dashboard error:", error);

        const message =
          error?.response?.data?.message || "Unable to load article analytics.";

        setDashboardError(message);
        toast.error(message);
      } finally {
        setDashboardLoading(false);
      }
    },
    [requestParams, topLimit]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!selectedArticleId) {
      setArticleDetails(null);
      return undefined;
    }

    let active = true;
    setArticleDetailsLoading(true);

    const params = {};

    if (appliedFilters.date_from) params.date_from = appliedFilters.date_from;
    if (appliedFilters.date_to) params.date_to = appliedFilters.date_to;

    getArticleAnalyticsById(selectedArticleId, params)
      .then((response) => {
        if (active) setArticleDetails(response);
      })
      .catch((error) => {
        console.error("Single article analytics error:", error);

        if (active) {
          toast.error(
            error?.response?.data?.message ||
              "Unable to load this article analytics."
          );

          setSelectedArticleId(null);
        }
      })
      .finally(() => {
        if (active) setArticleDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedArticleId, appliedFilters]);

  const handleDateChange = (key, value) => {
    setDateFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleApplyDates = (event) => {
    event.preventDefault();

    if (
      dateFilters.date_from &&
      dateFilters.date_to &&
      dateFilters.date_from > dateFilters.date_to
    ) {
      toast.error("From date cannot be later than To date.");
      return;
    }

    setAppliedFilters({ ...dateFilters });
  };

  const handlePreset = (days) => {
    const range =
      days === "all" ? { date_from: "", date_to: "" } : getDateRange(days);

    setDateFilters(range);
    setAppliedFilters(range);
  };

  const closeDetails = useCallback(() => setSelectedArticleId(null), []);

  const stats = overview?.stats || {};

  const dateRangeLabel = useMemo(() => {
    if (!appliedFilters.date_from && !appliedFilters.date_to) return "All time";

    if (appliedFilters.date_from && appliedFilters.date_to) {
      return `${formatDate(appliedFilters.date_from)} to ${formatDate(
        appliedFilters.date_to
      )}`;
    }

    if (appliedFilters.date_from) {
      return `From ${formatDate(appliedFilters.date_from)}`;
    }

    return `Until ${formatDate(appliedFilters.date_to)}`;
  }, [appliedFilters]);

  const initialLoading = dashboardLoading && !overview;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Article Analytics
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            Understand readership, article performance and daily traffic across
            your newsroom.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard()}
          disabled={dashboardLoading}
          aria-label="Refresh analytics"
          title="Refresh analytics"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw size={17} className={dashboardLoading ? "animate-spin" : ""} />
        </button>
      </div>

      <ReportingPeriod
        draft={dateFilters}
        applied={appliedFilters}
        periodLabel={dateRangeLabel}
        onChange={handleDateChange}
        onApply={handleApplyDates}
        onPreset={handlePreset}
      />

      {dashboardError && !overview ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 rounded-3xl bg-[#fff4f5] px-6 py-12 text-center ring-1 ring-[#f6d3d8]"
        >
          <strong
            className={`${headingFont} text-[28px] font-bold leading-none text-[#b42332]`}
          >
            Analytics could not be loaded
          </strong>

          <p className="max-w-md text-[14px] leading-relaxed text-[#8f414a]">
            {dashboardError}
          </p>

          <button
            type="button"
            onClick={() => loadDashboard()}
            className="mt-2 h-11 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <AnalyticsStatCards stats={stats} loading={initialLoading} />

          <section className="min-w-0 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  className={`${headingFont} text-[28px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                >
                  Daily article views
                </h2>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  Daily view activity across all published articles.
                </p>
              </div>

              <span className="rounded-full bg-[#f1f2f5] px-3.5 py-1.5 text-[12px] font-bold text-[#626a76]">
                {dateRangeLabel}
              </span>
            </div>

            <DailyViewsChart data={dailyViews} loading={initialLoading} />
          </section>

          <TopArticlesTable
            articles={topArticles}
            loading={dashboardLoading && !topArticles.length}
            limit={topLimit}
            limitDisabled={dashboardLoading}
            onLimitChange={(event) => setTopLimit(event.target.value)}
            onView={setSelectedArticleId}
          />
        </>
      )}

      {selectedArticleId && (
        <ArticleAnalyticsModal
          loading={articleDetailsLoading}
          details={articleDetails}
          onClose={closeDetails}
        />
      )}
    </div>
  );
}