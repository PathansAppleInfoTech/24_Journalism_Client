import {
  BarChart3,
  Pencil,
  Radio,
  Square,
  Trash2,
  LoaderCircle,
  Plus,
  RotateCcw,
  Vote,
} from "lucide-react";

import PollStatusBadge from "./PollStatusBadge";
import { formatDate, formatNumber, getPollVotes } from "./pollHelpers";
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
        <div className="w-56 space-y-2.5">
          <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
          <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-[#f1f2f5]" />
        </div>
      </td>

      {[0, 1, 2, 3, 4].map((cell) => (
        <td key={cell} className="px-4 py-4 last:pr-6">
          <div className="h-3.5 w-20 animate-pulse rounded-full bg-[#f1f2f5]" />
        </td>
      ))}
    </tr>
  );
}

export default function PollsTable({
  polls = [],
  loading = false,
  actionId = null,
  editorLoading = false,
  hasActiveFilters = false,
  onReset,
  onCreate,
  onResults,
  onEdit,
  onActivate,
  onClose,
  onDelete,
}) {
  if (!loading && polls.length === 0) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <Vote size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          {hasActiveFilters ? "No polls found" : "No polls yet"}
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "Try a different status or search term, or clear the filters."
            : "Create your first reader poll to start collecting responses."}
        </p>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        ) : (
          <button
            type="button"
            onClick={onCreate}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            <Plus size={16} strokeWidth={2.4} />
            Create poll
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
            <th className={headingCell}>Poll question</th>
            <th className={headingCell}>Options</th>
            <th className={headingCell}>Votes</th>
            <th className={headingCell}>Status</th>
            <th className={headingCell}>Created</th>
            <th className={headingCell}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {loading
            ? Array.from({ length: 5 }).map((_, index) => (
                <SkeletonRow key={index} />
              ))
            : polls.map((poll) => {
                const totalVotes = getPollVotes(poll);
                const canEdit = poll.status !== "closed" && totalVotes === 0;
                const canDelete = poll.status === "draft" && totalVotes === 0;
                const busy = actionId === poll.id;

                return (
                  <tr
                    key={poll.id}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >
                    <td className={bodyCell}>
                      <div className="min-w-[240px] max-w-[340px]">
                        <strong className="line-clamp-2 break-words text-[14px] font-bold leading-snug text-[#16181d]">
                          {poll.question}
                        </strong>

                        <span className="mt-1 block text-[12px] text-[#8a909b]">
                          Poll #{poll.id}
                          {poll.created_by_name
                            ? `, ${poll.created_by_name}`
                            : ""}
                        </span>
                      </div>
                    </td>

                    <td className={bodyCell}>
                      <ol className="flex min-w-[190px] max-w-[250px] flex-col gap-1">
                        {(poll.options || []).map((option, index) => (
                          <li
                            key={option.id || index}
                            title={option.option_text}
                            className="truncate text-[12.5px] text-[#626a76]"
                          >
                            <span className="mr-1.5 font-bold text-[#a3a9b4]">
                              {index + 1}.
                            </span>
                            {option.option_text}
                          </li>
                        ))}
                      </ol>
                    </td>

                    <td className={bodyCell}>
                      <strong
                        className={`${headingFont} block text-[28px] font-bold leading-none text-[#16181d]`}
                      >
                        {formatNumber(totalVotes)}
                      </strong>

                      <span className="mt-1 block text-[12px] text-[#8a909b]">
                        {totalVotes === 1 ? "vote" : "votes"}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <PollStatusBadge status={poll.status} />
                    </td>

                    <td className={bodyCell}>
                      <span className="block max-w-[140px] text-[13px] font-medium leading-snug text-[#626a76]">
                        {formatDate(poll.created_at)}
                      </span>
                    </td>

                    <td className={bodyCell}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onResults(poll)}
                          title="View poll results"
                          aria-label={`View results for poll ${poll.id}`}
                          className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#e7e9ed] hover:text-[#16181d]`}
                        >
                          <BarChart3 size={16} />
                        </button>

                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(poll)}
                            disabled={editorLoading}
                            title="Edit poll"
                            aria-label={`Edit poll ${poll.id}`}
                            className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#e7e9ed] hover:text-[#16181d]`}
                          >
                            <Pencil size={15} />
                          </button>
                        )}

                        {poll.status === "draft" && (
                          <button
                            type="button"
                            onClick={() => onActivate(poll)}
                            disabled={busy}
                            title="Go live"
                            aria-label={`Activate poll ${poll.id}`}
                            className={`${actionButton} bg-[#eaf8f0] text-[#1b7f50] hover:bg-[#d9f1e3]`}
                          >
                            {busy ? (
                              <LoaderCircle size={15} className="animate-spin" />
                            ) : (
                              <Radio size={16} />
                            )}
                          </button>
                        )}

                        {poll.status === "active" && (
                          <button
                            type="button"
                            onClick={() => onClose(poll)}
                            disabled={busy}
                            title="Close poll"
                            aria-label={`Close poll ${poll.id}`}
                            className={`${actionButton} bg-[#fff0f2] text-[#ce2638] hover:bg-[#ffe3e7]`}
                          >
                            {busy ? (
                              <LoaderCircle size={15} className="animate-spin" />
                            ) : (
                              <Square size={13} className="fill-current" />
                            )}
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(poll)}
                            disabled={busy}
                            title="Delete draft"
                            aria-label={`Delete draft poll ${poll.id}`}
                            className={`${actionButton} bg-[#f4f5f7] text-[#626a76] hover:bg-[#fff0f2] hover:text-[#ce2638]`}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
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