import {
  Image as ImageIcon,
  Video,
  Play,
  Copy,
  Trash2,
  FolderOpen,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";

import { headingFont } from "../articles/articleEditorStyles";

const formatBytes = (bytes = 0) => {
  if (!bytes) return "0 KB";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(
    index === 0 ? 0 : 1
  )} ${units[index]}`;
};

const isVideo = (item) =>
  item.type === "video" || String(item.mime_type || "").startsWith("video/");

const resolveUrl = (url) => {
  if (!url) return "";

  return url.startsWith("http") ? url : `${import.meta.env.VITE_API}${url}`;
};

// ============================================
// CLIPBOARD
// ============================================

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";

  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);

  if (!copied) {
    throw new Error("Clipboard copy was not successful.");
  }
}

async function handleCopyUrl(item) {
  if (!item.url) {
    toast.error("Media URL is unavailable.");
    return;
  }

  try {
    await copyTextToClipboard(resolveUrl(item.url));
    toast.success("Media URL copied.");
  } catch {
    toast.error("Could not copy the media URL.");
  }
}

// ============================================
// SKELETON
// ============================================

function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#e6e8ec]"
    >
      <div className="aspect-[4/3] animate-pulse bg-[#f1f2f5]" />

      <div className="space-y-3 p-4">
        <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-[#f1f2f5]" />
        <div className="h-3.5 w-1/2 animate-pulse rounded-full bg-[#f1f2f5]" />
      </div>
    </div>
  );
}

// ============================================
// MEDIA GRID
// ============================================

export default function MediaGrid({
  items = [],
  loading,
  deletingId,
  hasActiveFilters = false,
  onReset,
  onSelect,
  onDelete,
}) {
  if (loading) {
    return (
      <div
        className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
        aria-busy="true"
      >
        {Array.from({ length: 8 }).map((_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-10 text-center">
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <ImageIcon size={24} />
        </div>

        <h3
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          {hasActiveFilters ? "No files match these filters" : "No media yet"}
        </h3>

        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
          {hasActiveFilters
            ? "Try a different search, type or folder, or clear the filters."
            : "Upload your first images or videos using the area above."}
        </p>

        {hasActiveFilters && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <RotateCcw size={15} />
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
      {items.map((item) => {
        const video = isVideo(item);
        const preview = item.thumb_url || item.url;
        const name =
          item.original_name || item.filename || `Media #${item.id}`;

        return (
          <article
            key={item.id}
            className="group min-w-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#e6e8ec] transition-shadow hover:shadow-[0_14px_36px_rgba(18,22,31,0.08)]"
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => onSelect(item)}
                aria-label={`Preview ${name}`}
                className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden bg-[#f1f2f5] text-[#a3a9b4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ce2638]"
              >
                {video ? (
                  item.url ? (
                    <video
                      src={resolveUrl(item.url)}
                      poster={
                        item.thumb_url
                          ? resolveUrl(item.thumb_url)
                          : undefined
                      }
                      muted
                      preload="metadata"
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Video size={30} />
                  )
                ) : preview ? (
                  <img
                    src={resolveUrl(preview)}
                    alt={item.alt_text || item.original_name || ""}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon size={30} />
                )}

                {video && (
                  <span className="absolute grid h-12 w-12 place-items-center rounded-full bg-white/90 text-[#16181d] shadow">
                    <Play size={18} className="ml-0.5 fill-current" />
                  </span>
                )}

                <span className="absolute inset-0 grid place-items-center bg-[#14161b]/45 text-[13px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  View details
                </span>
              </button>

              {/* Media type */}

              <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#14161b]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                {video ? <Video size={11} /> : <ImageIcon size={11} />}
                {video ? "Video" : "Image"}
              </span>

              {/* COPY URL + DELETE */}

              <div className="absolute right-3 top-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(item)}
                  aria-label={`Copy URL for ${name}`}
                  title="Copy media URL"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#626a76] shadow transition hover:bg-[#16181d] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                >
                  <Copy size={15} />
                </button>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => onDelete(item)}
                  aria-label={`Delete ${name}`}
                  title="Delete"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#626a76] shadow transition hover:bg-[#ce2638] hover:text-white focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                >
                  {deletingId === item.id ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                </button>
              </div>
            </div>

            {/* MEDIA DETAILS */}

            <div className="p-4">
              <strong
                title={name}
                className="block truncate text-[13.5px] font-bold text-[#16181d]"
              >
                {name}
              </strong>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[#8a909b]">
                <span>{formatBytes(Number(item.size) || 0)}</span>

                {item.width && item.height && (
                  <span>
                    {item.width} × {item.height}
                  </span>
                )}
              </div>

              <span className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-semibold text-[#626a76]">
                <FolderOpen size={12} className="shrink-0" />
                <span className="truncate">
                  {item.folder || "Unassigned"}
                </span>
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}