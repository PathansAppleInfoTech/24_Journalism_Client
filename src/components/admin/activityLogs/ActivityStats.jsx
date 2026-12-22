import { Activity, CalendarDays, CalendarRange, Users } from "lucide-react";

import { formatNumber } from "./logHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const TILES = [
  {
    key: "total",
    label: "Total activities",
    note: "All recorded activity",
    icon: Activity,
    tone: "bg-[#fff0f2] text-[#ce2638]",
  },
  {
    key: "today",
    label: "Today",
    note: "Activities recorded today",
    icon: CalendarDays,
    tone: "bg-[#eef4ff] text-[#2f6fe4]",
  },
  {
    key: "last_7_days",
    label: "Last 7 days",
    note: "Activity during the past week",
    icon: CalendarRange,
    tone: "bg-[#eaf8f0] text-[#1f9d63]",
  },
  {
    key: "users_active_today",
    label: "Active users today",
    note: "Unique users active today",
    icon: Users,
    tone: "bg-[#fff6e9] text-[#c48324]",
  },
];

export default function ActivityStats({ stats, loading = false }) {
  return (
    <section
      aria-label="Activity statistics"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {TILES.map((tile) => {
        const Icon = tile.icon;

        return (
          <article
            key={tile.key}
            className="flex min-h-[160px] flex-col justify-between rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec]"
          >
            <span
              className={`grid h-12 w-12 place-items-center rounded-full ${tile.tone}`}
            >
              <Icon size={21} strokeWidth={1.8} />
            </span>

            <div className="mt-5 flex flex-col gap-1.5">
              {loading ? (
                <span
                  className="block h-9 w-24 animate-pulse rounded-full bg-[#eef0f3]"
                  aria-label="Loading"
                />
              ) : (
                <strong
                  className={`${headingFont} text-[42px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                >
                  {formatNumber(stats?.[tile.key])}
                </strong>
              )}

              <span className="text-[14px] font-bold text-[#343943]">
                {tile.label}
              </span>

              <span className="text-[12.5px] text-[#7d8491]">{tile.note}</span>
            </div>
          </article>
        );
      })}
    </section>
  );
}