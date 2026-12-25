import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { RefreshCw } from "lucide-react";

import CommentStats from "../../components/admin/comments/CommentStats";
import CommentsToolbar from "../../components/admin/comments/CommentsToolbar";
import CommentsTable from "../../components/admin/comments/CommentsTable";
import CommentsPagination from "../../components/admin/comments/CommentsPagination";
import CommentDetailsModal from "../../components/admin/comments/CommentDetailsModal";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  PAGE_SIZE,
  getErrorMessage,
  getStatusLabel,
} from "../../components/admin/comments/commentHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getAdminComments,
  getAdminCommentById,
  updateCommentStatus,
  deleteComment,
} from "../../services/admin/commentService";

export default function Comments() {
  const [comments, setComments] = useState([]);

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedComment, setSelectedComment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [dialog, setDialog] = useState(null);

  const currentPage = pagination.page || 1;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const hasActiveFilters = status !== "all" || Boolean(search);

  // ============================================
  // DEBOUNCED SEARCH
  // ============================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());

      setPagination((current) => ({
        ...current,
        page: 1,
      }));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // ============================================
  // LOAD COMMENTS
  // ============================================

  useEffect(() => {
    let active = true;

    const loadComments = async () => {
      setLoading(true);

      try {
        const response = await getAdminComments({
          page: currentPage,
          limit: PAGE_SIZE,
          status,
          search,
        });

        if (!active) return;

        const data = response?.data || {};

        setComments(
          Array.isArray(data.comments) ? data.comments : []
        );

        setStats({
          total: Number(data.stats?.total || 0),
          pending: Number(data.stats?.pending || 0),
          approved: Number(data.stats?.approved || 0),
          rejected: Number(data.stats?.rejected || 0),
        });

        setPagination({
          page: Number(data.pagination?.page || currentPage),
          limit: Number(data.pagination?.limit || PAGE_SIZE),
          total: Number(data.pagination?.total || 0),
          totalPages: Math.max(
            1,
            Number(data.pagination?.totalPages || 1)
          ),
        });
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setComments([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadComments();

    return () => {
      active = false;
    };
  }, [currentPage, status, search, refreshKey]);

  const refresh = () => {
    setRefreshKey((value) => value + 1);
  };

  // ============================================
  // CHANGE COMMENT STATUS
  // ============================================

  const handleStatusChange = async (comment, newStatus) => {
    if (!comment?.id || actionId !== null) return;

    setActionId(comment.id);

    try {
      await updateCommentStatus(comment.id, newStatus);

      toast.success(
        `Comment ${getStatusLabel(newStatus).toLowerCase()} successfully.`
      );

      refresh();

      if (selectedComment?.id === comment.id) {
        setSelectedComment((current) =>
          current ? { ...current, status: newStatus } : current
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  // ============================================
  // DELETE COMMENT
  // ============================================

  const runDelete = async (comment) => {
    setDialog(null);
    setActionId(comment.id);

    try {
      await deleteComment(comment.id);

      toast.success("Comment deleted successfully.");

      if (selectedComment?.id === comment.id) {
        setSelectedComment(null);
      }

      if (comments.length === 1 && currentPage > 1) {
        setPagination((current) => ({
          ...current,
          page: current.page - 1,
        }));
      } else {
        refresh();
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = (comment) => {
    if (!comment?.id || actionId !== null) return;

    setDialog({
      title: "Delete this comment?",
      message: `The comment from ${comment.name || "this reader"} will be permanently deleted. This can’t be undone.`,
      confirmLabel: "Delete comment",
      tone: "brand",
      onConfirm: () => runDelete(comment),
    });
  };

  // ============================================
  // COMMENT DETAILS
  // ============================================

  const handleViewComment = async (comment) => {
    setSelectedComment(comment);
    setDetailLoading(true);

    try {
      const response = await getAdminCommentById(comment.id);

      setSelectedComment(response?.data || comment);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    if (!detailLoading) {
      setSelectedComment(null);
    }
  };

  // ============================================
  // FILTERS
  // ============================================

  const handleFilterChange = (newStatus) => {
    setStatus(newStatus);

    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  };

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    handleFilterChange("all");
  };

  // ============================================
  // PAGINATION
  // ============================================

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || loading) return;

    setPagination((current) => ({
      ...current,
      page,
    }));
  };

  const summary =
    loading && !comments.length
      ? "Loading comments…"
      : stats.pending > 0
        ? `${stats.pending.toLocaleString("en-IN")} ${
            stats.pending === 1 ? "comment is" : "comments are"
          } waiting for review.`
        : "No comments are waiting for review.";

  // ============================================
  // PAGE
  // ============================================

  return (
    <div className="box-border flex w-full max-w-full min-w-0 flex-col gap-6">

      <ConfirmDialog
        dialog={dialog}
        onCancel={() => setDialog(null)}
      />

      {/* PAGE HEAD */}

      <div className="flex w-full min-w-0 flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Comments
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary} Review, moderate and manage what readers submit.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh comments"
          title="Refresh comments"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      {/* COMMENT STATS */}

      <div className="w-full min-w-0">
        <CommentStats
          stats={stats}
          status={status}
          onSelect={handleFilterChange}
        />
      </div>

      {/* MODERATION QUEUE */}

      <section className="relative box-border w-full max-w-full min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">

        <CommentsToolbar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
        />

        <CommentsTable
          comments={comments}
          loading={loading}
          actionId={actionId}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
          onView={handleViewComment}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />

        <CommentsPagination
          total={pagination.total}
          currentPage={currentPage}
          totalPages={totalPages}
          loading={loading}
          onPageChange={handlePageChange}
        />

      </section>

      {/* DETAILS MODAL */}

      <CommentDetailsModal
        comment={selectedComment}
        loading={detailLoading}
        actionId={actionId}
        escapeEnabled={!dialog}
        onClose={closeDetails}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
      />

      <ConfirmDialog
        dialog={dialog}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}