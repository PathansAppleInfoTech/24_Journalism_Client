import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

const accents = {
  red: "bg-[#fff0f2] text-[#ce2638]",
  green: "bg-[#eaf8f0] text-[#1f9d63]",
  amber: "bg-[#fff6e9] text-[#c48324]",
  blue: "bg-[#eef4ff] text-[#2f6fe4]",
  purple: "bg-[#f3efff] text-[#7a5bd0]",
  orange: "bg-[#fff1e9] text-[#c86d35]",
};

const arrowBase =
  "grid shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#9aa1ac] transition-colors";

export default function DashboardStatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "red",
  to,
  size = "lg",
  loading = false,
}) {
  const tone = accents[accent] || accents.red;

  const Wrapper = to ? Link : "div";
  const wrapperProps = to ? { to } : {};

  const interactive = to
    ? "hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(18,22,31,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
    : "";

  const valueNode = loading ? (
    <span
      className="block h-9 w-24 animate-pulse rounded-full bg-[#eef0f3]"
      aria-label="Loading"
    />
  ) : (
    <strong className="font-[family-name:var(--admin-heading-font)] text-[44px] font-bold leading-none tracking-[0.2px] text-[#16181d]">
      {value ?? "—"}
    </strong>
  );

  /* Compact tile */
  if (size === "sm") {
    return (
      <Wrapper
        {...wrapperProps}
        className={`group flex items-center gap-4 rounded-2xl bg-white px-5 py-4 ring-1 ring-[#e6e8ec] transition ${interactive}`}
      >
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${tone}`}
        >
          {Icon && <Icon size={19} strokeWidth={1.8} />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            {loading ? (
              <span className="block h-6 w-14 animate-pulse rounded-full bg-[#eef0f3]" />
            ) : (
              <strong className="font-[family-name:var(--admin-heading-font)] text-[28px] font-bold leading-none text-[#16181d]">
                {value ?? "—"}
              </strong>
            )}
          </div>

          <span className="mt-1 block truncate text-[13px] font-semibold text-[#626a76]">
            {title}
          </span>
        </div>

        {to && (
          <span
            className={`${arrowBase} h-8 w-8 group-hover:bg-[#ce2638] group-hover:text-white`}
          >
            <ArrowUpRight size={15} />
          </span>
        )}
      </Wrapper>
    );
  }

  /* Large card */
  return (
    <Wrapper
      {...wrapperProps}
      className={`group flex min-h-[176px] flex-col justify-between rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] transition ${interactive}`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`grid h-12 w-12 place-items-center rounded-full ${tone}`}
        >
          {Icon && <Icon size={21} strokeWidth={1.8} />}
        </div>

        {to && (
          <span
            className={`${arrowBase} h-9 w-9 group-hover:bg-[#ce2638] group-hover:text-white`}
          >
            <ArrowUpRight size={16} />
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-1.5">
        {valueNode}

        <span className="text-[14px] font-bold text-[#343943]">{title}</span>

        {description && (
          <span className="text-[12.5px] leading-snug text-[#7d8491]">
            {description}
          </span>
        )}
      </div>
    </Wrapper>
  );
}