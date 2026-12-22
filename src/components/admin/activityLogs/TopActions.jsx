import { useMemo } from "react";

import { formatAction, formatNumber } from "./logHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function TopActions({ items = [], loading = false }) {
  const maxCount = useMemo(
    () => Math.max(1, ...items.map((item) => Number(item.total || 0))),
    [items]
  );

  return (
    <section className="min-w-0 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Top actions
          </h2>

          <p className="mt-2 text-[13px] text-[#7d8491]">
            Most frequent actions in the last 30 days.
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-[#f1f2f5] px-3.5 py-1.5 text-[12px] font-bold text-[#626a76]">
          Top 10
        </span>
      </div>

      {loading ? (
        <div className="mt-7 space-y-5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-9 animate-pulse rounded-2xl bg-[#f1f2f5]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d9dce2] px-4 py-10 text-center text-[13px] text-[#8a909b]">
          No action data available.
        </div>
      ) : (
        <ol className="mt-7 flex flex-col gap-5">
          {items.map((item, index) => {
            const count = Number(item.total || 0);
            const percentage = Math.max(2, (count / maxCount) * 100);

            return (
              <li key={`${item.action}-${index}`}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate text-[14px] font-semibold text-[#343943]">
                    {formatAction(item.action)}
                  </span>

                  <strong className="shrink-0 text-[14px] font-extrabold tabular-nums text-[#16181d]">
                    {formatNumber(count)}
                  </strong>
                </div>

                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#f1f2f5]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      index === 0 ? "bg-[#ce2638]" : "bg-[#c3c8d1]"
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}