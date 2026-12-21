export const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "rejected", label: "Rejected" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export const SORT_OPTIONS = [
  { value: "recent", label: "Recently updated" },
  { value: "oldest", label: "Oldest first" },
  { value: "views", label: "Most viewed" },
  { value: "published", label: "Recently published" },
];

export const statusStyles = {
  published: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
  draft: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
  in_review: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
  rejected: { pill: "bg-[#fff0f1] text-[#b82a3a]", dot: "bg-[#ce2638]" },
  scheduled: { pill: "bg-[#edf3ff] text-[#3562b0]", dot: "bg-[#2f6fe4]" },
  archived: { pill: "bg-[#f1eff6] text-[#6c5d85]", dot: "bg-[#8a78a8]" },
};

export function normalizeStatus(status) {
  const normalized = String(status || "draft")
    .toLowerCase()
    .replace(/\s+/g, "_");

  return statusStyles[normalized] ? normalized : "draft";
}

export function getStatusLabel(status) {
  const key = normalizeStatus(status);

  return (
    STATUS_OPTIONS.find((option) => option.value === key)?.label || "Draft"
  );
}