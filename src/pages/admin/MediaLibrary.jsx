import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import {
  Search,
  X,
  RefreshCw,
  RotateCcw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  FolderOpen,
} from "lucide-react";

import MediaUploader from "../../components/admin/media/MediaUploader";
import MediaGrid from "../../components/admin/media/MediaGrid";
import MediaDetailsModal from "../../components/admin/media/MediaDetailsModal";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getAdminMedia,
  getAdminMediaFolders,
  uploadAdminMedia,
  updateAdminMedia,
  deleteAdminMedia,
} from "../../services/admin/mediaService";

const PAGE_SIZE = 24;
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_FILES_PER_REQUEST = 10;

const TYPE_OPTIONS = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
];

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

/* ==========================================
   HELPERS (unchanged logic)
========================================== */

const isCanceled = (error) =>
  error?.code === "ERR_CANCELED" ||
  error?.name === "CanceledError" ||
  error?.name === "AbortError";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const extractMedia = (response) => {
  const candidates = [
    response?.media,
    response?.items,
    response?.data?.media,
    response?.data?.items,
    Array.isArray(response?.data) ? response.data : null,
    Array.isArray(response) ? response : null,
  ];

  return candidates.find(Array.isArray) || [];
};

const extractPagination = (response, fallbackPage) => {
  const pagination =
    response?.pagination || response?.data?.pagination || response?.meta || {};

  const page = Number(pagination.page) || fallbackPage;
  const limit = Number(pagination.limit) || PAGE_SIZE;
  const total = Number(pagination.total);

  return {
    page,
    limit,
    total: Number.isFinite(total) ? total : null,
    totalPages:
      Number(pagination.totalPages) ||
      (Number.isFinite(total) ? Math.max(1, Math.ceil(total / limit)) : null),
  };
};

const extractFolders = (response) => {
  const candidates = [
    response?.folders,
    response?.data?.folders,
    Array.isArray(response?.data) ? response.data : null,
    Array.isArray(response) ? response : null,
  ];

  const list = candidates.find(Array.isArray) || [];

  return [
    ...new Set(
      list
        .map((folder) => {
          if (typeof folder === "string") return folder;

          return (
            folder?.name || folder?.folder || folder?.path || folder?.value || ""
          );
        })
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));
};

const getFriendlyUploadError = (file, reason) => `${file.name}: ${reason}`;

function getPageItems(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) items.push("gap-start");

  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }

  if (end < totalPages - 1) items.push("gap-end");

  items.push(totalPages);

  return items;
}

const stepButton =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-[#343943] ring-1 ring-[#e6e8ec] transition-colors hover:bg-[#f4f5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

/* ==========================================
   CUSTOM FOLDER FILTER
========================================== */

function FolderFilter({ folders = [], value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const options = [
    { value: "", label: "All folders" },
    ...folders.map((folder) => ({ value: folder, label: folder })),
  ];

  const selectedOption = options.find(
    (option) => option.value === value
  ) || options[0];

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleSelect = (folder) => {
    onChange(folder);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className="relative w-full min-w-0 xl:w-[250px] xl:shrink-0">
      <button
        id="media-folder-filter"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-12 w-full min-w-0 items-center gap-2 rounded-full bg-[#f1f2f5] px-4 text-left outline-none transition-all duration-200 hover:bg-[#e9ebef] focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
          isOpen
            ? "bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
            : ""
        }`}
      >
        <FolderOpen size={16} className="shrink-0 text-[#8a909b]" aria-hidden="true" />

        <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
          Folder
        </span>

        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#252a32]">
          {selectedOption.label}
        </span>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#ce2638]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+10px)] z-50 w-full min-w-[220px] overflow-hidden rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_14px_40px_rgba(20,25,35,0.14)]">
          <div className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
            Filter by folder
          </div>

          <div
            role="listbox"
            aria-label="Filter by folder"
            className="max-h-[260px] space-y-1 overflow-y-auto"
          >
            {options.map((option) => {
              const active = option.value === value;

              return (
                <button
                  key={option.value || "all-folders"}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(option.value)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${
                    active
                      ? "bg-[#fff0f2] text-[#ce2638]"
                      : "text-[#424955] hover:bg-[#f5f6f8]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FolderOpen
                      size={15}
                      className={`shrink-0 ${
                        active ? "text-[#ce2638]" : "text-[#a0a6b0]"
                      }`}
                    />
                    <span className={`truncate text-[13px] ${active ? "font-bold" : "font-semibold"}`}>
                      {option.label}
                    </span>
                  </span>

                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors ${
                      active
                        ? "bg-[#ce2638] text-white"
                        : "bg-transparent text-transparent group-hover:bg-[#eceef1]"
                    }`}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ==========================================
   PAGE
========================================== */

export default function MediaLibrary() {
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [folderFilter, setFolderFilter] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: null,
    totalPages: null,
  });

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedItem, setSelectedItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadFolders = useCallback(async (signal) => {
    try {
      const response = await getAdminMediaFolders({ signal });
      setFolders(extractFolders(response));
    } catch (error) {
      if (!isCanceled(error)) {
        console.warn("Could not load media folders:", error);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const loadMedia = async () => {
      setLoading(true);

      try {
        const params = {
          page,
          limit: PAGE_SIZE,
        };

        if (search) params.search = search;
        if (typeFilter !== "all") params.type = typeFilter;
        if (folderFilter) params.folder = folderFilter;

        const response = await getAdminMedia(params, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setItems(extractMedia(response));
        setPagination(extractPagination(response, page));
      } catch (error) {
        if (!isCanceled(error) && !controller.signal.aborted) {
          toast.error(getErrorMessage(error));
          setItems([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadMedia();

    return () => controller.abort();
  }, [page, search, typeFilter, folderFilter, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    loadFolders(controller.signal);

    return () => controller.abort();
  }, [loadFolders, refreshKey]);

  const refresh = () => setRefreshKey((current) => current + 1);

  const hasActiveFilters =
    Boolean(search) || typeFilter !== "all" || Boolean(folderFilter);

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setTypeFilter("all");
    setFolderFilter("");
    setPage(1);
  };

  /* ==========================================
     UPLOAD
  ========================================== */

  const handleUpload = async (selectedFiles) => {
    const acceptedFiles = [];
    const rejectedFiles = [];

    selectedFiles.forEach((file) => {
      const supported =
        file.type.startsWith("image/") || file.type.startsWith("video/");

      if (!supported) {
        rejectedFiles.push(
          getFriendlyUploadError(file, "Only images and videos are supported.")
        );
      } else if (file.size > MAX_FILE_SIZE) {
        rejectedFiles.push(
          getFriendlyUploadError(file, "File exceeds the 50 MB limit.")
        );
      } else {
        acceptedFiles.push(file);
      }
    });

    rejectedFiles.forEach((message) => toast.error(message));

    if (!acceptedFiles.length) return;

    const batches = [];

    for (
      let index = 0;
      index < acceptedFiles.length;
      index += MAX_FILES_PER_REQUEST
    ) {
      batches.push(acceptedFiles.slice(index, index + MAX_FILES_PER_REQUEST));
    }

    setUploading(true);
    setUploadProgress(0);

    let uploadedCount = 0;

    try {
      for (let index = 0; index < batches.length; index += 1) {
        const batch = batches[index];

        await uploadAdminMedia(batch, {
          onUploadProgress: (event) => {
            const batchProgress = event.total ? event.loaded / event.total : 0;

            const overallProgress =
              ((index + batchProgress) / batches.length) * 100;

            setUploadProgress(Math.min(99, Math.round(overallProgress)));
          },
        });

        uploadedCount += batch.length;
        setUploadProgress(
          Math.round((uploadedCount / acceptedFiles.length) * 100)
        );
      }

      toast.success(
        `${uploadedCount} file${uploadedCount === 1 ? "" : "s"} uploaded successfully.`
      );

      resetFilters();
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
      refresh();
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  /* ==========================================
     EDIT / DELETE
  ========================================== */

  const handleSave = async (payload) => {
    if (!selectedItem) return;

    setSaving(true);

    try {
      await updateAdminMedia(selectedItem.id, payload);

      toast.success("Media details updated.");
      setSelectedItem((current) =>
        current ? { ...current, ...payload } : current
      );

      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const runDelete = async (target) => {
    setDialog(null);
    setDeletingId(target.id);

    try {
      await deleteAdminMedia(target.id);

      toast.success("Media deleted successfully.");

      if (selectedItem?.id === target.id) {
        setSelectedItem(null);
      }

      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDelete = (item) => {
    const target = item || selectedItem;

    if (!target) return;

    setDialog({
      title: `Delete “${target.original_name || target.filename || "this media"}”?`,
      message:
        "The file will be removed from the library. Articles that use it may be affected. This can’t be undone.",
      confirmLabel: "Delete file",
      tone: "brand",
      onConfirm: () => runDelete(target),
    });
  };

  /* ==========================================
     DERIVED
  ========================================== */

  const currentImageCount = items.filter(
    (item) =>
      item.type === "image" || String(item.mime_type || "").startsWith("image/")
  ).length;

  const currentVideoCount = items.filter(
    (item) =>
      item.type === "video" || String(item.mime_type || "").startsWith("video/")
  ).length;

  const fileCount = pagination.total ?? items.length;
  const totalPages = pagination.totalPages || 1;

  let summary;

  if (loading && !items.length) {
    summary = "Loading the library…";
  } else {
    summary = `${fileCount.toLocaleString("en-IN")} ${
      fileCount === 1 ? "file" : "files"
    }${hasActiveFilters ? " match your filters" : " in the library"}. This page has ${currentImageCount} ${
      currentImageCount === 1 ? "image" : "images"
    } and ${currentVideoCount} ${currentVideoCount === 1 ? "video" : "videos"}.`;
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Media Library
          </h1>

          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary}
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading || uploading}
          aria-label="Refresh media"
          title="Refresh media"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <MediaUploader
        uploading={uploading}
        progress={uploadProgress}
        onFilesSelected={handleUpload}
      />

      {/* LIBRARY */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <div className="flex min-w-0 flex-col gap-5 border-b border-[#eceef1] p-4 sm:p-6">
          {/* TYPE FILTERS */}
          <div
            role="group"
            aria-label="Filter by type"
            className="-mx-1 flex min-w-0 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {TYPE_OPTIONS.map((option) => {
              const active = typeFilter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTypeFilter(option.value);
                    setPage(1);
                  }}
                  className={`h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                    active
                      ? "bg-[#16181d] text-white shadow-[0_4px_12px_rgba(22,24,29,0.14)]"
                      : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* SEARCH AND FOLDER FILTERS */}
          <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-center">
            <div
              className={`box-border flex h-12 w-full min-w-0 flex-none items-center gap-2 rounded-full bg-[#f1f2f5] px-3 sm:gap-3 sm:pl-4 sm:pr-2 xl:min-w-[260px] xl:flex-1 ${softFocus} focus-within:text-[#ce2638]`}
            >
              <Search
                size={18}
                className="shrink-0 text-[#8a909b]"
                aria-hidden="true"
              />

              <input
                type="search"
                placeholder="Search by file name or alt text"
                aria-label="Search media"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="h-full w-full min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
              />

              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <FolderFilter
              folders={folders}
              value={folderFilter}
              onChange={(value) => {
                setFolderFilter(value);
                setPage(1);
              }}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:w-fit xl:w-auto"
              >
                <RotateCcw size={14} />
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <MediaGrid
            items={items}
            loading={loading}
            deletingId={deletingId}
            hasActiveFilters={hasActiveFilters}
            onReset={resetFilters}
            onSelect={setSelectedItem}
            onDelete={handleDelete}
          />
        </div>

        {!loading && totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="flex items-center justify-between gap-3 border-t border-[#eceef1] px-5 py-5 sm:px-6"
          >
            <span className="text-[13px] text-[#7d8491]">
              Page{" "}
              <strong className="font-extrabold text-[#16181d]">
                {pagination.page}
              </strong>{" "}
              of {totalPages}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                className={stepButton}
              >
                <ChevronLeft size={16} />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <div className="hidden items-center gap-1 md:flex">
                {getPageItems(page, totalPages).map((item) =>
                  typeof item === "string" ? (
                    <span
                      key={item}
                      aria-hidden="true"
                      className="w-6 text-center text-[#a3a9b4]"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      aria-label={`Page ${item}`}
                      aria-current={item === page ? "page" : undefined}
                      className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                        item === page
                          ? "bg-[#16181d] text-white"
                          : "text-[#626a76] hover:bg-[#f1f2f5]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages}
                aria-label="Next page"
                className={stepButton}
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </nav>
        )}
      </section>

      <MediaDetailsModal
        item={selectedItem}
        folders={folders}
        onClose={() => setSelectedItem(null)}
        onSave={handleSave}
        onDelete={() => handleDelete(selectedItem)}
        saving={saving}
        deleting={deletingId === selectedItem?.id}
        escapeEnabled={!dialog}
      />

      {/* Rendered last so it stacks above the details modal */}
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}