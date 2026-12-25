import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import {
  X,
  Check,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  LoaderCircle,
  Image as ImageIcon,
  Plus,
  CalendarClock,
} from "lucide-react";

import StoryScheduleFields from "./StoryScheduleFields";
import ConfirmDialog from "../shared/ConfirmDialog";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
} from "../articles/articleEditorStyles";

import {
  getAdminStoryById,
  createAdminStory,
  updateAdminStory,
  updateAdminStorySlides,
  publishAdminStory,
  scheduleAdminStory,
  unpublishAdminStory,
} from "../../../services/admin/storyService";

const API_BASE_URL = String(
  import.meta.env.VITE_API || import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

const resolveMediaUrl = (value) => {
  if (!value) return "";

  const url = String(value).trim();

  if (/^(https?:)?\/\//i.test(url) || /^(data:|blob:)/i.test(url)) {
    return url;
  }

  const path = url.startsWith("/") ? url : `/${url}`;

  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
};

const EMPTY_STORY = {
  title: "",
  publisher_label: "24 Journalism",
  status: "draft",
  publish_at: "",
  expiry_hours: 24,
  sort_order: 0,
  cover_media_id: "",
  link_article_id: "",
};

const EMPTY_SLIDE = {
  headline: "",
  description: "",
  link_url: "",
  duration_sec: 6,
  media_id: "",
};

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Something went wrong. Please try again.";

const extractStory = (response) =>
  response?.story || response?.data?.story || response?.data || response;

const toDateTimeLocal = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
};

const toIsoDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const getEditorStatus = (record) => {
  if (record?.publish_at) {
    const publishDate = new Date(record.publish_at);

    if (
      !Number.isNaN(publishDate.getTime()) &&
      publishDate.getTime() > Date.now()
    ) {
      return "scheduled";
    }
  }

  return record?.status || "draft";
};

const getFutureDateTimeLocal = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    return "";
  }

  return toDateTimeLocal(value);
};

const formatServerDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const getSlideMedia = (slide, media) => {
  const selectedMedia = media.find(
    (item) => String(item.id) === String(slide.media_id)
  );

  return (
    slide?.media?.thumb_url ||
    slide?.media?.url ||
    slide?.media_url ||
    slide?.image_url ||
    selectedMedia?.thumb_url ||
    selectedMedia?.url ||
    ""
  );
};

const normalizeExistingSlides = (items = []) => {
  return items.map((slide, index) => ({
    headline: slide.headline || "",
    description: slide.description || "",
    link_url: slide.link_url || "",
    duration_sec: Number(slide.duration_sec) || 6,
    sort_order: index,
    media_id: slide.media_id ? String(slide.media_id) : "",
    media: slide.media || null,
  }));
};

/* ==========================================
   SMALL UI PIECES
========================================== */

const iconButton =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40";

function MediaChoice({ items, value, onChange, emptyText }) {
  if (!items.length) {
    return <span className={hintClass}>{emptyText}</span>;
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
            className={`relative aspect-square overflow-hidden rounded-xl bg-[#f1f2f5] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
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

function SelectedMediaNote({ item }) {
  if (!item) return null;

  return (
    <span className="truncate text-[12.5px] font-semibold text-[#626a76]">
      Selected: {item.original_name || item.filename || `Media #${item.id}`}
    </span>
  );
}

function SlideThumb({ url }) {
  return url ? (
    <img
      src={resolveMediaUrl(url)}
      alt=""
      className="h-16 w-12 shrink-0 rounded-xl bg-[#f1f2f5] object-cover"
    />
  ) : (
    <div className="grid h-16 w-12 shrink-0 place-items-center rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">
      <ImageIcon size={18} />
    </div>
  );
}

function LinkedArticleSelect({ articles = [], value, onChange }) {
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState(null);

  const selectedArticle = articles.find(
    (article) => String(article.id) === String(value)
  );

  const filteredArticles = articles.filter((article) =>
    String(article.title || "").toLowerCase().includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    if (!open) return undefined;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const gap = 8;
      const viewportPadding = 12;
      const below = window.innerHeight - rect.bottom - viewportPadding;
      const above = rect.top - viewportPadding;
      const placeAbove = below < 240 && above > below;
      const availableHeight = placeAbove ? above : below;
      const maxHeight = Math.max(150, Math.min(320, availableHeight - gap));
      const width = Math.min(rect.width, window.innerWidth - viewportPadding * 2);
      const left = Math.max(
        viewportPadding,
        Math.min(rect.left, window.innerWidth - width - viewportPadding)
      );

      setPosition({
        left,
        width,
        maxHeight,
        top: placeAbove ? undefined : rect.bottom + gap,
        bottom: placeAbove ? window.innerHeight - rect.top + gap : undefined,
      });
    };

    updatePosition();
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        event.target.closest?.("[data-linked-article-menu]")
      ) {
        return;
      }
      setOpen(false);
      setSearch("");
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setSearch("");
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const chooseArticle = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      <button
        ref={triggerRef}
        id="story-article"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl border border-[#dfe2e7] bg-white px-4 py-3 text-left text-[13.5px] font-medium text-[#252a32] shadow-sm outline-none transition hover:border-[#c8cdd5] focus:border-[#ce2638] focus:ring-2 focus:ring-[#ce2638]/10"
      >
        <span className={`min-w-0 flex-1 truncate ${selectedArticle ? "text-[#252a32]" : "text-[#8a909b]"}`}>
          {selectedArticle?.title || "No linked article"}
        </span>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && position && createPortal(
        <div
          data-linked-article-menu
          role="listbox"
          aria-label="Select linked article"
          className="z-[320] overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-[0_18px_50px_rgba(15,23,42,0.18)]"
          style={{
            position: "fixed",
            left: position.left,
            width: position.width,
            maxHeight: position.maxHeight,
            ...(position.top !== undefined
              ? { top: position.top }
              : { bottom: position.bottom }),
          }}
        >
          <div className="sticky top-0 z-10 bg-white pb-2">
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search articles..."
              aria-label="Search articles"
              className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-[#f8f9fb] px-3.5 text-[13px] text-[#252a32] outline-none transition placeholder:text-[#a3a9b4] focus:border-[#ce2638] focus:bg-white"
            />
          </div>

          <div className="max-h-[250px] overflow-y-auto overscroll-contain">
            <button
              type="button"
              role="option"
              aria-selected={!value}
              onClick={() => chooseArticle("")}
              className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-[#f5f6f8] ${
                !value ? "bg-[#fff4f5] font-bold text-[#ce2638]" : "text-[#626a76]"
              }`}
            >
              <span>No linked article</span>
              {!value && <Check size={15} className="shrink-0" />}
            </button>

            {filteredArticles.map((article) => {
              const selected = String(article.id) === String(value);

              return (
                <button
                  key={article.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => chooseArticle(String(article.id))}
                  title={article.title}
                  className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-[#f5f6f8] ${
                    selected ? "bg-[#fff4f5] font-bold text-[#ce2638]" : "text-[#343943]"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{article.title}</span>
                  {selected && <Check size={15} className="shrink-0" />}
                </button>
              );
            })}

            {filteredArticles.length === 0 && (
              <p className="px-3.5 py-6 text-center text-[12.5px] text-[#8a909b]">
                No articles found.
              </p>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ==========================================
   COMPONENT
========================================== */

export default function StoryEditorModal({
  story,
  media = [],
  articles = [],
  onClose,
  onSaved,
}) {
  const [storyRecord, setStoryRecord] = useState(story || null);
  const [form, setForm] = useState(EMPTY_STORY);
  const [scheduledAt, setScheduledAt] = useState("");
  const [scheduleError, setScheduleError] = useState("");

  const [slides, setSlides] = useState([]);
  const [slidesDirty, setSlidesDirty] = useState(false);

  const [loadingStory, setLoadingStory] = useState(false);
  const [savingStory, setSavingStory] = useState(false);
  const [savingSlides, setSavingSlides] = useState(false);

  const [slideForm, setSlideForm] = useState(EMPTY_SLIDE);
  const [editingSlideIndex, setEditingSlideIndex] = useState(null);

  const [activeTab, setActiveTab] = useState("details");
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    setStoryRecord(story || null);
    setSlides([]);
    setSlidesDirty(false);
    setSlideForm({ ...EMPTY_SLIDE });
    setEditingSlideIndex(null);
    setActiveTab("details");

    setScheduleError("");

    if (!story) {
      setForm({ ...EMPTY_STORY });
      setScheduledAt("");
      return;
    }

    setScheduledAt(getFutureDateTimeLocal(story.publish_at));

    setForm({
      ...EMPTY_STORY,
      title: story.title || "",
      publisher_label: story.publisher_label || "",
      status: getEditorStatus(story),
      publish_at: toDateTimeLocal(story.publish_at),
      expiry_hours: story.expiry_hours ?? 24,
      sort_order: story.sort_order ?? 0,
      cover_media_id: story.cover_media_id ? String(story.cover_media_id) : "",
      link_article_id: story.link_article_id
        ? String(story.link_article_id)
        : "",
    });
  }, [story]);

  useEffect(() => {
    if (!story?.id) return;

    const controller = new AbortController();

    const loadStory = async () => {
      setLoadingStory(true);

      try {
        const response = await getAdminStoryById(story.id, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const loaded = extractStory(response);

        setStoryRecord((current) => ({
          ...(current || {}),
          ...loaded,
        }));

        setSlides(normalizeExistingSlides(loaded?.slides || []));
        setSlidesDirty(false);
        setScheduledAt(getFutureDateTimeLocal(loaded.publish_at));
        setScheduleError("");

        setForm((current) => ({
          ...current,
          title: loaded.title ?? current.title,
          publisher_label: loaded.publisher_label ?? current.publisher_label,
          status: getEditorStatus(loaded),
          publish_at: loaded.publish_at
            ? toDateTimeLocal(loaded.publish_at)
            : current.publish_at,
          expiry_hours: loaded.expiry_hours ?? current.expiry_hours,
          sort_order: loaded.sort_order ?? current.sort_order,
          cover_media_id: loaded.cover_media_id
            ? String(loaded.cover_media_id)
            : current.cover_media_id,
          link_article_id: loaded.link_article_id
            ? String(loaded.link_article_id)
            : current.link_article_id,
        }));
      } catch (error) {
        if (error?.code !== "ERR_CANCELED" && error?.name !== "CanceledError") {
          toast.error(getErrorMessage(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingStory(false);
        }
      }
    };

    loadStory();

    return () => controller.abort();
  }, [story?.id]);

  const selectedCover = media.find(
    (item) => String(item.id) === String(form.cover_media_id)
  );

  const selectedSlideMedia = media.find(
    (item) => String(item.id) === String(slideForm.media_id)
  );

  /* ==========================================
     CLOSE (with unsaved-slides confirmation)
  ========================================== */

  const requestClose = () => {
    if (savingStory || savingSlides || loadingStory) return;

    if (slidesDirty) {
      setDialog({
        title: "Discard unsaved slide changes?",
        message:
          "You have unsaved slide changes. Closing now will discard them.",
        confirmLabel: "Discard and close",
        tone: "ink",
        onConfirm: () => {
          setDialog(null);
          onClose();
        },
      });

      return;
    }

    onClose();
  };

  // Esc closes the editor, unless a confirmation is open on top of it
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    if (dialog) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog]);

  /* ==========================================
     STORY DETAILS
  ========================================== */

  const updateForm = (changes) =>
    setForm((current) => ({ ...current, ...changes }));

  const handleStatusChange = (nextStatus) => {
    updateForm({ status: nextStatus });
    setScheduleError("");

    if (nextStatus === "scheduled" && !scheduledAt) {
      setScheduledAt(getFutureDateTimeLocal(storyRecord?.publish_at));
    }
  };

  const handleStorySave = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      toast.error("Story title is required.");
      setActiveTab("details");
      return;
    }

    if (Number(form.expiry_hours) < 1) {
      toast.error("Expiry must be at least one hour.");
      return;
    }

    let scheduledAtIso = null;

    if (form.status === "scheduled") {
      if (!scheduledAt) {
        setScheduleError("Please select a publication date and time.");
        return;
      }

      scheduledAtIso = toIsoDate(scheduledAt);

      if (!scheduledAtIso || new Date(scheduledAtIso).getTime() <= Date.now()) {
        setScheduleError("Please select a future date and time.");
        return;
      }
    }

    setScheduleError("");

    // Only editable metadata belongs in the regular create/update request.
    // Status and publication time are managed by their dedicated endpoints.
    const payload = {
      title: form.title.trim(),
      publisher_label: form.publisher_label.trim() || null,
      expiry_hours: Number(form.expiry_hours) || 24,
      sort_order: Number(form.sort_order) || 0,
      cover_media_id: form.cover_media_id ? Number(form.cover_media_id) : null,
      link_article_id: form.link_article_id
        ? Number(form.link_article_id)
        : null,
    };

    const previousStatus = getEditorStatus(storyRecord);
    const wasExistingStory = Boolean(storyRecord?.id);

    setSavingStory(true);

    try {
      const response = wasExistingStory
        ? await updateAdminStory(storyRecord.id, payload)
        : await createAdminStory(payload);

      const saved = extractStory(response);
      const storyId = saved?.id || storyRecord?.id;

      if (!storyId) {
        throw new Error(
          "The story was saved, but the server did not return its ID."
        );
      }

      const updatedStory = {
        ...(storyRecord || {}),
        ...(saved || {}),
        ...payload,
        id: storyId,
      };

      let statusResponse = null;

      if (form.status === "scheduled") {
        statusResponse = await scheduleAdminStory(storyId, {
          publish_at: scheduledAtIso,
        });
      } else if (form.status === "published" && previousStatus !== "published") {
        statusResponse = await publishAdminStory(storyId);
      } else if (form.status === "draft" && previousStatus !== "draft") {
        // This also clears a pending schedule when moving to Draft.
        statusResponse = await unpublishAdminStory(storyId);
      }

      const statusStory = statusResponse ? extractStory(statusResponse) : null;

      let finalStory = {
        ...updatedStory,
        ...(statusStory && typeof statusStory === "object" ? statusStory : {}),
      };

      // Read the server's authoritative status and publication timestamp.
      try {
        const refreshedResponse = await getAdminStoryById(storyId);
        const refreshedStory = extractStory(refreshedResponse);

        if (refreshedStory && typeof refreshedStory === "object") {
          finalStory = {
            ...finalStory,
            ...refreshedStory,
          };
        }
      } catch {
        // The write has succeeded; keep the response/local values if refresh fails.
      }

      setStoryRecord(finalStory);
      setForm((current) => ({
        ...current,
        status: getEditorStatus(finalStory),
        publish_at: toDateTimeLocal(finalStory.publish_at),
      }));
      setScheduledAt(getFutureDateTimeLocal(finalStory.publish_at));

      toast.success(
        form.status === "scheduled"
          ? "Story scheduled successfully."
          : form.status === "published"
            ? "Story published successfully."
            : wasExistingStory
              ? "Story updated successfully."
              : "Story created successfully."
      );

      onSaved?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingStory(false);
    }
  };

  /* ==========================================
     SLIDES
  ========================================== */

  const resetSlideForm = () => {
    setSlideForm({ ...EMPTY_SLIDE });
    setEditingSlideIndex(null);
  };

  const handleSlideFormChange = (field, value) => {
    setSlideForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const editSlide = (slide, index) => {
    setEditingSlideIndex(index);

    setSlideForm({
      headline: slide.headline || "",
      description: slide.description || "",
      link_url: slide.link_url || "",
      duration_sec: slide.duration_sec ?? 6,
      media_id: slide.media_id ? String(slide.media_id) : "",
    });
  };

  const handleSlideAddOrUpdate = (event) => {
    event.preventDefault();

    if (!slideForm.media_id) {
      toast.error("Please select media for this slide.");
      return;
    }

    const slidePayload = {
      headline: slideForm.headline.trim() || null,
      description: slideForm.description.trim() || null,
      link_url: slideForm.link_url.trim() || null,
      duration_sec: Math.max(1, Number(slideForm.duration_sec) || 6),
      media_id: Number(slideForm.media_id),
    };

    if (editingSlideIndex !== null) {
      setSlides((current) =>
        current.map((slide, index) =>
          index === editingSlideIndex
            ? { ...slidePayload, media: null }
            : slide
        )
      );

      toast.success("Slide updated in the editor.");
    } else {
      setSlides((current) => [...current, { ...slidePayload, media: null }]);

      toast.success("Slide added to the editor.");
    }

    setSlidesDirty(true);
    resetSlideForm();
  };

  const removeSlide = (index) => {
    setSlides((current) =>
      current.filter((_, currentIndex) => currentIndex !== index)
    );

    if (editingSlideIndex === index) {
      resetSlideForm();
    } else if (editingSlideIndex !== null && editingSlideIndex > index) {
      setEditingSlideIndex((current) => current - 1);
    }

    setSlidesDirty(true);
  };

  const handleSlideRemove = (index) => {
    setDialog({
      title: `Remove slide ${index + 1}?`,
      message:
        "It will be deleted from the database when you save the slide sequence.",
      confirmLabel: "Remove slide",
      tone: "brand",
      onConfirm: () => {
        setDialog(null);
        removeSlide(index);
      },
    });
  };

  const moveSlide = (index, direction) => {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= slides.length) return;

    setSlides((current) => {
      const updated = [...current];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated;
    });

    setSlidesDirty(true);
    resetSlideForm();
  };

  const handleSaveSlideSequence = async () => {
    if (!storyRecord?.id) {
      toast.error("Save the story before managing its slides.");
      setActiveTab("details");
      return;
    }

    if (slides.some((slide) => !slide.media_id)) {
      toast.error("Every slide must have a media item.");
      return;
    }

    const payload = slides.map((slide, index) => ({
      headline: slide.headline?.trim() || null,
      description: slide.description?.trim() || null,
      link_url: slide.link_url?.trim() || null,
      duration_sec: Math.max(1, Number(slide.duration_sec) || 6),
      sort_order: index,
      media_id: Number(slide.media_id),
    }));

    setSavingSlides(true);

    try {
      const response = await updateAdminStorySlides(storyRecord.id, payload);

      const updatedStory = extractStory(response);

      if (Array.isArray(updatedStory?.slides)) {
        setSlides(normalizeExistingSlides(updatedStory.slides));
      } else {
        // Reload the server's saved sequence if it is not included.
        const refreshedResponse = await getAdminStoryById(storyRecord.id);

        const refreshedStory = extractStory(refreshedResponse);

        setSlides(normalizeExistingSlides(refreshedStory?.slides || []));
      }

      setStoryRecord((current) => ({
        ...(current || {}),
        ...updatedStory,
      }));

      setSlidesDirty(false);
      resetSlideForm();

      toast.success("Story slide sequence saved successfully.");
      onSaved?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingSlides(false);
    }
  };

  const serverPublishTime = formatServerDate(storyRecord?.publish_at);

  return (
    <>
      <div
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) requestClose();
        }}
        className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="stories-editor-title"
          className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
        >
          <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
            <div>
              <h2
                id="stories-editor-title"
                className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
              >
                {storyRecord?.id ? "Edit story" : "Create story"}
              </h2>

              <p className="mt-2 text-[13px] text-[#7d8491]">
                {storyRecord?.id
                  ? `Story #${storyRecord.id}`
                  : "Create a new story, then add its slides."}
              </p>
            </div>

            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <X size={18} />
            </button>
          </header>

          <div className="px-6 pb-4 sm:px-7">
            <div
              role="tablist"
              aria-label="Story sections"
              className="inline-flex rounded-full bg-[#f1f2f5] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "details"}
                onClick={() => setActiveTab("details")}
                className={`h-10 rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                  activeTab === "details"
                    ? "bg-[#16181d] text-white"
                    : "text-[#626a76] hover:text-[#16181d]"
                }`}
              >
                Story details
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "slides"}
                onClick={() => setActiveTab("slides")}
                disabled={!storyRecord?.id}
                title={
                  storyRecord?.id ? undefined : "Save the story to add slides"
                }
                className={`h-10 rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-45 ${
                  activeTab === "slides"
                    ? "bg-[#16181d] text-white"
                    : "text-[#626a76] hover:text-[#16181d]"
                }`}
              >
                Slides ({slides.length}){slidesDirty ? " •" : ""}
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 sm:px-7">
            {loadingStory ? (
              <div className="space-y-4 py-2" aria-busy="true">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]"
                  />
                ))}
              </div>
            ) : activeTab === "details" ? (
              <form
                id="story-details-form"
                onSubmit={handleStorySave}
                className="flex flex-col gap-6"
              >
                <div className="flex flex-col gap-2">
                  <label htmlFor="story-title" className={labelClass}>
                    Story title <span className="text-[#ce2638]">*</span>
                  </label>

                  <input
                    id="story-title"
                    type="text"
                    value={form.title}
                    onChange={(event) => updateForm({ title: event.target.value })}
                    placeholder="Enter story title"
                    maxLength={200}
                    required
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="story-publisher" className={labelClass}>
                    Publisher label
                  </label>

                  <input
                    id="story-publisher"
                    type="text"
                    value={form.publisher_label}
                    onChange={(event) =>
                      updateForm({ publisher_label: event.target.value })
                    }
                    placeholder="24 Journalism"
                    maxLength={100}
                    className={inputClass}
                  />
                </div>

                <div className="rounded-2xl bg-[#f7f8fa] p-5">
                  <StoryScheduleFields
                    status={form.status}
                    scheduledAt={scheduledAt}
                    onStatusChange={handleStatusChange}
                    onScheduledAtChange={(value) => {
                      setScheduledAt(value);
                      setScheduleError("");
                    }}
                    error={scheduleError}
                  />

                  {serverPublishTime && (
                    <div className="mt-5 flex items-start gap-3 border-t border-[#e6e8ec] pt-4 text-[13px] text-[#626a76]">
                      <CalendarClock
                        size={16}
                        className="mt-0.5 shrink-0 text-[#a3a9b4]"
                      />

                      <span>
                        Publication time recorded by the server:{" "}
                        <strong className="font-bold text-[#252a32]">
                          {serverPublishTime}
                        </strong>
                        . To change it, use Scheduled above.
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="story-expiry" className={labelClass}>
                      Expiry (hours)
                    </label>

                    <input
                      id="story-expiry"
                      type="number"
                      min="1"
                      max="8760"
                      value={form.expiry_hours}
                      onChange={(event) =>
                        updateForm({ expiry_hours: event.target.value })
                      }
                      className={inputClass}
                    />

                    <span className={hintClass}>
                      How long the story stays up after publication.
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="story-sort" className={labelClass}>
                      Display order
                    </label>

                    <input
                      id="story-sort"
                      type="number"
                      value={form.sort_order}
                      onChange={(event) =>
                        updateForm({ sort_order: event.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="story-article" className={labelClass}>
                    Linked article
                  </label>

                  <LinkedArticleSelect
                    articles={articles}
                    value={form.link_article_id}
                    onChange={(value) => updateForm({ link_article_id: value })}
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={labelClass}>Cover image</span>

                    {form.cover_media_id && (
                      <button
                        type="button"
                        onClick={() => updateForm({ cover_media_id: "" })}
                        className="text-[12.5px] font-bold text-[#ce2638] hover:underline"
                      >
                        Remove cover
                      </button>
                    )}
                  </div>

                  <MediaChoice
                    items={media}
                    value={form.cover_media_id}
                    onChange={(id) => updateForm({ cover_media_id: id })}
                    emptyText="No images are available in the media library yet."
                  />

                  <SelectedMediaNote item={selectedCover} />
                </div>
              </form>
            ) : (
              <div className="flex flex-col gap-6">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-[13px] leading-relaxed text-[#7d8491]">
                    Add, edit, remove and reorder slides, then save the
                    complete sequence.
                  </p>

                  <span className="shrink-0 rounded-full bg-[#f4f5f7] px-3.5 py-1.5 text-[12px] font-semibold text-[#626a76]">
                    <strong className="font-extrabold text-[#16181d]">
                      {slides.length}
                    </strong>{" "}
                    {slides.length === 1 ? "slide" : "slides"}
                  </span>
                </div>

                {slidesDirty && (
                  <div
                    role="status"
                    className="rounded-2xl bg-[#fff4f5] px-5 py-3.5 text-[13px] font-semibold text-[#b34553] ring-1 ring-[#f6d3d8]"
                  >
                    You have unsaved slide changes.
                  </div>
                )}

                {slides.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-dashed border-[#d9dce2] bg-[#fafbfc] px-4 py-10 text-center">
                    <strong className="text-[14px] font-bold text-[#343943]">
                      No slides added yet
                    </strong>

                    <span className="text-[13px] text-[#7d8491]">
                      Add the first slide using the form below.
                    </span>
                  </div>
                ) : (
                  <ol className="flex flex-col gap-3">
                    {slides.map((slide, index) => (
                      <li
                        key={index}
                        className={`flex flex-wrap items-center gap-4 rounded-2xl bg-white p-3 sm:flex-nowrap ${
                          editingSlideIndex === index
                            ? "ring-2 ring-[#ce2638]"
                            : "ring-1 ring-[#e6e8ec]"
                        }`}
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[12px] font-extrabold text-[#ce2638]">
                          {index + 1}
                        </span>

                        <SlideThumb url={getSlideMedia(slide, media)} />

                        <div className="min-w-0 flex-1">
                          <strong className="block truncate text-[13.5px] font-bold text-[#16181d]">
                            {slide.headline || `Slide ${index + 1}`}
                          </strong>

                          <span className="mt-0.5 block truncate text-[12.5px] text-[#8a909b]">
                            {slide.description || "No description"}
                          </span>

                          <small className="mt-1 block text-[12px] font-semibold text-[#a3a9b4]">
                            {slide.duration_sec ?? 6}s on screen
                          </small>
                        </div>

                        <div className="ml-auto flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveSlide(index, -1)}
                            disabled={index === 0 || savingSlides}
                            aria-label="Move slide up"
                            className={iconButton}
                          >
                            <ChevronUp size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => moveSlide(index, 1)}
                            disabled={index === slides.length - 1 || savingSlides}
                            aria-label="Move slide down"
                            className={iconButton}
                          >
                            <ChevronDown size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => editSlide(slide, index)}
                            aria-label={`Edit slide ${index + 1}`}
                            className={iconButton}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSlideRemove(index)}
                            disabled={savingSlides}
                            aria-label={`Remove slide ${index + 1}`}
                            className={`${iconButton} hover:!bg-[#fff0f2] hover:!text-[#ce2638]`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                <form
                  onSubmit={handleSlideAddOrUpdate}
                  className="flex flex-col gap-5 rounded-2xl bg-[#f7f8fa] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className={`${headingFont} text-[22px] font-bold leading-none text-[#16181d]`}
                    >
                      {editingSlideIndex !== null
                        ? `Edit slide ${editingSlideIndex + 1}`
                        : "Add a new slide"}
                    </h3>

                    {editingSlideIndex !== null && (
                      <button
                        type="button"
                        onClick={resetSlideForm}
                        className="text-[12.5px] font-bold text-[#ce2638] hover:underline"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <span className={labelClass}>
                      Slide media <span className="text-[#ce2638]">*</span>
                    </span>

                    <MediaChoice
                      items={media}
                      value={slideForm.media_id}
                      onChange={(id) => handleSlideFormChange("media_id", id)}
                      emptyText="No images are available in the media library yet."
                    />

                    <SelectedMediaNote item={selectedSlideMedia} />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="slide-headline" className={labelClass}>
                      Headline
                    </label>

                    <input
                      id="slide-headline"
                      type="text"
                      value={slideForm.headline}
                      onChange={(event) =>
                        handleSlideFormChange("headline", event.target.value)
                      }
                      placeholder="Slide headline"
                      maxLength={250}
                      className={inputClass}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="slide-description" className={labelClass}>
                      Description
                    </label>

                    <textarea
                      id="slide-description"
                      rows={3}
                      value={slideForm.description}
                      onChange={(event) =>
                        handleSlideFormChange("description", event.target.value)
                      }
                      placeholder="Short slide description"
                      maxLength={500}
                      className={textareaClass}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_170px]">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="slide-link" className={labelClass}>
                        Link URL
                      </label>

                      <input
                        id="slide-link"
                        type="url"
                        value={slideForm.link_url}
                        onChange={(event) =>
                          handleSlideFormChange("link_url", event.target.value)
                        }
                        placeholder="https://example.com"
                        maxLength={400}
                        className={inputClass}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label htmlFor="slide-duration" className={labelClass}>
                        Duration (seconds)
                      </label>

                      <input
                        id="slide-duration"
                        type="number"
                        min="1"
                        max="120"
                        value={slideForm.duration_sec}
                        onChange={(event) =>
                          handleSlideFormChange("duration_sec", event.target.value)
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2"
                  >
                    <Plus size={16} strokeWidth={2.4} />
                    {editingSlideIndex !== null
                      ? "Update slide"
                      : "Add slide to editor"}
                  </button>
                </form>
              </div>
            )}
          </div>

          {!loadingStory && (
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
              {activeTab === "slides" ? (
                <div className="min-w-0">
                  <strong className="block text-[13px] font-bold text-[#252a32]">
                    {slidesDirty ? "Changes not saved" : "Slide sequence is saved"}
                  </strong>

                  <span className="text-[12px] text-[#8a909b]">
                    {slidesDirty
                      ? "Your changes stay local until you save the sequence."
                      : "All slides match the saved sequence."}
                  </span>
                </div>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={requestClose}
                  disabled={savingStory || savingSlides}
                  className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:opacity-50"
                >
                  Close
                </button>

                {activeTab === "details" ? (
                  <button
                    type="submit"
                    form="story-details-form"
                    disabled={savingStory}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingStory && (
                      <LoaderCircle size={16} className="animate-spin" />
                    )}
                    {savingStory
                      ? "Saving…"
                      : storyRecord?.id
                        ? "Save changes"
                        : "Create story"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveSlideSequence}
                    disabled={!slidesDirty || savingSlides}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingSlides && (
                      <LoaderCircle size={16} className="animate-spin" />
                    )}
                    {savingSlides ? "Saving sequence…" : "Save slide sequence"}
                  </button>
                )}
              </div>
            </footer>
          )}
        </section>
      </div>

      {/* Rendered after the modal so it stacks above it */}
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </>
  );
}