import { STATUS_STYLES, getStatusLabel } from "./commentHelpers";

export default function CommentStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.unknown;

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${style.pill}`}
    >
      <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {getStatusLabel(status)}
    </span>
  );
}