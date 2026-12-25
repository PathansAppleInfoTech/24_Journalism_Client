import { useEffect, useState } from "react";

import {
  Image as ImageIcon,
  Video,
  X,
  Search,
  Check,
  LoaderCircle,
  FolderOpen,
} from "lucide-react";

import { getAdminMedia } from "../../../services/admin/articleService";

import { headingFont } from "./articleEditorStyles";

function normalizeMedia(response) {
  const data = response?.data || response || {};

  const items =
    data.media ||
    data.items ||
    data.files ||
    data.data?.media ||
    data.data?.items ||
    (Array.isArray(data.data) ? data.data : []) ||
    (Array.isArray(data) ? data : []);

  return Array.isArray(items) ? items : [];
}

export default function ArticleMediaPicker({
  type = "image",
  value,
  onSelect,
  buttonLabel = "Choose from media library",
}) {
  const [open, setOpen] = useState(false);
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (!open) return undefined;

    const controller = new AbortController();

    const loadMedia = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getAdminMedia(
          {
            type,
            page: 1,
            limit: 100,
          },
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        setMedia(
          normalizeMedia(response).filter(
            (item) => !item.type || item.type === type
          )
        );
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError"
        ) {
          return;
        }

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load media library."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadMedia();

    return () => controller.abort();
  }, [open, type]);

  // Esc closes the picker
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const filteredMedia = media.filter((item) => {
    const name = [item.original_name, item.filename, item.alt_text]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return name.includes(search.toLowerCase());
  });

  const selectMedia = (item) => {
    setSelectedId(item.id);

    onSelect({
      ...item,
      id: item.id,
      url: item.url,
    });

    setOpen(false);
  };

  return (
    <>
      <div className="flex min-w-0 flex-col gap-3">
        {value?.url ? (
          <div className="flex min-w-0 items-center gap-4 rounded-2xl bg-[#f7f8fa] p-3">
            {type === "image" ? (
              <img
                src={`${import.meta.env.VITE_API}${value.thumb_url || value.url}`}
                alt={value.alt_text || "Selected image"}
                className="h-[72px] w-24 shrink-0 rounded-xl bg-[#eceef1] object-cover"
              />
            ) : (
              <div className="grid h-[72px] w-24 shrink-0 place-items-center rounded-xl bg-[#eceef1] text-[#626a76]">
                <Video size={22} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <strong className="block truncate text-[13.5px] font-bold text-[#252a32]">
                {value.original_name ||
                  value.filename ||
                  `Media #${value.id}`}
              </strong>

              <span className="mt-0.5 block text-[12px] text-[#8a909b]">
                Selected from media library
              </span>
            </div>

            <button
              type="button"
              aria-label="Remove selected media"
              onClick={() => {
                onSelect(null);
                setSelectedId(null);
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#8a909b] ring-1 ring-[#e6e8ec] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="flex min-h-[120px] items-center justify-center gap-3 rounded-2xl border border-dashed border-[#d9dce2] bg-[#fafbfc] text-[#8a909b]">
            {type === "image" ? (
              <ImageIcon size={21} />
            ) : (
              <Video size={21} />
            )}

            <span className="text-[13px] font-semibold">
              No {type} selected
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-[#f1f2f5] px-5 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
        >
          <FolderOpen size={15} />
          {value ? "Change media" : buttonLabel}
        </button>
      </div>

      {open && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
          className="fixed inset-0 z-[250] grid place-items-center bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-media-modal-title"
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
          >
            <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-7">
              <div>
                <h2
                  id="article-media-modal-title"
                  className={`${headingFont} text-[30px] font-bold capitalize leading-none text-[#16181d]`}
                >
                  Select {type}
                </h2>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  Choose existing media from your library.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close media selector"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
              >
                <X size={18} />
              </button>
            </header>

            <div className="px-6 py-4 sm:px-7">
              <div className="flex h-11 items-center gap-3 rounded-full bg-[#f1f2f5] px-4 text-[#8a909b] transition focus-within:bg-white focus-within:text-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]">
                <Search size={17} className="shrink-0" />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search media"
                  aria-label="Search media"
                  autoFocus
                  className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] [&::-webkit-search-cancel-button]:hidden"
                />
              </div>
            </div>

            <div className="min-h-[240px] flex-1 overflow-y-auto px-6 pb-6 sm:px-7">
              {loading ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-[13px] font-semibold text-[#8a909b]">
                  <LoaderCircle size={25} className="animate-spin" />
                  Loading media…
                </div>
              ) : error ? (
                <div className="mt-2 rounded-2xl bg-[#fff4f5] px-5 py-6 text-center text-[13.5px] font-semibold text-[#b42332] ring-1 ring-[#f6d3d8]">
                  {error}
                </div>
              ) : filteredMedia.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filteredMedia.map((item) => {
                    const isSelected =
                      String(selectedId ?? value?.id) === String(item.id);

                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => selectMedia(item)}
                        className={`min-w-0 rounded-2xl p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                          isSelected
                            ? "bg-[#fff0f2] ring-2 ring-[#ce2638]"
                            : "bg-white ring-1 ring-[#e6e8ec] hover:ring-[#ce2638]"
                        }`}
                      >
                        <div className="relative grid aspect-[5/4] w-full place-items-center overflow-hidden rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">
                          {type === "image" && item.url ? (
                            <img
                              src={`${import.meta.env.VITE_API}${item.thumb_url || item.url}`}
                              alt={item.alt_text || item.original_name || ""}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Video size={28} />
                          )}

                          {isSelected && (
                            <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-[#ce2638] text-white">
                              <Check size={14} />
                            </span>
                          )}
                        </div>

                        <span className="mt-2 block truncate text-[12.5px] font-bold text-[#343943]">
                          {item.original_name ||
                            item.filename ||
                            `Media #${item.id}`}
                        </span>

                        <small className="block text-[11.5px] text-[#8a909b]">
                          {item.width && item.height
                            ? `${item.width} × ${item.height}`
                            : type.toUpperCase()}
                        </small>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center">
                  <div className="mb-1 grid h-12 w-12 place-items-center rounded-full bg-[#f4f5f7] text-[#a3a9b4]">
                    <FolderOpen size={22} />
                  </div>

                  <strong className="text-[14px] font-bold text-[#343943]">
                    No media found
                  </strong>

                  <span className="max-w-[260px] text-[13px] leading-relaxed text-[#7d8491]">
                    Upload {type} files in the Media Library first, then
                    choose them here.
                  </span>
                </div>
              )}
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
              <span className="text-[13px] text-[#7d8491]">
                {filteredMedia.length} item
                {filteredMedia.length === 1 ? "" : "s"}
              </span>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-10 rounded-full bg-[#f1f2f5] px-5 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}