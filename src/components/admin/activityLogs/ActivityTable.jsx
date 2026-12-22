import { ArrowRight, History, AlertCircle } from "lucide-react";

import { formatAction, formatDateTime, getUserName } from "./logHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

export default function ActivityTable({
  logs = [],
  loading = false,
  error = "",
  hasActiveFilters = false,
  onRetry,
  onView,
}) {
  if (loading) {
    return (
      <div className="space-y-3 p-5 sm:p-6" aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <AlertCircle size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          Unable to load activity logs
        </h3>

        <p className="mt-3 max-w-[380px] text-[14px] leading-relaxed text-[#7d8491]">
          {error}
        </p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-6 h-11 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
        >
          Try again
        </button>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <History size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          No activity found
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "There are no activity records matching your filters."
            : "Recorded activity will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[900px] border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            <th className={headingCell}>Activity</th>
            <th className={headingCell}>User</th>
            <th className={headingCell}>Entity</th>
            <th className={headingCell}>IP address</th>
            <th className={headingCell}>Date and time</th>
            <th className={headingCell}>
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {logs.map((log) => (
            <tr
              key={log.id}
              className="group transition-colors hover:bg-[#fafbfc]"
            >
              <td className={bodyCell}>
                <span className="inline-flex max-w-[220px] truncate rounded-full bg-[#fff0f2] px-3 py-1.5 text-[12px] font-bold text-[#b32233]">
                  {formatAction(log.action)}
                </span>

                <small className="mt-1.5 block text-[11.5px] text-[#a3a9b4]">
                  Log #{log.id}
                </small>
              </td>

              <td className={bodyCell}>
                <div className="flex min-w-[190px] items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[12px] font-extrabold text-[#626a76]">
                    {(log.user_name || "?").trim().charAt(0).toUpperCase()}
                  </span>

                  <div className="min-w-0">
                    <strong className="block max-w-[170px] truncate text-[13.5px] font-bold text-[#16181d]">
                      {getUserName(log.user_name)}
                    </strong>

                    <small className="mt-0.5 block max-w-[170px] truncate text-[12px] text-[#8a909b]">
                      {log.user_email || "No email available"}
                    </small>
                  </div>
                </div>
              </td>

              <td className={bodyCell}>
                <span className="block text-[13px] font-semibold text-[#343943]">
                  {log.entity_type || "—"}
                </span>

                {log.entity_id !== null && log.entity_id !== undefined && (
                  <small className="mt-0.5 block text-[12px] text-[#8a909b]">
                    ID {log.entity_id}
                  </small>
                )}
              </td>

              <td className={bodyCell}>
                <code className="whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 font-mono text-[12px] text-[#626a76]">
                  {log.ip || "—"}
                </code>
              </td>

              <td className={bodyCell}>
                <span className="whitespace-nowrap text-[13px] font-medium text-[#626a76]">
                  {formatDateTime(log.created_at)}
                </span>
              </td>

              <td className={bodyCell}>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onView(log.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f4f5f7] px-4 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                  >
                    View
                    <ArrowRight size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}   