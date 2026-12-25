import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { RefreshCw } from "lucide-react";

import ActivityStats from "../../components/admin/activityLogs/ActivityStats";
import TopActions from "../../components/admin/activityLogs/TopActions";
import RecentActivity from "../../components/admin/activityLogs/RecentActivity";
import ActivityFilters from "../../components/admin/activityLogs/ActivityFilters";
import ActivityTable from "../../components/admin/activityLogs/ActivityTable";
import ActivityDetailsModal from "../../components/admin/activityLogs/ActivityDetailsModal";
import ListPagination from "../../components/admin/shared/ListPagination";

import {
  INITIAL_FILTERS,
  PAGE_SIZE,
  formatNumber,
} from "../../components/admin/activityLogs/logHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getActivityLogStats,
  getActivityLogs,
  getActivityLogById,
} from "../../services/admin/activityLogService";

export default function ActivityLogs() {
  const [stats, setStats] = useState(null);
  const [topActions, setTopActions] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState("");

  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [selectedLog, setSelectedLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);

    try {
      const response = await getActivityLogStats();

      setStats(response.stats || null);
      setTopActions(Array.isArray(response.topActions) ? response.topActions : []);
      setRecentActivity(
        Array.isArray(response.recentActivity) ? response.recentActivity : []
      );
    } catch (error) {
      console.error("Activity statistics error:", error);

      toast.error(
        error?.response?.data?.message || "Unable to load activity statistics."
      );
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError("");

    const params = {
      page,
      limit: PAGE_SIZE,
    };

    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) {
        params[key] = value;
      }
    });

    try {
      const response = await getActivityLogs(params);

      setLogs(Array.isArray(response.logs) ? response.logs : []);

      setPagination(
        response.pagination || {
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (error) {
      console.error("Activity logs error:", error);

      const message =
        error?.response?.data?.message || "Unable to load activity logs.";

      setLogsError(message);
      toast.error(message);
    } finally {
      setLogsLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleFilterChange = (key, value) => {
    setDraftFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleApplyFilters = (event) => {
    event.preventDefault();

    if (
      draftFilters.date_from &&
      draftFilters.date_to &&
      draftFilters.date_from > draftFilters.date_to
    ) {
      toast.error("From date cannot be later than To date.");
      return;
    }

    if (
      draftFilters.user_id &&
      (!/^\d+$/.test(draftFilters.user_id) || Number(draftFilters.user_id) < 1)
    ) {
      toast.error("Please enter a valid User ID.");
      return;
    }

    setPage(1);

    setAppliedFilters({
      search: draftFilters.search.trim(),
      action: draftFilters.action.trim(),
      entity_type: draftFilters.entity_type.trim(),
      user_id: draftFilters.user_id.trim(),
      date_from: draftFilters.date_from,
      date_to: draftFilters.date_to,
    });
  };

  const handleClearFilters = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleOpenDetails = async (id) => {
    setShowDetails(true);
    setSelectedLog(null);
    setDetailLoading(true);

    try {
      const response = await getActivityLogById(id);
      setSelectedLog(response);
    } catch (error) {
      console.error("Activity log details error:", error);

      toast.error(
        error?.response?.data?.message || "Unable to load activity details."
      );

      setShowDetails(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetails = useCallback(() => {
    setShowDetails(false);
    setSelectedLog(null);
  }, []);

  const totalPages = Math.max(1, Number(pagination.totalPages || 0));
  const currentPage = Number(pagination.page || page);

  const hasActiveFilters = useMemo(
    () => Object.values(appliedFilters).some((value) => value !== ""),
    [appliedFilters]
  );

  const canClear =
    hasActiveFilters || Object.values(draftFilters).some((value) => value !== "");

  const refreshAll = () => {
    loadStats();
    loadLogs();
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Activity Logs
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {statsLoading
              ? "Loading activity…"
              : `${formatNumber(stats?.total)} recorded activities.`}{" "}
            Monitor administrative actions across your newsroom.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshAll}
          disabled={statsLoading || logsLoading}
          aria-label="Refresh activity"
          title="Refresh activity"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={17}
            className={statsLoading || logsLoading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <ActivityStats stats={stats} loading={statsLoading} />

      {/* INSIGHTS */}

      <section className="grid gap-5 xl:grid-cols-2">
        <TopActions items={topActions} loading={statsLoading} />

        <RecentActivity items={recentActivity} loading={statsLoading} />
      </section>

      {/* ALL ACTIVITY */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 pb-1 pt-5 sm:px-6 sm:pt-6">
          <div>
            <h2
              className={`${headingFont} text-[28px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
            >
              All activity
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Search, filter and inspect recorded activities.
            </p>
          </div>

          <span className="rounded-full bg-[#f1f2f5] px-3.5 py-1.5 text-[12px] font-bold text-[#626a76]">
            {formatNumber(pagination.total)} records
          </span>
        </div>

        <div className="mt-5" />

        <ActivityFilters
          draft={draftFilters}
          onChange={handleFilterChange}
          onApply={handleApplyFilters}
          onClear={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
          canClear={canClear}
        />

        <ActivityTable
          logs={logs}
          loading={logsLoading}
          error={logsError}
          hasActiveFilters={hasActiveFilters}
          onRetry={loadLogs}
          onView={handleOpenDetails}
        />

        {!logsError && (
          <ListPagination
            total={Number(pagination.total || 0)}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={Number(pagination.limit || PAGE_SIZE)}
            noun="records"
            loading={logsLoading}
            onPageChange={(nextPage) =>
              setPage(Math.min(totalPages, Math.max(1, nextPage)))
            }
          />
        )}
      </section>

      {showDetails && (
        <ActivityDetailsModal
          loading={detailLoading}
          log={selectedLog}
          onClose={handleCloseDetails}
        />
      )}
    </div>
  );
}