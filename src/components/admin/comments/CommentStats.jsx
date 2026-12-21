import { MessageSquare, Clock3, CheckCircle2, XCircle } from "lucide-react";

import { headingFont } from "../articles/articleEditorStyles";

const TILES = [
  {
    value: "all",
    label: "All comments",
    key: "total",
    icon: MessageSquare,
    tone: "bg-[#eef1fb] text-[#5266a6]",
  },
  {
    value: "pending",
    label: "Pending review",
    key: "pending",
    icon: Clock3,
    tone: "bg-[#fff6e9] text-[#c48324]",
  },
  {
    value: "approved",
    label: "Approved",
    key: "approved",
    icon: CheckCircle2,
    tone: "bg-[#eaf8f0] text-[#1f9d63]",
  },
  {
    value: "rejected",
    label: "Rejected",
    key: "rejected",
    icon: XCircle,
    tone: "bg-[#fff0f2] text-[#ce2638]",
  },
];

// The tiles double as the status filter.
export default function CommentStats({ stats, status, onSelect }) {
  return (
    <div
      role="group"
      aria-label="Filter comments by status"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {TILES.map((tile) => {
        const Icon = tile.icon;
        const active = status === tile.value;

        return (
          <button
            key={tile.value}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(tile.value)}
            className={`flex items-center gap-4 rounded-2xl p-5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2 ${
              active
                ? "bg-[#16181d] text-white"
                : "bg-white ring-1 ring-[#e6e8ec] hover:shadow-[0_14px_36px_rgba(18,22,31,0.08)]"
            }`}
          >
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${
                active ? "bg-white/10 text-white" : tile.tone
              }`}
            >
              <Icon size={21} strokeWidth={1.8} />
            </span>

            <span className="min-w-0">
              <strong
                className={`${headingFont} block text-[36px] font-bold leading-none tracking-[0.2px] ${
                  active ? "text-white" : "text-[#16181d]"
                }`}
              >
                {Number(stats[tile.key] || 0).toLocaleString("en-IN")}
              </strong>

              <span
                className={`mt-1.5 block text-[13px] font-semibold ${
                  active ? "text-white/70" : "text-[#7d8491]"
                }`}
              >
                {tile.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}