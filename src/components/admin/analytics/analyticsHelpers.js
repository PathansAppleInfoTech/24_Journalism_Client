export const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const getDateRange = (days) => {
  const today = new Date();
  const from = new Date();

  from.setDate(from.getDate() - (days - 1));

  return {
    date_from: getLocalDateString(from),
    date_to: getLocalDateString(today),
  };
};

export const formatNumber = (value) => {
  const number = Number(value || 0);

  return Number.isFinite(number) ? number.toLocaleString("en-IN") : "0";
};

export const formatDate = (value, options = {}) => {
  if (!value) return "—";

  // MySQL DATE values may arrive as YYYY-MM-DD. Parse them locally to
  // avoid shifting the visible day because of timezone conversion.
  const dateString = String(value).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);

  let date;

  if (match) {
    date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: options.month || "short",
    year: options.year === false ? undefined : "numeric",
  });
};

export const formatDateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const STATUS_STYLES = {
  published: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
  draft: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
  scheduled: { pill: "bg-[#edf3ff] text-[#3562b0]", dot: "bg-[#2f6fe4]" },
  in_review: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
  archived: { pill: "bg-[#f1eff6] text-[#6c5d85]", dot: "bg-[#8a78a8]" },
  other: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
};

export const getStatusStyle = (status) =>
  STATUS_STYLES[String(status || "").toLowerCase()] || STATUS_STYLES.other;