import { BarChart3, Plus, Square, LoaderCircle, FileText } from "lucide-react";

import {
  formatNumber,
  getOptionPercentage,
  getPollVotes,
} from "./pollHelpers";

import { headingFont } from "../articles/articleEditorStyles";

export default function LivePollCard({
  poll,
  loading = false,
  draftCount = 0,
  closing = false,
  onResults,
  onClose,
  onCreate,
  onShowDrafts,
}) {
  if (loading) {
    return (
      <section
        aria-busy="true"
        className="rounded-[28px] bg-[#14161b] p-6 sm:p-9"
      >
        <div className="h-5 w-24 animate-pulse rounded-full bg-white/10" />
        <div className="mt-6 h-12 w-2/3 animate-pulse rounded-2xl bg-white/10" />
        <div className="mt-8 space-y-4">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-8 animate-pulse rounded-full bg-white/10" />
          ))}
        </div>
      </section>
    );
  }

  if (!poll) {
    return (
      <section className="rounded-[28px] bg-[#14161b] p-6 text-white sm:p-9">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12.5px] font-bold text-white/70">
          <i className="h-2 w-2 rounded-full bg-white/40" />
          Not live
        </span>

        <h2
          className={`${headingFont} mt-5 text-[40px] font-bold leading-[1.02] tracking-[0.2px] sm:text-[48px]`}
        >
          No poll is live right now.
        </h2>

        <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-[#a5acb8]">
          Readers only see a poll while one is active.{" "}
          {draftCount > 0
            ? `You have ${draftCount} ${draftCount === 1 ? "draft" : "drafts"} ready to go live.`
            : "Create a poll to start collecting responses."}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.35)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Plus size={17} strokeWidth={2.4} />
            Create poll
          </button>

          {draftCount > 0 && (
            <button
              type="button"
              onClick={onShowDrafts}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-[14px] font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <FileText size={16} />
              Review drafts
            </button>
          )}
        </div>
      </section>
    );
  }

  const totalVotes = getPollVotes(poll);
  const options = poll.options || [];

  const percentages = options.map((option) =>
    getOptionPercentage(option, totalVotes)
  );

  const topPercentage = Math.max(...percentages, 0);

  return (
    <section className="rounded-[28px] bg-[#14161b] p-6 text-white sm:p-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12.5px] font-bold">
          <i className="h-2 w-2 animate-pulse rounded-full bg-[#ff7b89]" />
          Live now
        </span>

        <span className="text-[13px] font-semibold text-white/60">
          Poll #{poll.id}
        </span>
      </div>

      <h2
        className={`${headingFont} mt-5 text-white max-w-3xl break-words text-[36px] font-bold leading-[1.05] tracking-[0.2px] sm:text-[46px]`}
      >
        {poll.question}
      </h2>

      <div className="mt-8 flex flex-col gap-5">
        {options.map((option, index) => {
          const percentage = percentages[index];
          const leading = totalVotes > 0 && percentage === topPercentage;

          return (
            <div key={option.id || index}>
              <div className="flex items-baseline justify-between gap-4 text-[14px]">
                <span className="min-w-0 break-words font-semibold text-white/90">
                  {option.option_text}
                </span>

                <span className="flex shrink-0 items-baseline gap-2.5">
                  <span className="text-[12.5px] font-semibold text-white/50">
                    {formatNumber(option.votes)} votes
                  </span>

                  <strong className="w-14 text-right text-[15px] font-extrabold tabular-nums">
                    {percentage.toFixed(1)}%
                  </strong>
                </span>
              </div>

              <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-[width] duration-500 ${
                    leading ? "bg-[#ff7b89]" : "bg-white/40"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
        <p className="text-[14px] text-white/70">
          <strong
            className={`${headingFont} mr-2 text-[30px] font-bold leading-none text-white`}
          >
            {formatNumber(totalVotes)}
          </strong>
          {totalVotes === 1 ? "vote so far" : "votes so far"}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onResults(poll)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-[13.5px] font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <BarChart3 size={16} />
            View results
          </button>

          <button
            type="button"
            onClick={() => onClose(poll)}
            disabled={closing}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-[13.5px] font-bold text-[#ff8a96] transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {closing ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Square size={14} className="fill-current" />
            )}
            Close poll
          </button>
        </div>
      </div>
    </section>
  );
}