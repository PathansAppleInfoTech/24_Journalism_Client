import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import {
  X,
  Copy,
  Trash2,
  LoaderCircle,
  Image as ImageIcon,
  Folder,
  FolderOpen,
  FolderPlus,
  ChevronDown,
  Check,
  Search,
} from "lucide-react";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
} from "../articles/articleEditorStyles";

const isVideo = (item) =>
  item?.type === "video" || String(item?.mime_type || "").startsWith("video/");

const resolveUrl = (url) => {
  if (!url) return "";

  return url.startsWith("http") ? url : `${import.meta.env.VITE_API}${url}`;
};

const formatBytes = (bytes = 0) => {
  if (!bytes) return "—";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(
    index === 0 ? 0 : 1
  )} ${units[index]}`;
};

// ============================================
// CUSTOM FOLDER PICKER
// ============================================

function FolderPicker({ folders = [], value, onChange }) {
  const wrapperRef = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState(null);

  const folderOptions = useMemo(() => {
    const uniqueFolders = new Set(
      (Array.isArray(folders) ? folders : [])
        .map((folderName) => String(folderName || "").trim())
        .filter(Boolean)
    );

    return [...uniqueFolders].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
  }, [folders]);

  const filteredFolders = useMemo(() => {
    const query = String(value || "").trim().toLocaleLowerCase();

    if (!query) return folderOptions;

    return folderOptions.filter((folderName) =>
      folderName.toLocaleLowerCase().includes(query)
    );
  }, [folderOptions, value]);

  const currentValue = String(value || "").trim();
  const hasExactMatch = folderOptions.some(
    (folderName) => folderName.toLocaleLowerCase() === currentValue.toLocaleLowerCase()
  );
  const showCreateOption = Boolean(currentValue) && !hasExactMatch;

  useEffect(() => {
    if (!isOpen) {
      setMenuPosition(null);
      return undefined;
    }

    const updatePosition = () => {
      const anchor = wrapperRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const edge = 12;
      const gap = 8;
      const belowSpace = window.innerHeight - rect.bottom - gap - edge;
      const aboveSpace = rect.top - gap - edge;
      const openUpward = belowSpace < 190 && aboveSpace > belowSpace;
      const availableSpace = Math.max(
        120,
        Math.min(280, openUpward ? aboveSpace : belowSpace)
      );
      const width = Math.min(
        Math.max(rect.width, 260),
        window.innerWidth - edge * 2
      );
      const left = Math.max(
        edge,
        Math.min(rect.left, window.innerWidth - width - edge)
      );
      const top = openUpward
        ? Math.max(edge, rect.top - gap - availableSpace)
        : Math.min(rect.bottom + gap, window.innerHeight - availableSpace - edge);

      setMenuPosition({ top, left, width, maxHeight: availableSpace });
    };

    const handleOutsidePointer = (event) => {
      const target = event.target;
      const clickedAnchor = wrapperRef.current?.contains(target);
      const clickedMenu = menuRef.current?.contains(target);

      if (!clickedAnchor && !clickedMenu) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.focus();
      }
    };

    updatePosition();
    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  const selectFolder = (folderName) => {
    onChange(folderName);
    setIsOpen(false);
  };

  const menu = isOpen && menuPosition && typeof document !== "undefined"
    ? createPortal(
        <div
          ref={menuRef}
          className="overflow-hidden rounded-2xl border border-[#e8eaf0] bg-white shadow-[0_18px_55px_rgba(18,22,31,0.20)]"
          style={{
            position: "fixed",
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
            zIndex: 1000,
          }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#f0f1f4] bg-[#fafbfc] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#fff0f2] text-[#ce2638]">
                <FolderOpen size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-extrabold text-[#252a32]">
                  Choose a folder
                </p>
                <p className="text-[10px] font-medium text-[#9299a5]">
                  {folderOptions.length} {folderOptions.length === 1 ? "folder" : "folders"} available
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close folder list"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#9299a5] transition hover:bg-[#eef0f3] hover:text-[#343943]"
            >
              <X size={15} />
            </button>
          </div>

          <div className="overflow-y-auto p-2" style={{ maxHeight: Math.max(90, menuPosition.maxHeight - 58) }}>
            <button
              type="button"
              role="option"
              aria-selected={!currentValue}
              onClick={() => selectFolder("")}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                !currentValue
                  ? "bg-[#fff0f2] text-[#ce2638]"
                  : "text-[#535b67] hover:bg-[#f5f6f8]"
              }`}
            >
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${!currentValue ? "bg-white text-[#ce2638]" : "bg-[#f1f2f5] text-[#8a909b]"}`}>
                <Folder size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold">No folder</span>
                <span className="mt-0.5 block text-[11px] text-[#9299a5]">Keep this file unassigned</span>
              </span>
              {!currentValue && <Check size={16} className="shrink-0" />}
            </button>

            {filteredFolders.length > 0 && (
              <div className="px-3 pb-1 pt-2 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#a0a6b0]">
                Existing folders
              </div>
            )}

            {filteredFolders.map((folderName) => {
              const active = folderName.toLocaleLowerCase() === currentValue.toLocaleLowerCase();

              return (
                <button
                  key={folderName}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => selectFolder(folderName)}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? "bg-[#fff0f2] text-[#ce2638]"
                      : "text-[#424955] hover:bg-[#f5f6f8]"
                  }`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${
                    active
                      ? "bg-white text-[#ce2638]"
                      : "bg-[#f1f2f5] text-[#8a909b] group-hover:bg-white group-hover:text-[#ce2638]"
                  }`}>
                    <Folder size={15} />
                  </span>
                  <span className={`min-w-0 flex-1 truncate text-[13px] ${active ? "font-extrabold" : "font-semibold"}`}>
                    {folderName}
                  </span>
                  {active && <Check size={16} className="shrink-0" />}
                </button>
              );
            })}

            {filteredFolders.length === 0 && !showCreateOption && (
              <div className="px-4 py-6 text-center">
                <span className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-[#f1f2f5] text-[#9299a5]">
                  <Search size={17} />
                </span>
                <p className="text-[12px] font-bold text-[#535b67]">No folders found</p>
                <p className="mt-1 text-[11px] text-[#9299a5]">Try another folder name.</p>
              </div>
            )}

            {showCreateOption && (
              <div className="mt-2 border-t border-[#f0f1f4] pt-2">
                <button
                  type="button"
                  onClick={() => selectFolder(currentValue)}
                  className="flex w-full items-center gap-3 rounded-xl bg-[#f8f9fb] px-3 py-3 text-left transition hover:bg-[#fff0f2]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#fff0f2] text-[#ce2638]">
                    <FolderPlus size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-extrabold text-[#252a32]">
                      Use “{currentValue}”
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#9299a5]">
                      New folder name · saved with your changes
                    </span>
                  </span>
                  <Check size={15} className="shrink-0 text-[#ce2638]" />
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <div ref={wrapperRef} className="relative">
        <div className="relative">
          <FolderOpen
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8a909b]"
          />

          <input
            ref={inputRef}
            id="media-folder"
            type="text"
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onClick={() => setIsOpen(true)}
            placeholder="Choose or type a folder name"
            maxLength={150}
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-[#e5e7ec] bg-[#f8f9fb] pl-11 pr-[76px] text-[13.5px] font-semibold text-[#252a32] outline-none transition placeholder:font-medium placeholder:text-[#a3a9b4] hover:border-[#d9dce3] focus:border-[#ce2638] focus:bg-white focus:ring-4 focus:ring-[rgba(206,38,56,0.09)]"
          />

          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(true);
                inputRef.current?.focus();
              }}
              aria-label="Clear folder"
              className="absolute right-11 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[#9299a5] transition hover:bg-[#eef0f3] hover:text-[#343943]"
            >
              <X size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setIsOpen((current) => !current);
            }}
            aria-label={isOpen ? "Close folders" : "Show folders"}
            aria-expanded={isOpen}
            className={`absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full transition ${
              isOpen
                ? "bg-[#fff0f2] text-[#ce2638]"
                : "text-[#8a909b] hover:bg-[#eef0f3] hover:text-[#343943]"
            }`}
          >
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {menu}
    </>
  );
}

// ============================================
// MEDIA DETAILS MODAL
// ============================================

export default function MediaDetailsModal({
  item,
  folders = [],
  onClose,
  onSave,
  onDelete,
  saving,
  deleting,
  escapeEnabled = true,
}) {
  const [altText, setAltText] = useState("");
  const [folder, setFolder] = useState("");

  useEffect(() => {
    if (item) {
      setAltText(item.alt_text || "");
      setFolder(item.folder || "");
    }
  }, [item]);

  // Esc closes the modal, unless a confirmation is open on top of it.
  useEffect(() => {
    if (!item || !escapeEnabled) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, escapeEnabled, onClose]);

  if (!item) return null;

  const video = isVideo(item);
  const source = item.url || item.thumb_url;

  const handleSave = (event) => {
    event.preventDefault();

    onSave({
      alt_text: altText.trim(),
      folder: folder.trim(),
    });
  };

  const handleCopy = async () => {
    if (!item.url) {
      toast.error("Media URL is unavailable.");
      return;
    }

    try {
      await navigator.clipboard.writeText(resolveUrl(item.url));
      toast.success("Media URL copied.");
    } catch {
      toast.error("Could not copy the URL.");
    }
  };

  const details = [
    { label: "File name", value: item.original_name || item.filename || "—" },
    { label: "File type", value: item.mime_type || item.type || "—" },
    {
      label: "Dimensions",
      value:
        item.width && item.height ? `${item.width} × ${item.height}` : "—",
    },
    { label: "Size", value: formatBytes(Number(item.size) || 0) },
    {
      label: "Uploaded",
      value: item.created_at
        ? new Date(item.created_at).toLocaleDateString("en-IN")
        : "—",
    },
  ];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-details-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div className="min-w-0">
            <h2
              id="media-details-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Media details
            </h2>

            <p className="mt-2 truncate text-[13px] text-[#7d8491]">
              {item.original_name || item.filename || `Media #${item.id}`}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <X size={18} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 pb-6 pt-3 sm:px-7 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          {/* PREVIEW AND FILE INFORMATION */}

          <div className="min-w-0">
            <div className="grid max-h-[360px] min-h-[200px] place-items-center overflow-hidden rounded-2xl bg-[#f1f2f5]">
              {source ? (
                video ? (
                  <video
                    src={resolveUrl(source)}
                    controls
                    playsInline
                    className="max-h-[360px] w-full bg-[#111]"
                  />
                ) : (
                  <img
                    src={resolveUrl(source)}
                    alt={item.alt_text || item.original_name || ""}
                    className="max-h-[360px] max-w-full object-cover"
                  />
                )
              ) : (
                <div className="flex flex-col items-center gap-2 text-[13px] text-[#8a909b]">
                  <ImageIcon size={26} />
                  No preview available
                </div>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
              {details.map((detail) => (
                <div
                  key={detail.label}
                  className={detail.label === "File name" ? "col-span-2" : ""}
                >
                  <dt className="text-[12px] font-semibold text-[#8a909b]">
                    {detail.label}
                  </dt>

                  <dd className="mt-1 break-words text-[13.5px] font-bold text-[#252a32]">
                    {detail.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* EDIT FORM */}

          <form
            id="media-edit-form"
            onSubmit={handleSave}
            className="flex min-w-0 flex-col gap-5"
          >
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-[#f1f2f5] px-5 text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <Copy size={15} />
              Copy media URL
            </button>

            <div className="flex flex-col gap-2">
              <label htmlFor="media-alt-text" className={labelClass}>
                Alt text
              </label>

              <input
                id="media-alt-text"
                type="text"
                value={altText}
                onChange={(event) => setAltText(event.target.value)}
                placeholder="Describe this image for accessibility and SEO"
                maxLength={500}
                className={inputClass}
              />

              <span className={hintClass}>
                A useful description helps accessibility and search engines.
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="media-folder" className={labelClass}>
                Folder
              </label>

              <FolderPicker
                folders={folders}
                value={folder}
                onChange={setFolder}
              />

              <span className={hintClass}>
                Choose an existing folder or type a new folder name. The folder is saved when you save the media details.
              </span>
            </div>
          </form>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting || saving}
            className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            {deleting ? "Deleting…" : "Delete media"}
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:opacity-50"
            >
              Close
            </button>

            <button
              type="submit"
              form="media-edit-form"
              disabled={saving}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
