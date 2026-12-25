import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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
} from "lucide-react";

import ConfirmDialog from "../shared/ConfirmDialog";

import {
  headingFont,
  panelClass,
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

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  sort_order: 0,
  show_in_nav: false,
  is_active: true,
  image_media_id: "",
};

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

  return url.startsWith("http") ? url : `${import.meta.env.VITE_API}${url}`;
};

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

/* ==========================================
   SMALL UI PIECES
========================================== */

function Pill({ active, children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${
        active
          ? "bg-[#eaf8f0] text-[#1b7f50]"
          : "bg-[#f1f2f4] text-[#5f6671]"
      }`}
    >
      <i
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#1f9d63]" : "bg-[#9aa1ac]"
        }`}
      />
      {children}
    </span>
  );
}

function SwitchRow({ checked, onChange, label, description }) {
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

const headingCell =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

/* ==========================================
   COMPONENT
========================================== */

export default function TaxonomyManager({ type = "categories" }) {
  const isCategories = type === "categories";
  const itemLabel = isCategories ? "Category" : "Tag";
  const collectionLabel = isCategories ? "Categories" : "Tags";

  const [rows, setRows] = useState([]);
  const [images, setImages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadData = async () => {
      setLoading(true);

      try {
        if (isCategories) {
          const [categoryResponse, imageResponse] = await Promise.all([
            getAdminCategories({ signal: controller.signal }),
            getAdminImages({ signal: controller.signal }).catch((error) => {
              if (!isCanceled(error)) {
                console.warn("Could not load category images:", error);
              }

              return null;
            }),
          ]);

          if (controller.signal.aborted) return;

          setRows(extractRows(categoryResponse, "categories"));
          setImages(extractRows(imageResponse, "media"));
        } else {
          const tagResponse = await getAdminTags({
            signal: controller.signal,
          });

          if (controller.signal.aborted) return;

          setRows(extractRows(tagResponse, "tags"));
          setImages([]);
        }
      } catch (error) {
        if (!isCanceled(error) && !controller.signal.aborted) {
          toast.error(getErrorMessage(error));
          setRows([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => controller.abort();
  }, [isCategories, refreshKey]);

  // Reset the search when switching between Categories and Tags
  useEffect(() => {
    setSearch("");
  }, [type]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return rows;

    return rows.filter((item) => {
      const searchableText = [item.name, item.slug, item.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [rows, search]);

  /* ==========================================
     MODAL
  ========================================== */

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ ...EMPTY_FORM });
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
        item.is_active === undefined ? true : Boolean(item.is_active),
      image_media_id: item.image_media_id ? String(item.image_media_id) : "",
    });

    setSlugManuallyEdited(true);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingItem(null);
    setForm({ ...EMPTY_FORM });
  };

  // Esc closes the form
  useEffect(() => {
    if (!modalOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        setModalOpen(false);
        setEditingItem(null);
        setForm({ ...EMPTY_FORM });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, saving]);

  const updateForm = (changes) =>
    setForm((current) => ({ ...current, ...changes }));

  const handleNameChange = (value) => {
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugManuallyEdited ? current.slug : slugify(value),
    }));
  };

  const handleSlugChange = (value) => {
    setSlugManuallyEdited(true);

    setForm((current) => ({
      ...current,
      slug: slugify(value),
    }));
  };

  /* ==========================================
     SAVE / DELETE
  ========================================== */

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = form.name.trim();
    const slug = form.slug.trim() || slugify(name);

    if (!name) {
      toast.error(`${itemLabel} name is required.`);
      return;
    }

    if (!slug) {
      toast.error("Please enter a valid slug.");
      return;
    }

    const payload = isCategories
      ? {
          name,
          slug,
          description: form.description.trim(),
          sort_order: Number(form.sort_order) || 0,
          show_in_nav: Boolean(form.show_in_nav),
          is_active: Boolean(form.is_active),
          image_media_id: form.image_media_id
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
          await updateAdminCategory(editingItem.id, payload);
        } else {
          await updateAdminTag(editingItem.id, payload);
        }

        toast.success(`${itemLabel} updated successfully.`);
      } else {
        if (isCategories) {
          await createAdminCategory(payload);
        } else {
          await createAdminTag(payload);
        }

        toast.success(`${itemLabel} created successfully.`);
      }

      setModalOpen(false);
      setEditingItem(null);
      setForm({ ...EMPTY_FORM });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const runDelete = async (item) => {
    setDialog(null);
    setDeletingId(item.id);

    try {
      if (isCategories) {
        await deleteAdminCategory(item.id);
      } else {
        await deleteAdminTag(item.id);
      }

      toast.success(`${itemLabel} deleted successfully.`);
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
      message: "This action can’t be undone.",
      confirmLabel: `Delete ${itemLabel.toLowerCase()}`,
      tone: "brand",
      onConfirm: () => runDelete(item),
    });
  };

  /* ==========================================
     DERIVED
  ========================================== */

  const activeCount = rows.filter((item) => item.is_active).length;
  const navCount = rows.filter((item) => item.show_in_nav).length;

  let summary;

  if (loading && !rows.length) {
    summary = `Loading ${collectionLabel.toLowerCase()}…`;
  } else if (isCategories) {
    summary = `${rows.length} ${
      rows.length === 1 ? "category" : "categories"
    }, ${activeCount} active, ${navCount} in navigation.`;
  } else {
    summary = `${rows.length} ${rows.length === 1 ? "tag" : "tags"} in the library.`;
  }

  const columnCount = isCategories ? 7 : 4;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />

      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            {collectionLabel}
          </h1>

          <p className="mt-3 text-[14px] text-[#7d8491]">{summary}</p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] sm:self-auto"
        >
          <Plus size={17} strokeWidth={2.4} />
          Add {itemLabel.toLowerCase()}
        </button>
      </div>

      {/* LIBRARY */}

      <section className="min-w-0 overflow-hidden rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
        <div className="flex flex-col gap-4 border-b border-[#eceef1] p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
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
            ].map(({ to, label, icon: Icon, active }) => (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                  active
                    ? "bg-[#16181d] text-white"
                    : "text-[#626a76] hover:text-[#16181d]"
                }`}
              >
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </nav>

          <div
            className={`flex h-11 min-w-0 items-center gap-3 rounded-full bg-[#f1f2f5] pl-4 pr-2 text-[#8a909b] md:w-[340px] ${softFocus} focus-within:text-[#ce2638]`}
          >
            <Search size={17} className="shrink-0" aria-hidden="true" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${collectionLabel.toLowerCase()}`}
              aria-label={`Search ${collectionLabel.toLowerCase()}`}
              className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] [&::-webkit-search-cancel-button]:hidden"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {!loading && filteredRows.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
              {isCategories ? <FolderTree size={24} /> : <TagsIcon size={24} />}
            </div>

            <h3
              className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
            >
              {search
                ? `No ${collectionLabel.toLowerCase()} found`
                : `No ${collectionLabel.toLowerCase()} yet`}
            </h3>

            <p className="mt-3 max-w-[340px] text-[14px] leading-relaxed text-[#7d8491]">
              {search
                ? "Try a different search term."
                : `Create your first ${itemLabel.toLowerCase()} to start organising your news content.`}
            </p>

            {!search && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
              >
                <Plus size={16} strokeWidth={2.4} />
                Add {itemLabel.toLowerCase()}
              </button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table
              className="w-full min-w-[720px] border-separate border-spacing-0 text-left"
              aria-busy={loading}
            >
              <thead>
                {isCategories ? (
                  <tr>
                    <th className={headingCell}>Category</th>
                    <th className={headingCell}>Slug</th>
                    <th className={headingCell}>Order</th>
                    <th className={headingCell}>Navigation</th>
                    <th className={headingCell}>Status</th>
                    <th className={headingCell}>Updated</th>
                    <th className={headingCell}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th className={headingCell}>Tag</th>
                    <th className={headingCell}>Slug</th>
                    <th className={headingCell}>Updated</th>
                    <th className={headingCell}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                )}
              </thead>

              <tbody>
                {loading
                  ? Array.from({ length: 6 }).map((_, index) => (
                      <tr key={index} aria-hidden="true">
                        {Array.from({ length: columnCount }).map(
                          (__, cellIndex) => (
                            <td
                              key={cellIndex}
                              className="px-4 py-4 first:pl-6 last:pr-6"
                            >
                              <SkeletonBar
                                className={cellIndex === 0 ? "w-40" : "w-20"}
                              />
                            </td>
                          )
                        )}
                      </tr>
                    ))
                  : filteredRows.map((item) => (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-[#fafbfc]"
                      >
                        <td className={bodyCell}>
                          <div className="flex min-w-[200px] items-center gap-4">
                            {isCategories && (
                              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">
                                {item.image_url ? (
                                  <img
                                    src={resolveImageUrl(item.image_url)}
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

                              {isCategories && item.description && (
                                <span className="mt-0.5 block max-w-[280px] truncate text-[12px] text-[#8a909b]">
                                  {item.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className={bodyCell}>
                          <code className="inline-flex whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 font-[family-name:var(--admin-font)] text-[12px] font-semibold text-[#626a76]">
                            {item.slug}
                          </code>
                        </td>

                        {isCategories && (
                          <>
                            <td className={bodyCell}>
                              <span className="text-[13px] font-bold text-[#343943]">
                                {item.sort_order ?? 0}
                              </span>
                            </td>

                            <td className={bodyCell}>
                              <Pill active={Boolean(item.show_in_nav)}>
                                {item.show_in_nav ? "Visible" : "Hidden"}
                              </Pill>
                            </td>

                            <td className={bodyCell}>
                              <Pill active={Boolean(item.is_active)}>
                                {item.is_active ? "Active" : "Inactive"}
                              </Pill>
                            </td>
                          </>
                        )}

                        <td className={bodyCell}>
                          <span className="whitespace-nowrap text-[13px] font-medium text-[#626a76]">
                            {formatDate(item.updated_at || item.created_at)}
                          </span>
                        </td>

                        <td className={bodyCell}>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.name}`}
                              title={`Edit ${itemLabel.toLowerCase()}`}
                              className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id}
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
                    ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* =====================================
          ADD / EDIT MODAL
      ===================================== */}

      {modalOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="taxonomy-modal-title"
            className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
          >
            <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-6 sm:px-7">
              <div>
                <h2
                  id="taxonomy-modal-title"
                  className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
                >
                  {editingItem
                    ? `Edit ${itemLabel.toLowerCase()}`
                    : `Add ${itemLabel.toLowerCase()}`}
                </h2>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  {isCategories
                    ? "Categories group your stories and can appear in the site menu."
                    : "Tags label the topics a story covers."}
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

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5 sm:px-7">
                <div className="flex flex-col gap-2">
                  <label htmlFor="taxonomy-name" className={labelClass}>
                    {itemLabel} name
                    <span className="ml-1 text-[#ce2638]">*</span>
                  </label>

                  <input
                    id="taxonomy-name"
                    type="text"
                    placeholder={`Enter ${itemLabel.toLowerCase()} name`}
                    value={form.name}
                    onChange={(event) => handleNameChange(event.target.value)}
                    required
                    maxLength={150}
                    autoFocus
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="taxonomy-slug" className={labelClass}>
                    Slug
                  </label>

                  <input
                    id="taxonomy-slug"
                    type="text"
                    placeholder="example-slug"
                    value={form.slug}
                    onChange={(event) => handleSlugChange(event.target.value)}
                    required
                    maxLength={180}
                    className={inputClass}
                  />

                  <span className={hintClass}>
                    Used in the URL, in English letters and numbers. It is
                    generated from the name until you edit it. For names in
                    another script, type the slug yourself.
                  </span>
                </div>

                {isCategories && (
                  <>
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
                          updateForm({ description: event.target.value })
                        }
                        rows={3}
                        maxLength={1000}
                        className={textareaClass}
                      />

                      <span className={hintClass}>
                        {form.description.length}/1000 characters
                      </span>
                    </div>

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
                          updateForm({ sort_order: event.target.value })
                        }
                        className={inputClass}
                      />

                      <span className={hintClass}>
                        Lower numbers appear first when sorting by order.
                      </span>
                    </div>

                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className={labelClass}>Category image</span>

                        {form.image_media_id && (
                          <button
                            type="button"
                            onClick={() => updateForm({ image_media_id: "" })}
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
                              String(image.id) === String(form.image_media_id);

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
                                    image_media_id: selected
                                      ? ""
                                      : String(image.id),
                                  })
                                }
                                className={`relative aspect-square overflow-hidden rounded-xl bg-[#f1f2f5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                                  selected
                                    ? "ring-2 ring-[#ce2638] ring-offset-2"
                                    : "hover:opacity-85"
                                }`}
                              >
                                <img
                                  src={resolveImageUrl(
                                    image.thumb_url || image.url
                                  )}
                                  alt={image.alt_text || ""}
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
                      ) : (
                        <span className={hintClass}>
                          No images are available in the media library yet.
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-5 rounded-2xl bg-[#f7f8fa] p-5">
                      <SwitchRow
                        label="Show in navigation"
                        description="Display this category in the website menu."
                        checked={form.show_in_nav}
                        onChange={(event) =>
                          updateForm({ show_in_nav: event.target.checked })
                        }
                      />

                      <SwitchRow
                        label="Active category"
                        description="Allow this category to be used for content."
                        checked={form.is_active}
                        onChange={(event) =>
                          updateForm({ is_active: event.target.checked })
                        }
                      />
                    </div>
                  </>
                )}
              </div>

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
                  {saving && <LoaderCircle size={16} className="animate-spin" />}
                  {saving
                    ? "Saving…"
                    : editingItem
                      ? `Update ${itemLabel.toLowerCase()}`
                      : `Create ${itemLabel.toLowerCase()}`}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}