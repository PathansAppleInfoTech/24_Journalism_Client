import { useEffect } from "react";

import { X } from "lucide-react";

import PollStatusBadge from "./PollStatusBadge";

import {
  formatDate,
  formatNumber,
  getOptionPercentage,
  getPollVotes,
} from "./pollHelpers";

import { headingFont } from "../articles/articleEditorStyles";

export default function PollResultsModal({ poll, loading = false, onClose }) {
  // Esc closes the modal
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const totalVotes = getPollVotes(poll);
  const options = poll.options || [];

  const percentages = options.map((option) =>
    getOptionPercentage(option, totalVotes)
  );

  const topPercentage = Math.max(...percentages, 0);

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
        aria-labelledby="rp-results-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="rp-results-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Poll results
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">Poll #{poll.id}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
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
              <div className="rounded-2xl bg-[#f7f8fa] p-6">
                <span className="text-[12px] font-bold text-[#8a909b]">
                  Question
                </span>

                <h3 className="mt-2 break-words text-[18px] font-bold leading-snug text-[#16181d]">
                  {poll.question}
                </h3>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white p-5 ring-1 ring-[#e6e8ec]">
                  <strong
                    className={`${headingFont} block text-[38px] font-bold leading-none text-[#16181d]`}
                  >
                    {formatNumber(totalVotes)}
                  </strong>

                  <span className="mt-2 block text-[12.5px] font-semibold text-[#7d8491]">
                    Total votes
                  </span>
                </div>

                <div className="flex flex-col justify-between rounded-2xl bg-white p-5 ring-1 ring-[#e6e8ec]">
                  <PollStatusBadge status={poll.status} />

                  <span className="mt-2 block text-[12.5px] font-semibold text-[#7d8491]">
                    Poll status
                  </span>
                </div>
              </div>

              <h3
                className={`${headingFont} mb-5 mt-8 text-[24px] font-bold leading-none text-[#16181d]`}
              >
                Voting breakdown
              </h3>

              <ol className="flex flex-col gap-6">
                {options.map((option, index) => {
                  const percentage = percentages[index];
                  const leading = totalVotes > 0 && percentage === topPercentage;

                  return (
                    <li key={option.id || index}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[12px] font-extrabold text-[#626a76]">
                            {index + 1}
                          </span>

                          <strong className="break-words pt-0.5 text-[14px] font-bold leading-snug text-[#252a32]">
                            {option.option_text}
                          </strong>
                        </div>

                        <div className="flex shrink-0 items-baseline gap-2.5 pt-0.5">
                          <span className="text-[13px] font-extrabold tabular-nums text-[#16181d]">
                            {formatNumber(option.votes)}
                          </span>

                          <span className="w-14 text-right text-[13px] font-semibold tabular-nums text-[#7d8491]">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#f1f2f5]">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ${
                            leading ? "bg-[#ce2638]" : "bg-[#c3c8d1]"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, percentage))}%`,
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>

              {totalVotes === 0 && (
                <div className="mt-6 rounded-2xl border border-dashed border-[#d9dce2] px-4 py-6 text-center text-[13px] text-[#8a909b]">
                  No votes have been recorded for this poll yet.
                </div>
              )}

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#eceef1] pt-5 text-[12.5px] text-[#8a909b]">
                <span>Created by: {poll.created_by_name || "—"}</span>
                <span>Created: {formatDate(poll.created_at)}</span>
                <span>Updated: {formatDate(poll.updated_at)}</span>
              </div>
            </div>

            <footer className="flex justify-end border-t border-[#eceef1] px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
              >
                Close
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  );
}