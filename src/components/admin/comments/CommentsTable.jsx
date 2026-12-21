import {
  Eye,
  Check,
  X,
  Trash2,
  LoaderCircle,
  MessageSquare,
  RotateCcw,
} from "lucide-react";

import CommentStatusBadge from "./CommentStatusBadge";
import { formatDate, getInitials } from "./commentHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

const actionButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45";

function SkeletonRow() {
  return (
    <tr aria-hidden="true">
      <td className="px-4 py-4 first:pl-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="w-32 space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
            <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#f1f2f5]" />
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <div className="w-64 space-y-2">
          <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-[#f1f2f5]" />
        </div>
      </td>

      {[0, 1, 2, 3].map((cell) => (
        <td key={cell} className="px-4 py-4 last:pr-6">
          <div className="h-3.5 w-20 animate-pulse rounded-full bg-[#f1f2f5]" />
        </td>
      ))}
    </tr>
  );
}

export default function CommentsTable({
  comments = [],
  loading = false,
  actionId = null,
  hasActiveFilters = false,
  onReset,
  onView,
  onStatusChange,
  onDelete,
}) {
  if (!loading && comments.length === 0) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <MessageSquare size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          {hasActiveFilters ? "No comments match" : "No comments yet"}
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "Try a different status or search term, or clear the filters."
            : "Reader comments will appear here when they are submitted."}
        </p>

        {hasActiveFilters && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table
        className="w-full min-w-[1000px] border-separate border-spacing-0 text-left"
        aria-busy={loading}
      >
        <thead>
          <tr>
            <th className={headingCell}>Reader</th>
            <th className={headingCell}>Comment</th>
            <th className={headingCell}>Article</th>
            <th className={headingCell}>Date</th>
            <th className={headingCell}>Status</th>
            <th className={headingCell}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {loading
            ? Array.from({ length: 6 }).map((_, index) => (
                <SkeletonRow key={index} />
              ))
            : comments.map((comment) => {
                const busy = actionId === comment.id;

                return (
                  <tr
                    key={comment.id}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >
                    <td className={bodyCell}>
                      <div className="flex min-w-[190px] items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[12px] font-extrabold text-[#ce2638]">
                          {getInitials(comment.name)}
                        </span>

                        <div className="min-w-0">
                          <strong className="block max-w-[160px] truncate text-[13.5px] font-bold text-[#16181d]">
                            {comment.name || "Anonymous"}
                          </strong>

                          <span className="mt-0.5 block max-w-[160px] truncate text-[12px] text-[#8a909b]">
                            {comment.email || "No email provided"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className={bodyCell}>
                      <button
                        type="button"
                        onClick={() => onView(comment)}
                        title="View full comment"
                        className="line-clamp-2 max-w-[360px] text-left text-[13.5px] leading-relaxed text-[#4b535e] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                      >
                        {comment.body}
                      </button>
                    </td>

                    <td className={bodyCell}>
                      <div className="max-w-[220px]">
                        <strong className="line-clamp-2 text-[13px] font-bold leading-snug text-[#343943]">
                          {comment.article_title || "Article unavailable"}
                        </strong>

                        <span className="mt-0.5 block text-[12px] text-[#8a909b]">
                          Article #{comment.article_id || "—"}
                        </span>
                      </div>
                    </td>

                    <td className={bodyCell}>
                      <span className="whitespace-nowrap text-[13px] font-medium text-[#626a76]">
                        {formatDate(comment.created_at)}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <CommentStatusBadge status={comment.status} />
                    </td>

                    <td className={bodyCell}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onView(comment)}
                          title="View comment"
                          aria-label={`View comment from ${comment.name || "this reader"}`}
                          className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#e7e9ed] hover:text-[#16181d]`}
                        >
                          <Eye size={16} />
                        </button>

                        {comment.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => onStatusChange(comment, "approved")}
                            disabled={busy}
                            title="Approve comment"
                            aria-label="Approve comment"
                            className={`${actionButton} bg-[#eaf8f0] text-[#1b7f50] hover:bg-[#d9f1e3]`}
                          >
                            <Check size={17} strokeWidth={2.4} />
                          </button>
                        )}

                        {comment.status !== "rejected" && (
                          <button
                            type="button"
                            onClick={() => onStatusChange(comment, "rejected")}
                            disabled={busy}
                            title="Reject comment"
                            aria-label="Reject comment"
                            className={`${actionButton} bg-[#fff0f2] text-[#ce2638] hover:bg-[#ffe3e7]`}
                          >
                            <X size={17} strokeWidth={2.4} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onDelete(comment)}
                          disabled={busy}
                          title="Delete comment"
                          aria-label="Delete comment"
                          className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#fff0f2] hover:text-[#ce2638]`}
                        >
                          {busy ? (
                            <LoaderCircle size={15} className="animate-spin" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}