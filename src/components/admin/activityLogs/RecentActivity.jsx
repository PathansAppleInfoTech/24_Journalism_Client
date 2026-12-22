import { formatAction, formatDateTime, getUserName } from "./logHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function RecentActivity({ items = [], loading = false }) {
  return (
    <section className="min-w-0 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Recent activity
          </h2>

          <p className="mt-2 text-[13px] text-[#7d8491]">
            The latest recorded activities.
          </p>
        </div>

        <span className="shrink-0 rounded-full bg-[#f1f2f5] px-3.5 py-1.5 text-[12px] font-bold text-[#626a76]">
          Latest 10
        </span>
      </div>

      {loading ? (
        <div className="mt-7 space-y-4" aria-busy="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d9dce2] px-4 py-10 text-center text-[13px] text-[#8a909b]">
          No recent activity available.
        </div>
      ) : (
        <ol className="relative mt-6">
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-[7px] top-3 w-px bg-[#e6e8ec]"
          />

          {items.map((item) => (
            <li key={item.id} className="relative flex gap-4 pb-5 last:pb-0">
              <span className="relative z-10 mt-1.5 h-[15px] w-[15px] shrink-0 rounded-full border-[3px] border-[#ce2638] bg-white" />

              <div className="min-w-0 flex-1">
                <strong className="block truncate text-[14px] font-bold text-[#16181d]">
                  {formatAction(item.action)}
                </strong>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#7d8491]">
                  <span>{getUserName(item.user_name)}</span>

                  {item.entity_type && (
                    <span className="rounded-full bg-[#f4f5f7] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#626a76]">
                      {item.entity_type}
                    </span>
                  )}
                </div>

                <time className="mt-1 block text-[12px] text-[#a3a9b4]">
                  {formatDateTime(item.created_at)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}