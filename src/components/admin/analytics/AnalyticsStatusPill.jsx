import { getStatusStyle } from "./analyticsHelpers";

export default function AnalyticsStatusPill({ status }) {
  const style = getStatusStyle(status);

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold capitalize ${style.pill}`}
    >
      <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {String(status || "Unknown").replace(/_/g, " ")}
    </span>
  );
}