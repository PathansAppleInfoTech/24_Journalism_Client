import { Check } from "lucide-react";

const API_BASE_URL = String(
  import.meta.env.VITE_API || import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

export const resolveMediaUrl = (value) => {
  if (!value) return "";

  const url = String(value).trim();

  if (/^(https?:)?\/\//i.test(url) || /^(data:|blob:)/i.test(url)) {
    return url;
  }

  const path = url.startsWith("/") ? url : `/${url}`;

  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
};

export default function MediaChoice({
  items = [],
  value,
  onChange,
  loading = false,
  emptyText = "No images are available in the media library yet.",
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2.5 p-1.5 sm:grid-cols-6" aria-busy="true">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="aspect-square animate-pulse rounded-xl bg-[#f1f2f5]"
          />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return <span className="text-[12px] text-[#8a909b]">{emptyText}</span>;
  }

  return (
    <div className="grid max-h-[220px] grid-cols-4 gap-2.5 overflow-y-auto p-1.5 sm:grid-cols-6">
      {items.map((item) => {
        const selected = String(item.id) === String(value);

        const name = item.original_name || item.filename || `Media #${item.id}`;

        return (
          <button
            type="button"
            key={item.id}
            title={name}
            aria-label={name}
            aria-pressed={selected}
            onClick={() => onChange(selected ? "" : String(item.id))}
            className={`relative aspect-square overflow-hidden rounded-xl bg-[#f1f2f5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed ${
              selected
                ? "ring-2 ring-[#ce2638] ring-offset-2"
                : "hover:opacity-85"
            }`}
          >
            <img
              src={resolveMediaUrl(item.thumb_url || item.url)}
              alt={item.alt_text || ""}
              loading="lazy"
              className="h-full w-full object-cover"
            />

            {selected && (
              <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#ce2638] text-white">
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}