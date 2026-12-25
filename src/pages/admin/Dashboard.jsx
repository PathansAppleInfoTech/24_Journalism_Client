import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import {
  FileText,
  CheckCircle2,
  Clock3,
  Eye,
  Folder,
  Clapperboard,
  Megaphone,
  Users,
  RefreshCw,
  AlertCircle,
  Plus,
  ArrowRight,
} from "lucide-react";

import DashboardStatCard from "../../components/admin/dashboard/DashboardStatCard";

import {
  PublishingTrend,
  CategoryPerformance,
  RecentArticles,
  PopularArticles,
  RecentActivity,
} from "../../components/admin/dashboard/DashboardPanels";

import { getDashboardOverview } from "../../services/admin/dashboardService";

/* ==========================================
   CARD DEFINITIONS
========================================== */

const CARD_DEFINITIONS = [
  {
    id: "totalArticles",
    title: "Total articles",
    description: "Everything in the newsroom",
    icon: FileText,
    accent: "red",
    size: "lg",
    to: "/admin/articles",
  },
  {
    id: "publishedArticles",
    title: "Published",
    description: "Stories live on the site",
    icon: CheckCircle2,
    accent: "green",
    size: "lg",
    to: "/admin/articles?status=published",
  },
  {
    id: "pendingArticles",
    title: "Pending review",
    description: "Waiting for an editor",
    icon: Clock3,
    accent: "amber",
    size: "lg",
    to: "/admin/articles?status=in_review",
  },
  {
    id: "totalViews",
    title: "Total views",
    description: "Reader attention so far",
    icon: Eye,
    accent: "blue",
    size: "lg",
    to: "/admin/analytics",
  },
  {
    id: "totalCategories",
    title: "Categories",
    icon: Folder,
    accent: "purple",
    size: "sm",
    to: "/admin/categories",
  },
  {
    id: "totalStories",
    title: "Stories",
    icon: Clapperboard,
    accent: "orange",
    size: "sm",
    to: "/admin/stories",
  },
  {
    id: "activeAdvertisements",
    title: "Active ads",
    icon: Megaphone,
    accent: "red",
    size: "sm",
    to: "/admin/advertisements",
  },
  {
    id: "totalTeamMembers",
    title: "Team members",
    icon: Users,
    accent: "blue",
    size: "sm",
    to: "/admin/users",
  },
];

/* ==========================================
   DATA HELPERS
========================================== */

function getObject(...values) {
  return (
    values.find(
      (value) =>
        value && typeof value === "object" && !Array.isArray(value)
    ) || {}
  );
}

function getArray(...values) {
  return values.find(Array.isArray) || [];
}

function getValue(...values) {
  return values.find((value) => value !== undefined && value !== null) ?? null;
}

function getCount(...values) {
  const value = getValue(...values);

  if (value === null) return null;

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

function formatCount(value) {
  if (value === null || value === undefined) return "—";

  return new Intl.NumberFormat("en-IN").format(value);
}

function normalizeDashboard(payload) {
  const data = payload?.data || payload?.dashboard || payload || {};

  const stats = getObject(data.stats, data.statistics, data.overview);

  const articles = getObject(
    data.articleStats,
    data.article_stats,
    data.articles_stats,
    stats.articles,
    stats.article_stats
  );

  const categories = getObject(
    data.categoryStats,
    data.category_stats,
    stats.categories,
    stats.category_stats
  );

  const stories = getObject(
    data.storyStats,
    data.story_stats,
    stats.stories,
    stats.story_stats
  );

  const advertisements = getObject(
    data.adStats,
    data.ad_stats,
    data.advertisementStats,
    stats.advertisements,
    stats.ads
  );

  const team = getObject(
    data.teamStats,
    data.team_stats,
    stats.team,
    stats.users
  );

  const values = {
    totalArticles: getCount(
      articles.total,
      articles.total_articles,
      articles.totalArticles,
      articles.count,
      stats.total_articles,
      stats.totalArticles,
      data.total_articles,
      data.totalArticles
    ),

    publishedArticles: getCount(
      articles.published,
      articles.published_articles,
      articles.publishedArticles,
      stats.published_articles,
      data.published_articles
    ),

    pendingArticles: getCount(
      articles.in_review,
      articles.inReview,
      articles.pending_review,
      articles.pendingReview,
      stats.pending_review,
      data.pending_review
    ),

    totalViews: getCount(
      articles.total_views,
      articles.totalViews,
      articles.views,
      stats.total_views,
      data.total_views
    ),

    totalCategories: getCount(
      categories.total,
      categories.total_categories,
      categories.totalCategories,
      categories.count,
      stats.total_categories,
      data.total_categories
    ),

    totalStories: getCount(
      stories.total,
      stories.total_stories,
      stories.totalStories,
      stories.count,
      stats.total_stories,
      data.total_stories
    ),

    activeAdvertisements: getCount(
      advertisements.active,
      advertisements.active_ads,
      advertisements.activeAdvertisements,
      advertisements.active_advertisements,
      stats.active_advertisements,
      data.active_advertisements
    ),

    totalTeamMembers: getCount(
      team.total,
      team.total_users,
      team.totalUsers,
      team.active_users,
      team.activeUsers,
      team.count,
      stats.total_users,
      data.total_users
    ),
  };

  return {
    cards: CARD_DEFINITIONS.map((definition) => ({
      ...definition,
      value: values[definition.id],
    })),

    summary: {
      pending: values.pendingArticles,
      published: values.publishedArticles,
      categories: values.totalCategories,
    },

    publishingTrend: getArray(
      data.publishingTrend,
      data.publishing_trend,
      data.publishing_trend_rows,
      data.charts?.publishingTrend
    ),

    categoryPerformance: getArray(
      data.categoryPerformance,
      data.category_performance,
      data.category_performance_rows
    ),

    recentArticles: getArray(data.recentArticles, data.recent_articles),

    popularArticles: getArray(
      data.popularArticles,
      data.popular_articles,
      data.topArticles,
      data.top_articles
    ),

    recentActivity: getArray(
      data.recentActivity,
      data.recent_activity,
      data.activities
    ),
  };
}

function isCanceledRequest(error, signal) {
  return (
    signal?.aborted ||
    error?.name === "AbortError" ||
    error?.name === "CanceledError" ||
    error?.code === "ERR_CANCELED"
  );
}

/* ==========================================
   MASTHEAD HELPERS
========================================== */

function getGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(new Date())
  );

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getDateLabel() {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

/* ==========================================
   PAGE
========================================== */

export default function Dashboard() {
  const { user } = useOutletContext() ?? {};

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    try {
      setError("");

      const response = await getDashboardOverview({ signal });

      if (signal?.aborted) return;

      if (response?.success === false) {
        throw new Error(response.message || "Unable to load dashboard data.");
      }

      setDashboardData(normalizeDashboard(response));
      setError("");
    } catch (err) {
      // Ignore requests cancelled during React effect cleanup.
      if (isCanceledRequest(err, signal)) {
        return;
      }

      if (err.name === "TypeError" && !navigator.onLine) {
        setError("No internet connection. Please try again.");
      } else {
        setError(
          err.response?.data?.message ||
            err.data?.message ||
            err.message ||
            "Unable to load dashboard information."
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadDashboard(controller.signal);

    return () => controller.abort();
  }, [loadDashboard]);

  const refreshDashboard = async () => {
    setRefreshing(true);

    await loadDashboard();
  };

  const isInitialLoad = loading && !dashboardData;

  const cards = dashboardData ? dashboardData.cards : CARD_DEFINITIONS;
  const primaryCards = cards.filter((card) => card.size === "lg");
  const compactCards = cards.filter((card) => card.size === "sm");

  /* Masthead copy */

  const firstName = user?.name;
  const pending = dashboardData?.summary?.pending ?? null;
  const published = dashboardData?.summary?.published ?? null;
  const categoryCount = dashboardData?.summary?.categories ?? null;

  let headline;

  if (isInitialLoad) {
    headline = "Checking the newsroom…";
  } else if (pending === null) {
    headline = "Here’s how the newsroom is doing.";
  } else if (pending === 0) {
    headline = "The review queue is clear.";
  } else {
    headline = `${formatCount(pending)} ${
      pending === 1 ? "article is" : "articles are"
    } waiting for review.`;
  }

  const supporting =
    published !== null && categoryCount !== null
      ? `${formatCount(published)} ${
          published === 1 ? "story is" : "stories are"
        } live across ${formatCount(categoryCount)} ${
          categoryCount === 1 ? "category" : "categories"
        }.`
      : "Publishing activity, reader interest and team actions are summarised below.";

  return (
    <div className="flex w-full flex-col gap-6">
      {/* MASTHEAD */}

      <section className="rounded-[28px] bg-[#14161b] px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="mb-5 block h-1 w-12 rounded-full bg-[#ce2638]" />

            <p className="text-[14px] font-semibold text-[#d3d7de]">
              {getGreeting()}
              {firstName ? `, ${firstName}` : ""}
            </p>

            <p className="mt-1 text-[13px] text-[#8b92a0]">{getDateLabel()}</p>

            <h2 className="mt-5 text-white font-[family-name:var(--admin-heading-font)] text-[42px] font-bold leading-[1.02] tracking-[0.2px] sm:text-[54px]">
              {headline}
            </h2>

            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-[#a5acb8]">
              {supporting}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {pending > 0 && (
              <Link
                to="/admin/articles?status=in_review"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.35)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Open review queue <ArrowRight size={16} />
              </Link>
            )}

            <Link
              to="/admin/articles/new"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-[14px] font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Plus size={17} strokeWidth={2.4} /> New article
            </Link>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={loading || refreshing}
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
              className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>
      </section>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-4 rounded-2xl bg-[#fff4f5] px-5 py-4 text-[#b42332] ring-1 ring-[#f6d3d8]"
        >
          <AlertCircle size={20} className="shrink-0" />

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <strong className="text-[13.5px] font-bold">
              Dashboard could not be loaded
            </strong>
            <span className="text-[13px] text-[#8f414a]">{error}</span>
          </div>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={refreshing}
            className="rounded-full bg-white px-5 py-2 text-[13px] font-bold text-[#b42332] ring-1 ring-[#efc3ca] transition-colors hover:bg-[#ce2638] hover:text-white disabled:opacity-60"
          >
            {refreshing ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}

      {/* KEY FIGURES */}

      <section
        aria-label="Content figures"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {primaryCards.map((card) => (
          <DashboardStatCard
            key={card.id}
            {...card}
            loading={isInitialLoad}
            value={formatCount(card.value)}
          />
        ))}
      </section>

      <section
        aria-label="Platform figures"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {compactCards.map((card) => (
          <DashboardStatCard
            key={card.id}
            {...card}
            loading={isInitialLoad}
            value={formatCount(card.value)}
          />
        ))}
      </section>

      {/* CHARTS */}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PublishingTrend
          loading={isInitialLoad}
          items={dashboardData?.publishingTrend || []}
        />

        <CategoryPerformance
          loading={isInitialLoad}
          items={dashboardData?.categoryPerformance || []}
        />
      </section>

      {/* ARTICLES */}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <RecentArticles
          loading={isInitialLoad}
          items={dashboardData?.recentArticles || []}
        />

        <PopularArticles
          loading={isInitialLoad}
          items={dashboardData?.popularArticles || []}
        />
      </section>

      {/* ACTIVITY */}

      <RecentActivity
        loading={isInitialLoad}
        items={dashboardData?.recentActivity || []}
      />
    </div>
  );
}