import { useEffect } from "react";

import { X, Check, Trash2, LoaderCircle, Ban } from "lucide-react";

import CommentStatusBadge from "./CommentStatusBadge";
import { formatDate, getInitials } from "./commentHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function CommentDetailsModal({
  comment,
  loading = false,
  actionId = null,
  escapeEnabled = true,
  onClose,
  onStatusChange,
  onDelete,
}) {
  // Esc closes the modal, unless a confirmation is open on top of it
  useEffect(() => {
    if (!comment || !escapeEnabled || loading) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [comment, escapeEnabled, loading, onClose]);

  if (!comment) return null;

  const busy = actionId === comment.id;

  const meta = [
    { label: "Comment ID", value: `#${comment.id}` },
    { label: "Submitted on", value: formatDate(comment.created_at) },
    {
      label: "Article",
      value: comment.article_title || "Article unavailable",
      wide: true,
    },
  ];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="comments-detail-title"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="comments-detail-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Comment details
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Review the full comment before you moderate it.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        {loading ? (
          <div className="space-y-4 px-6 py-6 sm:px-7" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[15px] font-extrabold text-[#ce2638]">
                  {getInitials(comment.name)}
                </span>

                <div className="min-w-0">
                  <strong className="block text-[16px] font-bold text-[#16181d]">
                    {comment.name || "Anonymous"}
                  </strong>

                  <span className="mt-0.5 block break-words text-[13px] text-[#7d8491]">
                    {comment.email || "No email provided"}
                  </span>
                </div>

                <span className="ml-auto shrink-0">
                  <CommentStatusBadge status={comment.status} />
                </span>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4">
                {meta.map((item) => (
                  <div key={item.label} className={item.wide ? "col-span-2" : ""}>
                    <dt className="text-[12px] font-semibold text-[#8a909b]">
                      {item.label}
                    </dt>

                    <dd className="mt-1 break-words text-[13.5px] font-bold text-[#252a32]">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 rounded-2xl bg-[#f7f8fa] p-6">
                <span className="text-[12px] font-bold text-[#8a909b]">
                  Comment
                </span>

                <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-[1.8] text-[#343943]">
                  {comment.body || "No comment content."}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={() => onDelete(comment)}
                disabled={busy}
                className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 size={16} />
                Delete
              </button>

              <div className="flex items-center gap-3">
                {comment.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(comment, "rejected")}
                    disabled={busy}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#fff0f2] px-6 text-[13.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#ffe3e7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Ban size={16} />
                    Reject
                  </button>
                )}

                {comment.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => onStatusChange(comment, "approved")}
                    disabled={busy}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1f9d63] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(31,157,99,0.28)] transition-colors hover:bg-[#1a8754] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <Check size={16} strokeWidth={2.4} />
                    )}
                    Approve comment
                  </button>
                )}
              </div>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}