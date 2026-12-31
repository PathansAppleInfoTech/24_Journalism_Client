import { useEffect, useRef, useState } from "react"; import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import {
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Image as ImageIcon,
  FolderTree,
  Tags as TagsIcon,
  LoaderCircle,
  Check,
  ChevronDown,
} from "lucide-react";

import ConfirmDialog from "../shared/ConfirmDialog";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
} from "../articles/articleEditorStyles";

import {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  getAdminTags,
  createAdminTag,
  updateAdminTag,
  deleteAdminTag,
  getAdminImages,
} from "../../../services/admin/taxonomyService";

// ============================================
// CONSTANTS
// ============================================

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  sort_order: 0,
  show_in_nav: false,
  is_active: true,
  image_media_id: "",
};

const DEFAULT_LIMIT = 50;
const PAGE_LIMITS = [20, 50, 100];

const EMPTY_PAGINATION = {
  page: 1,
  limit: DEFAULT_LIMIT,
  total: 0,
  totalPages: 1,
};

// ============================================
// HELPERS
// ============================================

const isCanceled = (error) =>
  error?.code === "ERR_CANCELED" ||
  error?.name === "CanceledError" ||
  error?.name === "AbortError";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const slugify = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const extractRows = (response, key) => {
  const candidates = [
    response?.[key],
    response?.data?.[key],
    response?.items,
    response?.data?.items,
    Array.isArray(response?.data) ? response.data : null,
    Array.isArray(response) ? response : null,
  ];

  return candidates.find(Array.isArray) || [];
};

const extractPagination = (response, requestedPage, requestedLimit, rowCount) => {
  const data =
    response?.pagination ||
    response?.data?.pagination ||
    {};

  const total = Math.max(
    0,
    Number(data.total ?? rowCount) || 0
  );

  const limit =
    Number(data.limit ?? requestedLimit) ||
    requestedLimit;

  const totalPages = Math.max(
    1,
    Number(
      data.totalPages ?? Math.ceil(total / limit)
    ) || 1
  );

  return {
    page: Number(data.page ?? requestedPage) || requestedPage,
    limit,
    total,
    totalPages,
  };
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const resolveImageUrl = (url) => {
  if (!url) return "";

  return url.startsWith("http")
    ? url
    : `${import.meta.env.VITE_API}${url}`;
};

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

// ============================================
// SMALL UI COMPONENTS
// ============================================

function Pill({ active, children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${active
        ? "bg-[#eaf8f0] text-[#1b7f50]"
        : "bg-[#f1f2f4] text-[#5f6671]"
        }`}
    >
      <i
        className={`h-1.5 w-1.5 rounded-full ${active ? "bg-[#1f9d63]" : "bg-[#9aa1ac]"
          }`}
      />

      {children}
    </span>
  );
}

function SwitchRow({
  checked,
  onChange,
  label,
  description,
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span className="min-w-0">
        <strong className="block text-[13.5px] font-bold text-[#252a32]">
          {label}
        </strong>

        <small className="mt-0.5 block text-[12px] text-[#8a909b]">
          {description}
        </small>
      </span>

      <span className="relative mt-0.5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />

        <span className="block h-6 w-11 rounded-full bg-[#d9dce2] transition-colors peer-checked:bg-[#ce2638] peer-focus-visible:ring-2 peer-focus-visible:ring-[#16181d] peer-focus-visible:ring-offset-2" />

        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function SkeletonBar({ className = "" }) {
  return (
    <div
      className={`h-3.5 animate-pulse rounded-full bg-[#f1f2f5] ${className}`}
    />
  );
}

function CustomPageSizeSelect({
  value,
  options,
  onChange,
  disabled,
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={dropdownRef} className="relative w-[105px]">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 w-full items-center justify-between rounded-full border px-3.5 text-[12.5px] font-bold transition-all duration-200 ${open
          ? "border-[#ce2638] bg-white text-[#16181d] shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
          : "border-[#e6e8ec] bg-white text-[#343943] hover:border-[#c9cdd5]"
          } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span>{value}</span>

        <ChevronDown
          size={15}
          className={`text-[#8a909b] transition-transform duration-200 ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Rows per page"
          className="absolute bottom-full right-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-[#e8eaf0] bg-white p-1.5 shadow-[0_12px_35px_rgba(20,25,35,0.14)]"
        >
          {options.map((option) => {
            const selected = Number(value) === option;

            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-[12.5px] font-semibold transition-colors ${selected
                  ? "bg-[#fff0f2] text-[#ce2638]"
                  : "text-[#626a76] hover:bg-[#f4f5f7] hover:text-[#16181d]"
                  }`}
              >
                {option}

                {selected && (
                  <Check
                    size={15}
                    strokeWidth={2.5}
                    className="text-[#ce2638]"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// PAGINATION COMPONENT
// ============================================

function Pagination({
  page,
  limit,
  pagination,
  loading,
  itemLabel,
  onPageChange,
  onLimitChange,
}) {
  const totalPages = Math.max(
    1,
    pagination.totalPages || 1
  );

  const start = pagination.total
    ? (page - 1) * limit + 1
    : 0;

  const end = Math.min(
    page * limit,
    pagination.total
  );

  if (pagination.total === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 border-t border-[#eceef1] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

      {/* RESULTS COUNT */}

      <p className="text-[12.5px] font-medium text-[#7d8491]">
        Showing {start}–{end} of {pagination.total} {itemLabel}
      </p>

      {/* PAGINATION CONTROLS */}

      <div className="flex flex-wrap items-center gap-2">

        <label
          htmlFor="taxonomy-page-size"
          className="text-[12px] font-semibold text-[#7d8491]"
        >
          Rows per page
        </label>

        <CustomPageSizeSelect
          value={limit}
          options={PAGE_LIMITS}
          onChange={onLimitChange}
          disabled={loading}
        />

        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
          className="h-9 rounded-full bg-[#f1f2f5] px-4 text-[12.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <span className="min-w-[92px] text-center text-[12px] font-semibold text-[#626a76]">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || page >= totalPages}
          className="h-9 rounded-full bg-[#f1f2f5] px-4 text-[12.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>

      </div>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

export default function TaxonomyManager({
  type = "categories",
}) {
  const isCategories = type === "categories";

  const itemLabel = isCategories
    ? "Category"
    : "Tag";

  const collectionLabel = isCategories
    ? "Categories"
    : "Tags";

  const apiKey = isCategories
    ? "categories"
    : "tags";

  // ==========================================
  // STATE
  // ==========================================

  const [rows, setRows] = useState([]);
  const [images, setImages] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshKey, setRefreshKey] = useState(0);

  // Shared search for categories and tags.
  const [search, setSearch] = useState("");

  // Shared pagination for categories and tags.
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);

  const [pagination, setPagination] = useState({
    ...EMPTY_PAGINATION,
  });

  // Form state.
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [slugManuallyEdited, setSlugManuallyEdited] =
    useState(false);

  // Actions.
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [dialog, setDialog] = useState(null);

  // ==========================================
  // LOAD CATEGORIES / TAGS
  // SERVER-SIDE SEARCH + PAGINATION
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadData = async () => {
      setLoading(true);

      try {
        const params = {
          page,
          limit,
          ...(search.trim()
            ? { search: search.trim() }
            : {}),
        };

        let response;

        if (isCategories) {
          response = await getAdminCategories({
            params,
            signal: controller.signal,
          });
        } else {
          response = await getAdminTags({
            params,
            signal: controller.signal,
          });
        }

        if (controller.signal.aborted) return;

        const resultRows = extractRows(
          response,
          apiKey
        );

        const resultPagination = extractPagination(
          response,
          page,
          limit,
          resultRows.length
        );

        setRows(resultRows);
        setPagination(resultPagination);
      } catch (error) {
        if (
          !isCanceled(error) &&
          !controller.signal.aborted
        ) {
          toast.error(getErrorMessage(error));

          setRows([]);

          setPagination({
            page,
            limit,
            total: 0,
            totalPages: 1,
          });
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => controller.abort();
  }, [
    isCategories,
    apiKey,
    page,
    limit,
    search,
    refreshKey,
  ]);

  // ==========================================
  // LOAD CATEGORY IMAGES
  // ==========================================

  useEffect(() => {
    if (!isCategories) {
      setImages([]);
      return undefined;
    }

    const controller = new AbortController();

    const loadImages = async () => {
      try {
        const response = await getAdminImages({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setImages(extractRows(response, "media"));
      } catch (error) {
        if (
          !isCanceled(error) &&
          !controller.signal.aborted
        ) {
          console.warn(
            "Could not load category images:",
            error
          );

          setImages([]);
        }
      }
    };

    loadImages();

    return () => controller.abort();
  }, [isCategories]);

  // ==========================================
  // RESET WHEN SWITCHING TABS
  // ==========================================

  useEffect(() => {
    setSearch("");
    setPage(1);
    setLimit(DEFAULT_LIMIT);
  }, [type]);

  // ==========================================
  // CORRECT PAGE IF TOTAL PAGES DECREASE
  // Example: Deleting the final item on page 3.
  // ==========================================

  useEffect(() => {
    const totalPages = Math.max(
      1,
      pagination.totalPages || 1
    );

    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, pagination.totalPages]);

  // ==========================================
  // SEARCH
  // ==========================================

  const handleSearch = (value) => {
    setSearch(value);

    // Every new search starts from page 1.
    setPage(1);
  };

  const clearSearch = () => {
    setSearch("");
    setPage(1);
  };

  // ==========================================
  // PAGINATION
  // ==========================================

  const handlePageChange = (nextPage) => {
    const totalPages = Math.max(
      1,
      pagination.totalPages || 1
    );

    if (
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === page
    ) {
      return;
    }

    setPage(nextPage);
  };

  const handleLimitChange = (nextLimit) => {
    if (!PAGE_LIMITS.includes(nextLimit)) {
      return;
    }

    setLimit(nextLimit);
    setPage(1);
  };

  // ==========================================
  // MODAL
  // ==========================================

  const openCreateModal = () => {
    setEditingItem(null);

    setForm({
      ...EMPTY_FORM,
    });

    setSlugManuallyEdited(false);
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);

    setForm({
      ...EMPTY_FORM,

      name: item.name || "",
      slug: item.slug || "",
      description: item.description || "",

      sort_order: item.sort_order ?? 0,

      show_in_nav: Boolean(item.show_in_nav),

      is_active:
        item.is_active === undefined
          ? true
          : Boolean(item.is_active),

      image_media_id: item.image_media_id
        ? String(item.image_media_id)
        : "",
    });

    setSlugManuallyEdited(true);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingItem(null);

    setForm({
      ...EMPTY_FORM,
    });
  };

  // ==========================================
  // ESCAPE KEY
  // ==========================================

  useEffect(() => {
    if (!modalOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        setModalOpen(false);
        setEditingItem(null);

        setForm({
          ...EMPTY_FORM,
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () =>
      window.removeEventListener(
        "keydown",
        onKeyDown
      );
  }, [modalOpen, saving]);

  // ==========================================
  // FORM HELPERS
  // ==========================================

  const updateForm = (changes) => {
    setForm((current) => ({
      ...current,
      ...changes,
    }));
  };

  const handleNameChange = (value) => {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugManuallyEdited
        ? current.slug
        : slugify(value),
    }));
  };

  const handleSlugChange = (value) => {
    setSlugManuallyEdited(true);

    setForm((current) => ({
      ...current,
      slug: slugify(value),
    }));
  };

  // ==========================================
  // CREATE / UPDATE
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = form.name.trim();

    const slug =
      form.slug.trim() || slugify(name);

    if (!name) {
      toast.error(
        `${itemLabel} name is required.`
      );

      return;
    }

    if (!slug) {
      toast.error("Please enter a valid slug.");
      return;
    }

    if (name.length > (isCategories ? 100 : 80)) {
      toast.error(
        `${itemLabel} name is too long.`
      );

      return;
    }

    const payload = isCategories
      ? {
        name,
        slug,
        description: form.description.trim(),

        sort_order:
          Number(form.sort_order) || 0,

        show_in_nav:
          Boolean(form.show_in_nav),

        is_active:
          Boolean(form.is_active),

        image_media_id:
          form.image_media_id
            ? Number(form.image_media_id)
            : null,
      }
      : {
        name,
        slug,
      };

    setSaving(true);

    try {
      if (editingItem) {
        if (isCategories) {
          await updateAdminCategory(
            editingItem.id,
            payload
          );
        } else {
          await updateAdminTag(
            editingItem.id,
            payload
          );
        }

        toast.success(
          `${itemLabel} updated successfully.`
        );
      } else {
        if (isCategories) {
          await createAdminCategory(payload);
        } else {
          await createAdminTag(payload);
        }

        toast.success(
          `${itemLabel} created successfully.`
        );

        // Show the full list after creating an item.
        setSearch("");
      }

      setModalOpen(false);
      setEditingItem(null);

      setForm({
        ...EMPTY_FORM,
      });

      // Start from page 1 after creating a record.
      if (!editingItem) {
        setPage(1);
      }

      setRefreshKey((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // DELETE
  // ==========================================

  const runDelete = async (item) => {
    setDialog(null);
    setDeletingId(item.id);

    try {
      if (isCategories) {
        await deleteAdminCategory(item.id);
      } else {
        await deleteAdminTag(item.id);
      }

      toast.success(
        `${itemLabel} deleted successfully.`
      );

      setRefreshKey((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDelete = (item) => {
    setDialog({
      title: `Delete “${item.name}”?`,

      message: isCategories
        ? "This category cannot be deleted if it is assigned to articles."
        : "This action cannot be undone.",

      confirmLabel:
        `Delete ${itemLabel.toLowerCase()}`,

      tone: "brand",

      onConfirm: () => runDelete(item),
    });
  };

  // ==========================================
  // SUMMARY
  // ==========================================

  let summary;

  if (loading && !rows.length) {
    summary =
      `Loading ${collectionLabel.toLowerCase()}…`;
  } else {
    const count = pagination.total;

    const noun = isCategories
      ? "categor"
      : "tag";

    if (search.trim()) {
      summary =
        `${count} matching ${collectionLabel.toLowerCase()} found.`;
    } else if (isCategories) {
      summary =
        `${count} ${count === 1 ? "category" : "categories"} in the library.`;
    } else {
      summary =
        `${count} ${count === 1 ? "tag" : "tags"} in the library.`;
    }
  }

  const columnCount = isCategories ? 7 : 4;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">

      <ConfirmDialog
        dialog={dialog}
        onCancel={() => setDialog(null)}
      />

      {/* =====================================
          PAGE HEADER
      ===================================== */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            {collectionLabel}
          </h1>

          <p className="mt-3 text-[14px] text-[#7d8491]">
            {summary}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] sm:self-auto"
        >
          <Plus
            size={17}
            strokeWidth={2.4}
          />

          Add {itemLabel.toLowerCase()}
        </button>

      </div>

      {/* =====================================
          LIBRARY
      ===================================== */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">

        {/* =================================
            NAVIGATION + SEARCH
        ================================= */}

        <div className="flex flex-col gap-4 border-b border-[#eceef1] p-5 sm:p-6 md:flex-row md:items-center md:justify-between">

          {/* CATEGORY / TAG SWITCH */}

          <nav
            aria-label="Taxonomy"
            className="inline-flex self-start rounded-full bg-[#f1f2f5] p-1"
          >
            {[
              {
                to: "/admin/categories",
                label: "Categories",
                icon: FolderTree,
                active: isCategories,
              },
              {
                to: "/admin/tags",
                label: "Tags",
                icon: TagsIcon,
                active: !isCategories,
              },
            ].map(
              ({
                to,
                label,
                icon: Icon,
                active,
              }) => (
                <Link
                  key={to}
                  to={to}
                  aria-current={
                    active ? "page" : undefined
                  }
                  className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${active
                    ? "bg-[#16181d] text-white"
                    : "text-[#626a76] hover:text-[#16181d]"
                    }`}
                >
                  <Icon size={15} />

                  {label}
                </Link>
              )
            )}
          </nav>

          {/* SEARCH */}

          <div
            className={`flex h-11 min-w-0 items-center gap-3 rounded-full bg-[#f1f2f5] pl-4 pr-2 text-[#8a909b] md:w-[340px] ${softFocus} focus-within:text-[#ce2638]`}
          >
            <Search
              size={17}
              className="shrink-0"
              aria-hidden="true"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                handleSearch(event.target.value)
              }
              placeholder={`Search ${collectionLabel.toLowerCase()} by name or slug`}
              aria-label={`Search ${collectionLabel.toLowerCase()}`}
              className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] [&::-webkit-search-cancel-button]:hidden"
            />

            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
              >
                <X size={16} />
              </button>
            )}

          </div>

        </div>

        {/* =================================
            EMPTY STATE
        ================================= */}

        {!loading && rows.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">

            <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
              {isCategories
                ? <FolderTree size={24} />
                : <TagsIcon size={24} />
              }
            </div>

            <h3
              className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
            >
              {search
                ? `No ${collectionLabel.toLowerCase()} found`
                : `No ${collectionLabel.toLowerCase()} yet`
              }
            </h3>

            <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-[#7d8491]">
              {search
                ? "Try a different search term."
                : `Create your first ${itemLabel.toLowerCase()} to start organising your news content.`
              }
            </p>

            {!search && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
              >
                <Plus
                  size={16}
                  strokeWidth={2.4}
                />

                Add {itemLabel.toLowerCase()}
              </button>
            )}

          </div>
        ) : (

          /* =================================
             TABLE
          ================================= */

          <div className="w-full overflow-x-auto">

            <table
              className="w-full min-w-[720px] border-separate border-spacing-0 text-left"
              aria-busy={loading}
            >

              <thead>
                {isCategories ? (
                  <tr>
                    <th className={headingCell}>
                      Category
                    </th>

                    <th className={headingCell}>
                      Slug
                    </th>

                    <th className={headingCell}>
                      Order
                    </th>

                    <th className={headingCell}>
                      Navigation
                    </th>

                    <th className={headingCell}>
                      Status
                    </th>

                    <th className={headingCell}>
                      Updated
                    </th>

                    <th className={headingCell}>
                      <span className="sr-only">
                        Actions
                      </span>
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th className={headingCell}>
                      Tag
                    </th>

                    <th className={headingCell}>
                      Slug
                    </th>

                    <th className={headingCell}>
                      Updated
                    </th>

                    <th className={headingCell}>
                      <span className="sr-only">
                        Actions
                      </span>
                    </th>
                  </tr>
                )}
              </thead>

              <tbody>

                {/* LOADING SKELETON */}

                {loading ? (
                  Array.from({ length: 6 }).map(
                    (_, index) => (
                      <tr
                        key={index}
                        aria-hidden="true"
                      >
                        {Array.from({
                          length: columnCount,
                        }).map((__, cellIndex) => (
                          <td
                            key={cellIndex}
                            className="px-4 py-4 first:pl-6 last:pr-6"
                          >
                            <SkeletonBar
                              className={
                                cellIndex === 0
                                  ? "w-40"
                                  : "w-20"
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  )
                ) : (

                  /* DATA ROWS */

                  rows.map((item) => (
                    <tr
                      key={item.id}
                      className="group transition-colors hover:bg-[#fafbfc]"
                    >

                      {/* NAME */}

                      <td className={bodyCell}>
                        <div className="flex min-w-[200px] items-center gap-4">

                          {isCategories && (
                            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">

                              {item.image_url ? (
                                <img
                                  src={resolveImageUrl(
                                    item.image_url
                                  )}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImageIcon size={18} />
                              )}

                            </div>
                          )}

                          <div className="min-w-0">
                            <strong className="block text-[14px] font-bold text-[#16181d]">
                              {item.name}
                            </strong>

                            {isCategories &&
                              item.description && (
                                <span className="mt-0.5 block max-w-[280px] truncate text-[12px] text-[#8a909b]">
                                  {item.description}
                                </span>
                              )
                            }
                          </div>

                        </div>
                      </td>

                      {/* SLUG */}

                      <td className={bodyCell}>
                        <code className="inline-flex whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 font-[family-name:var(--admin-font)] text-[12px] font-semibold text-[#626a76]">
                          {item.slug}
                        </code>
                      </td>

                      {/* CATEGORY FIELDS */}

                      {isCategories && (
                        <>
                          <td className={bodyCell}>
                            <span className="text-[13px] font-bold text-[#343943]">
                              {item.sort_order ?? 0}
                            </span>
                          </td>

                          <td className={bodyCell}>
                            <Pill
                              active={Boolean(
                                item.show_in_nav
                              )}
                            >
                              {item.show_in_nav
                                ? "Visible"
                                : "Hidden"
                              }
                            </Pill>
                          </td>

                          <td className={bodyCell}>
                            <Pill
                              active={Boolean(
                                item.is_active
                              )}
                            >
                              {item.is_active
                                ? "Active"
                                : "Inactive"
                              }
                            </Pill>
                          </td>
                        </>
                      )}

                      {/* UPDATED DATE */}

                      <td className={bodyCell}>
                        <span className="whitespace-nowrap text-[13px] font-medium text-[#626a76]">
                          {formatDate(
                            item.updated_at ||
                            item.created_at
                          )}
                        </span>
                      </td>

                      {/* ACTIONS */}

                      <td className={bodyCell}>
                        <div className="flex items-center justify-end gap-2">

                          {/* EDIT */}

                          <button
                            type="button"
                            onClick={() =>
                              openEditModal(item)
                            }
                            aria-label={`Edit ${item.name}`}
                            title={`Edit ${itemLabel.toLowerCase()}`}
                            className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                          >
                            <Pencil size={16} />
                          </button>

                          {/* DELETE */}

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(item)
                            }
                            disabled={
                              deletingId === item.id
                            }
                            aria-label={`Delete ${item.name}`}
                            title={`Delete ${itemLabel.toLowerCase()}`}
                            className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === item.id ? (
                              <LoaderCircle
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))
                )}

              </tbody>

            </table>
          </div>
        )}

        {/* =================================
            PAGINATION
            SHARED BY CATEGORIES AND TAGS
        ================================= */}

        <Pagination
          page={page}
          limit={limit}
          pagination={pagination}
          loading={loading}
          itemLabel={
            isCategories
              ? "categories"
              : "tags"
          }
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />

      </section>

      {/* =====================================
          ADD / EDIT MODAL
      ===================================== */}

      {modalOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget
            ) {
              closeModal();
            }
          }}
          className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="taxonomy-modal-title"
            className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
          >

            {/* MODAL HEADER */}

            <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-7">

              <div>
                <h2
                  id="taxonomy-modal-title"
                  className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
                >
                  {editingItem
                    ? `Edit ${itemLabel.toLowerCase()}`
                    : `Add ${itemLabel.toLowerCase()}`
                  }
                </h2>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  {isCategories
                    ? "Categories group your stories and can appear in the site menu."
                    : "Tags label the topics a story covers."
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:opacity-50"
              >
                <X size={18} />
              </button>

            </header>

            {/* FORM */}

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >

              <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5 sm:px-7">

                {/* NAME */}

                <div className="flex flex-col gap-2">

                  <label
                    htmlFor="taxonomy-name"
                    className={labelClass}
                  >
                    {itemLabel} name

                    <span className="ml-1 text-[#ce2638]">
                      *
                    </span>
                  </label>

                  <input
                    id="taxonomy-name"
                    type="text"
                    placeholder={`Enter ${itemLabel.toLowerCase()} name`}
                    value={form.name}
                    onChange={(event) =>
                      handleNameChange(
                        event.target.value
                      )
                    }
                    required
                    maxLength={isCategories ? 100 : 80}
                    autoFocus
                    className={inputClass}
                  />

                </div>

                {/* SLUG */}

                <div className="flex flex-col gap-2">

                  <label
                    htmlFor="taxonomy-slug"
                    className={labelClass}
                  >
                    Slug
                  </label>

                  <input
                    id="taxonomy-slug"
                    type="text"
                    placeholder="example-slug"
                    value={form.slug}
                    onChange={(event) =>
                      handleSlugChange(
                        event.target.value
                      )
                    }
                    required
                    maxLength={180}
                    className={inputClass}
                  />

                  <span className={hintClass}>
                    Used in the URL, in English letters and numbers.
                    It is generated from the name until you edit it.
                    For names in another script, type the slug yourself.
                  </span>

                </div>

                {/* CATEGORY-ONLY FIELDS */}

                {isCategories && (
                  <>

                    {/* DESCRIPTION */}

                    <div className="flex flex-col gap-2">

                      <label
                        htmlFor="taxonomy-description"
                        className={labelClass}
                      >
                        Description
                      </label>

                      <textarea
                        id="taxonomy-description"
                        placeholder="Write a short description"
                        value={form.description}
                        onChange={(event) =>
                          updateForm({
                            description:
                              event.target.value,
                          })
                        }
                        rows={3}
                        maxLength={1000}
                        className={textareaClass}
                      />

                      <span className={hintClass}>
                        {form.description.length}/1000 characters
                      </span>

                    </div>

                    {/* SORT ORDER */}

                    <div className="flex flex-col gap-2">

                      <label
                        htmlFor="taxonomy-sort-order"
                        className={labelClass}
                      >
                        Sort order
                      </label>

                      <input
                        id="taxonomy-sort-order"
                        type="number"
                        min="0"
                        value={form.sort_order}
                        onChange={(event) =>
                          updateForm({
                            sort_order:
                              event.target.value,
                          })
                        }
                        className={inputClass}
                      />

                      <span className={hintClass}>
                        Lower numbers appear first when sorting by order.
                      </span>

                    </div>

                    {/* CATEGORY IMAGE */}

                    <div className="flex flex-col gap-3">

                      <div className="flex items-center justify-between gap-3">

                        <span className={labelClass}>
                          Category image
                        </span>

                        {form.image_media_id && (
                          <button
                            type="button"
                            onClick={() =>
                              updateForm({
                                image_media_id: "",
                              })
                            }
                            className="text-[12.5px] font-bold text-[#ce2638] hover:underline"
                          >
                            Remove image
                          </button>
                        )}

                      </div>

                      {images.length ? (

                        <div className="grid max-h-[230px] grid-cols-4 gap-2.5 overflow-y-auto p-1.5 sm:grid-cols-5">

                          {images.map((image) => {
                            const selected =
                              String(image.id) ===
                              String(form.image_media_id);

                            const name =
                              image.original_name ||
                              image.filename ||
                              `Image #${image.id}`;

                            return (
                              <button
                                type="button"
                                key={image.id}
                                title={name}
                                aria-label={name}
                                aria-pressed={selected}
                                onClick={() =>
                                  updateForm({
                                    image_media_id:
                                      selected
                                        ? ""
                                        : String(image.id),
                                  })
                                }
                                className={`relative aspect-square overflow-hidden rounded-xl bg-[#f1f2f5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${selected
                                  ? "ring-2 ring-[#ce2638] ring-offset-2"
                                  : "hover:opacity-85"
                                  }`}
                              >

                                <img
                                  src={resolveImageUrl(
                                    image.thumb_url ||
                                    image.url
                                  )}
                                  alt={image.alt_text || ""}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />

                                {selected && (
                                  <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#ce2638] text-white">
                                    <Check
                                      size={12}
                                      strokeWidth={3}
                                    />
                                  </span>
                                )}

                              </button>
                            );
                          })}

                        </div>

                      ) : (

                        <span className={hintClass}>
                          No images are available in the media library yet.
                        </span>

                      )}

                    </div>

                    {/* CATEGORY SETTINGS */}

                    <div className="flex flex-col gap-5 rounded-2xl bg-[#f7f8fa] p-5">

                      <SwitchRow
                        label="Show in navigation"
                        description="Display this category in the website menu."
                        checked={form.show_in_nav}
                        onChange={(event) =>
                          updateForm({
                            show_in_nav:
                              event.target.checked,
                          })
                        }
                      />

                      <SwitchRow
                        label="Active category"
                        description="Allow this category to be used for content."
                        checked={form.is_active}
                        onChange={(event) =>
                          updateForm({
                            is_active:
                              event.target.checked,
                          })
                        }
                      />

                    </div>

                  </>
                )}

              </div>

              {/* MODAL FOOTER */}

              <footer className="flex justify-end gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
                >

                  {saving && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving…"
                    : editingItem
                      ? `Update ${itemLabel.toLowerCase()}`
                      : `Create ${itemLabel.toLowerCase()}`
                  }

                </button>

              </footer>

            </form>

          </section>
        </div>
      )}

    </div>
  );
}