export const EMPTY_OPTIONS = ["", "", "", ""];

export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

export const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const formatNumber = (value) => Number(value || 0).toLocaleString("en-IN");

export const getStatusLabel = (status) => {
  const labels = {
    draft: "Draft",
    active: "Active",
    closed: "Closed",
  };

  return labels[status] || status || "Unknown";
};

export const getPollVotes = (poll) =>
  Number(
    poll?.total_votes ??
      (poll?.options || []).reduce(
        (total, option) => total + Number(option.votes || 0),
        0
      )
  );

export const getOptionPercentage = (option, totalVotes) => {
  if (option?.percentage !== undefined) {
    return Number(option.percentage) || 0;
  }

  const votes = Number(option?.votes || 0);

  return totalVotes ? Math.round((votes / totalVotes) * 1000) / 10 : 0;
};

export const STATUS_STYLES = {
  draft: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
  active: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
  closed: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
  unknown: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
};