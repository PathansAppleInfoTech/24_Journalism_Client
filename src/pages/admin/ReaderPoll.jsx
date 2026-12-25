import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { Plus, RefreshCw, Search, X, RotateCcw } from "lucide-react";

import LivePollCard from "../../components/admin/readerPoll/LivePollCard";
import PollsTable from "../../components/admin/readerPoll/PollsTable";
import PollEditorModal from "../../components/admin/readerPoll/PollEditorModal";
import PollResultsModal from "../../components/admin/readerPoll/PollResultsModal";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  formatNumber,
  getErrorMessage,
  getPollVotes,
} from "../../components/admin/readerPoll/pollHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getAdminReaderPolls,
  getAdminReaderPollById,
  activateReaderPoll,
  closeReaderPoll,
  deleteReaderPoll,
} from "../../services/admin/readerPollService";

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

export default function ReaderPoll() {
  const [polls, setPolls] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPoll, setEditingPoll] = useState(null);
  const [editorLoading, setEditorLoading] = useState(false);

  const [selectedPoll, setSelectedPoll] = useState(null);
  const [resultsLoading, setResultsLoading] = useState(false);

  const [actionId, setActionId] = useState(null);
  const [dialog, setDialog] = useState(null);

  // Load all polls
  useEffect(() => {
    let active = true;

    const loadPolls = async () => {
      setLoading(true);

      try {
        const response = await getAdminReaderPolls({
          status: "all",
        });

        if (!active) return;

        const data = response?.data || {};

        setPolls(Array.isArray(data.polls) ? data.polls : []);
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setPolls([]);
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    loadPolls();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Poll statistics
  const stats = useMemo(() => {
    const result = {
      total: polls.length,
      draft: 0,
      active: 0,
      closed: 0,
      votes: 0,
    };

    polls.forEach((poll) => {
      if (poll.status === "draft") result.draft += 1;
      if (poll.status === "active") result.active += 1;
      if (poll.status === "closed") result.closed += 1;

      result.votes += getPollVotes(poll);
    });

    return result;
  }, [polls]);

  const livePoll = useMemo(
    () => polls.find((poll) => poll.status === "active") || null,
    [polls]
  );

  // Search and filter
  const filteredPolls = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    return polls.filter((poll) => {
      const matchesStatus = statusFilter === "all" || poll.status === statusFilter;

      const matchesSearch =
        !term ||
        String(poll.question || "").toLocaleLowerCase().includes(term) ||
        String(poll.id).includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [polls, statusFilter, search]);

  const hasActiveFilters = statusFilter !== "all" || Boolean(search.trim());

  const resetFilters = () => {
    setStatusFilter("all");
    setSearch("");
  };

  const refreshPolls = () => {
    setRefreshing(true);
    setRefreshKey((value) => value + 1);
  };

  // Create poll
  const openCreateModal = () => {
    setEditingPoll(null);
    setEditorOpen(true);
  };

  // Edit poll
  const openEditModal = async (poll) => {
    if (getPollVotes(poll) > 0 || poll.status === "closed") {
      toast.error(
        "This poll cannot be edited because voting has started or it is closed."
      );
      return;
    }

    setEditorLoading(true);

    try {
      const response = await getAdminReaderPollById(poll.id);
      const detail = response?.data;

      if (!detail) {
        throw new Error("Poll details were not returned.");
      }

      if (Number(detail.total_votes || 0) > 0 || detail.status === "closed") {
        toast.error("This poll can no longer be edited.");
        return;
      }

      setEditingPoll(detail);
      setEditorOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setEditorLoading(false);
    }
  };

  // View results
  const openResults = async (poll) => {
    setSelectedPoll(poll);
    setResultsLoading(true);

    try {
      const response = await getAdminReaderPollById(poll.id);
      const detail = response?.data;

      if (detail) {
        setSelectedPoll(detail);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResultsLoading(false);
    }
  };

  // Activate poll
  const runActivate = async (poll) => {
    setDialog(null);
    setActionId(poll.id);

    try {
      await activateReaderPoll(poll.id);

      toast.success("Reader poll activated successfully.");

      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleActivate = (poll) => {
    if (actionId !== null) return;

    const otherLive = polls.find(
      (item) => item.status === "active" && item.id !== poll.id
    );

    setDialog({
      title: "Make this poll live?",
      message: otherLive
        ? `Activating this poll will automatically close the poll that is live now: “${otherLive.question}”.`
        : "Readers will start seeing this poll straight away.",
      confirmLabel: "Go live",
      tone: "brand",
      onConfirm: () => runActivate(poll),
    });
  };

  // Close poll
  const runClose = async (poll) => {
    setDialog(null);
    setActionId(poll.id);

    try {
      await closeReaderPoll(poll.id);

      toast.success("Reader poll closed successfully.");

      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleClosePoll = (poll) => {
    if (actionId !== null) return;

    setDialog({
      title: "Close this poll?",
      message:
        "Voting will stop. Closed polls cannot be reactivated.",
      confirmLabel: "Close poll",
      tone: "ink",
      onConfirm: () => runClose(poll),
    });
  };

  // Delete draft poll
  const runDelete = async (poll) => {
    setDialog(null);
    setActionId(poll.id);

    try {
      await deleteReaderPoll(poll.id);

      toast.success("Draft poll deleted successfully.");

      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = (poll) => {
    if (actionId !== null) return;

    if (poll.status !== "draft" || getPollVotes(poll) > 0) {
      return toast.error("Only draft polls without votes can be deleted.");
    }

    setDialog({
      title: "Delete this draft poll?",
      message: "The draft will be permanently deleted. This can’t be undone.",
      confirmLabel: "Delete poll",
      tone: "brand",
      onConfirm: () => runDelete(poll),
    });
  };

  const handleEditorSaved = async () => {
    setEditorOpen(false);
    setEditingPoll(null);
    setRefreshKey((value) => value + 1);
  };

  const closeEditor = () => {
    if (editorLoading) return;

    setEditorOpen(false);
    setEditingPoll(null);
  };

  const FILTERS = [
    { value: "all", label: "All polls", count: stats.total },
    { value: "active", label: "Active", count: stats.active },
    { value: "draft", label: "Drafts", count: stats.draft },
    { value: "closed", label: "Closed", count: stats.closed },
  ];

  const summary =
    loading && !polls.length
      ? "Loading reader polls…"
      : `${formatNumber(stats.total)} ${stats.total === 1 ? "poll" : "polls"} and ${formatNumber(stats.votes)} ${stats.votes === 1 ? "vote" : "votes"} across all of them.`;

  return (
    <div className="box-border flex w-full max-w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Reader Poll
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary} Create polls, manage voting and monitor audience
            responses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshPolls}
            disabled={loading || refreshing}
            aria-label="Refresh polls"
            title="Refresh polls"
            className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={loading || refreshing ? "animate-spin" : ""}
            />
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            <Plus size={17} strokeWidth={2.4} />
            Create poll
          </button>
        </div>
      </div>

      {/* LIVE POLL */}

      <LivePollCard
        poll={livePoll}
        loading={loading && !polls.length}
        draftCount={stats.draft}
        closing={livePoll ? actionId === livePoll.id : false}
        onResults={openResults}
        onClose={handleClosePoll}
        onCreate={openCreateModal}
        onShowDrafts={() => setStatusFilter("draft")}
      />

      {/* POLL LIBRARY */}

      <section className="box-border w-full max-w-full min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <div className="box-border flex w-full min-w-0 flex-col gap-5 border-b border-[#eceef1] p-4 sm:p-6">
          <div
            role="group"
            aria-label="Filter by status"
            className="-mx-1 flex w-full min-w-0 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTERS.map((filter) => {
              const active = statusFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(filter.value)}
                  className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                    active
                      ? "bg-[#16181d] text-white"
                      : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                  }`}
                >
                  {filter.label}

                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      active ? "bg-white/15 text-white" : "bg-white text-[#8a909b]"
                    }`}
                  >
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            {/* Full-width mobile search */}
            <div
              className={`box-border flex h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-full bg-[#f1f2f5] px-3.5 text-[#8a909b] transition-all duration-200 focus-within:bg-white focus-within:text-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)] sm:gap-3 sm:pl-4 sm:pr-2`}
            >
              <Search size={18} className="shrink-0" aria-hidden="true" />

              <input
                type="search"
                placeholder="Search by question or poll number"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search polls"
                className="h-full w-0 min-w-0 flex-1 appearance-none bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  title="Clear search"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:w-auto"
              >
                <RotateCcw size={14} />
                Clear filters
              </button>
            )}
          </div>
        </div>

        <PollsTable
          polls={filteredPolls}
          loading={loading}
          actionId={actionId}
          editorLoading={editorLoading}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
          onCreate={openCreateModal}
          onResults={openResults}
          onEdit={openEditModal}
          onActivate={handleActivate}
          onClose={handleClosePoll}
          onDelete={handleDelete}
        />

        <div className="flex flex-col gap-2 border-t border-[#eceef1] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[13px] text-[#7d8491]">
            Showing{" "}
            <strong className="font-extrabold text-[#16181d]">
              {filteredPolls.length}
            </strong>{" "}
            of{" "}
            <strong className="font-extrabold text-[#16181d]">
              {polls.length}
            </strong>{" "}
            polls
          </p>

          <span className="text-[12.5px] text-[#8a909b]">
            Only one reader poll can be active at a time.
          </span>
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}
      {editorOpen && (
        <PollEditorModal
          poll={editingPoll}
          onClose={closeEditor}
          onSaved={handleEditorSaved}
        />
      )}

      {/* RESULTS MODAL */}
      {selectedPoll && (
        <PollResultsModal
          poll={selectedPoll}
          loading={resultsLoading}
          onClose={() => setSelectedPoll(null)}
        />
      )}

      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}