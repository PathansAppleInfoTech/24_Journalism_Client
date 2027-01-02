import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  Save,
  Send,
  Eye,
  CalendarClock,
  CalendarDays,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Archive,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  ArrowLeft,
  Search,
  Settings2,
  FileText,
  Image as ImageIcon,
  AlertCircle,
  ChevronDown,
  Check,
  Tags,
  X,
  Send as PublishIcon,
} from "lucide-react";

import toast from "react-hot-toast";

import ArticleBlockEditor from "../../components/admin/articles/ArticleBlockEditor";
import ArticleMediaPicker from "../../components/admin/articles/ArticleMediaPicker";

import {
  statusStyles,
  normalizeStatus,
  getStatusLabel,
} from "../../components/admin/articles/articleStatus";

import {
  headingFont,
  panelClass,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
  selectClass,
} from "../../components/admin/articles/articleEditorStyles";

import {
  getAdminArticleById,
  getAdminCategories,
  getAdminTags,
  createAdminArticle,
  updateAdminArticle,
  replaceArticleTags,
  submitArticleForReview,
  reviewArticle,
  publishAdminArticle,
  scheduleAdminArticle,
  archiveAdminArticle,
} from "../../services/admin/articleService";

const INITIAL_FORM = {
  title: "",
  slug: "",
  subtitle: "",
  excerpt: "",
  category_id: "",
  image_caption: "",
  image_credit: "",

  is_featured: false,
  is_breaking: false,
  is_trending: false,

  seo_title: "",
  meta_description: "",
  canonical_url: "",
};

const INITIAL_BLOCKS = [
  {
    type: "paragraph",
    text: "",
  },
];

const LOCKED_STATUSES = [];

const FEATURE_OPTIONS = [
  {
    key: "is_featured",
    label: "Featured article",
    description: "Highlight this story on the site.",
  },
  {
    key: "is_breaking",
    label: "Breaking news",
    description: "Mark as breaking coverage.",
  },
  {
    key: "is_trending",
    label: "Trending",
    description: "Mark as trending content.",
  },
];

/* ==========================================
   DATA HELPERS (unchanged logic)
========================================== */

function normalizeRows(response, keys) {
  const data = response?.data || response || {};

  for (const key of keys) {
    if (Array.isArray(data[key])) {
      return data[key];
    }

    if (Array.isArray(data.data?.[key])) {
      return data.data[key];
    }
  }

  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data)) return data;

  return [];
}

function getArticleFromResponse(response) {
  const data = response?.data || response || {};

  return data.article || data.data?.article || null;
}

function isCanceledRequest(error, signal) {
  return (
    signal?.aborted ||
    error?.name === "AbortError" ||
    error?.name === "CanceledError" ||
    error?.code === "ERR_CANCELED"
  );
}

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

function toTagIds(tags = []) {
  return tags
    .map((tag) => Number(tag.id ?? tag.tag_id ?? tag))
    .filter((id) => Number.isSafeInteger(id) && id > 0);
}

function getContentData(article) {
  if (Array.isArray(article?.content_blocks)) {
    return {
      mode: "blocks",
      blocks: article.content_blocks,
      legacyContent: "",
    };
  }

  let content = article?.content || "";

  try {
    const parsed = JSON.parse(content);

    if (Array.isArray(parsed)) {
      return {
        mode: "blocks",
        blocks: parsed,
        legacyContent: "",
      };
    }
  } catch {
    // Existing legacy HTML/text remains available as a string.
  }

  return {
    mode: "legacy",
    blocks: [],
    legacyContent: content,
  };
}

function generateEnglishSlug(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildPayload(form, blocks, contentMode, legacyContent, featuredMedia) {
  const payload = {
    title: form.title.trim(),
    slug: form.slug.trim(),
    subtitle: form.subtitle.trim() || null,
    excerpt: form.excerpt.trim() || null,

    category_id: form.category_id ? Number(form.category_id) : null,

    featured_image_id: featuredMedia?.id
      ? Number(featuredMedia.id)
      : null,

    image_caption: form.image_caption.trim() || null,
    image_credit: form.image_credit.trim() || null,

    is_featured: Boolean(form.is_featured),
    is_breaking: Boolean(form.is_breaking),
    is_trending: Boolean(form.is_trending),

    seo_title: form.seo_title.trim() || null,
    meta_description: form.meta_description.trim() || null,
    canonical_url: form.canonical_url.trim() || null,
  };

  if (contentMode === "blocks") {
    payload.content_blocks = blocks;
  } else {
    payload.content = legacyContent;
  }

  return payload;
}

function validateArticle(form, blocks, contentMode, legacyContent) {
  if (!form.title.trim()) {
    return "Article headline is required.";
  }

  if (form.title.trim().length > 300) {
    return "Headline cannot exceed 300 characters.";
  }

  if (!form.slug.trim()) {
    return "Article URL slug is required. Enter an English or Manglish slug.";
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim().toLowerCase())) {
    return "Use lowercase English letters, numbers and hyphens only in the URL slug.";
  }

  if (contentMode === "legacy") {
    if (!legacyContent.trim()) {
      return "Article content is required.";
    }

    return null;
  }

  if (!blocks.length) {
    return "Add at least one content block.";
  }

  if (blocks.length > 200) {
    return "An article cannot contain more than 200 blocks.";
  }

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];

    if (
      ["image", "video"].includes(block.type) &&
      !block.media_id &&
      !block.url?.trim() &&
      !block.src?.trim()
    ) {
      return `Select media for block ${index + 1}.`;
    }
  }

  const hasContent = blocks.some((block) => {
    if (["divider"].includes(block.type)) {
      return false;
    }

    if (["image", "video"].includes(block.type)) {
      return Boolean(block.media_id || block.url || block.src);
    }

    if (block.type === "list") {
      return (block.items || []).some((item) => String(item).trim());
    }

    return Boolean(
      String(block.text || "").trim() || String(block.title || "").trim()
    );
  });

  if (!hasContent) {
    return "Add some article content before saving.";
  }

  return null;
}

/* ==========================================
   SMALL UI PIECES
========================================== */

function AutoGrowTextarea({ value, className, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) return;

    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={className}
      {...props}
    />
  );
}

function Panel({ title, description, icon: Icon, children, className = "" }) {
  return (
    <section className={`${panelClass} ${className}`}>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2
            className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            {title}
          </h2>

          {description && (
            <p className="mt-2 text-[13px] leading-relaxed text-[#7d8491]">
              {description}
            </p>
          )}
        </div>

        {Icon && (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76]">
            <Icon size={18} />
          </span>
        )}
      </div>

      {children}
    </section>
  );
}

function Field({ label, htmlFor, required, hint, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
        {required && <span className="ml-1 text-[#ce2638]">*</span>}
      </label>

      {children}

      {hint && <span className={hintClass}>{hint}</span>}
    </div>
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

        <span className="block h-6 w-11 rounded-full bg-[#d9dce2] transition-colors peer-checked:bg-[#ce2638] peer-focus-visible:ring-2 peer-focus-visible:ring-[#16181d] peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />

        <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function StatusPill({ status }) {
  const style = statusStyles[normalizeStatus(status)];

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold ${style.pill}`}
    >
      <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {getStatusLabel(status)}
    </span>
  );
}

function SeoPreview({ title, url, description }) {
  return (
    <div className="rounded-2xl bg-[#f7f8fa] p-4">
      <span className="text-[11.5px] font-semibold text-[#8a909b]">
        Search preview
      </span>

      <p className="mt-2 truncate text-[12px] text-[#626a76]">{url}</p>

      <p className="mt-1 line-clamp-2 text-[16px] font-semibold leading-snug text-[#2f6fe4]">
        {title || "Your headline appears here"}
      </p>

      <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-[#626a76]">
        {description || "Add a meta description or excerpt to control this text."}
      </p>
    </div>
  );
}

function ConfirmDialog({ dialog, onCancel }) {
  useEffect(() => {
    if (!dialog) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, onCancel]);

  if (!dialog) return null;

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-[250] grid place-items-center bg-[#0e1117]/55 p-4 backdrop-blur-sm"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-text"
        className="w-full max-w-md rounded-3xl bg-white p-7 shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <h2
          id="confirm-dialog-title"
          className={`${headingFont} text-[30px] font-bold leading-none text-[#16181d]`}
        >
          {dialog.title}
        </h2>

        <p
          id="confirm-dialog-text"
          className="mt-4 text-[14px] leading-relaxed text-[#626a76]"
        >
          {dialog.message}
        </p>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={dialog.onConfirm}
            className={`h-11 rounded-full px-6 text-[13.5px] font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] ${dialog.tone === "brand"
              ? "bg-[#ce2638] hover:bg-[#b51f30]"
              : "bg-[#16181d] hover:bg-[#2a2e37]"
              }`}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const barButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-45";

/* ==========================================
   CUSTOM DATE + TIME PICKER
   Replaces the browser's native datetime-local calendar.
========================================== */

const pad2 = (value) => String(value).padStart(2, "0");

function getLocalDateTimeParts(value) {
  const match = String(value || "").match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
  );

  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    hour < 0 || hour > 23 ||
    minute < 0 || minute > 59
  ) {
    return null;
  }

  return {
    date,
    hour: pad2(hour % 12 || 12),
    minute: pad2(minute),
    period: hour >= 12 ? "PM" : "AM",
  };
}

function getDefaultClockParts() {
  const date = new Date();
  date.setMinutes(date.getMinutes() + 60);

  return {
    hour: pad2(date.getHours() % 12 || 12),
    minute: pad2(date.getMinutes()),
    period: date.getHours() >= 12 ? "PM" : "AM",
  };
}

function makeLocalDateTimeValue(date, clock) {
  const hour = Number(clock.hour);
  const minute = Number(clock.minute);

  if (
    !date ||
    !Number.isInteger(hour) || hour < 1 || hour > 12 ||
    !Number.isInteger(minute) || minute < 0 || minute > 59
  ) {
    return "";
  }

  const hour24 = (hour % 12) + (clock.period === "PM" ? 12 : 0);

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(hour24)}:${pad2(minute)}`;
}

function dateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function DateTimePicker({ value, onChange, disabled = false }) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const lastValueRef = useRef(value);

  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = getLocalDateTimeParts(value);
    const date = initial?.date || new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [clock, setClock] = useState(() =>
    getLocalDateTimeParts(value) || getDefaultClockParts()
  );

  const parsedValue = getLocalDateTimeParts(value);
  const selectedDate = parsedValue?.date || null;
  const today = new Date();
  const todayKey = dateKey(today);
  const selectedKey = selectedDate ? dateKey(selectedDate) : "";

  // Keep the picker in sync if its value is changed by the parent,
  // while avoiding cursor jumps during edits made inside the picker.
  useEffect(() => {
    if (value === lastValueRef.current) return;

    lastValueRef.current = value;
    const parsed = getLocalDateTimeParts(value);

    if (parsed) {
      setClock({
        hour: parsed.hour,
        minute: parsed.minute,
        period: parsed.period,
      });
      setVisibleMonth(
        new Date(parsed.date.getFullYear(), parsed.date.getMonth(), 1)
      );
    } else if (!value) {
      const now = new Date();
      setClock(getDefaultClockParts());
      setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }
  }, [value]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      1
    );
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const start = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      1 - mondayOffset
    );

    return Array.from({ length: 42 }, (_, index) =>
      new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + index
      )
    );
  }, [visibleMonth]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 12;
    const gap = 8;
    const width = Math.min(340, window.innerWidth - viewportPadding * 2);
    const estimatedHeight = 430;
    const belowSpace =
      window.innerHeight - rect.bottom - gap - viewportPadding;
    const aboveSpace = rect.top - gap - viewportPadding;
    const placeAbove =
      belowSpace < estimatedHeight && aboveSpace > belowSpace;
    const availableSpace = Math.max(
      220,
      Math.min(estimatedHeight, placeAbove ? aboveSpace : belowSpace)
    );
    const left = Math.max(
      viewportPadding,
      Math.min(rect.left, window.innerWidth - width - viewportPadding)
    );
    const top = placeAbove
      ? Math.max(viewportPadding, rect.top - gap - availableSpace)
      : Math.min(
          rect.bottom + gap,
          window.innerHeight - viewportPadding - availableSpace
        );

    setPosition({ top, left, width, maxHeight: availableSpace });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return undefined;
    }

    updatePosition();

    const handleViewportChange = () => updatePosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }

      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const commitDate = (date, nextClock = clock) => {
    const nextValue = makeLocalDateTimeValue(date, nextClock);
    if (nextValue) {
      lastValueRef.current = nextValue;
      onChange(nextValue);
    }
  };

  const handleClockChange = (field, rawValue) => {
    const digits = String(rawValue).replace(/\D/g, "").slice(0, 2);
    const nextClock = { ...clock, [field]: digits };
    setClock(nextClock);

    if (!selectedDate) return;

    const hour = Number(nextClock.hour);
    const minute = Number(nextClock.minute);

    if (
      nextClock.hour.length > 0 &&
      nextClock.minute.length > 0 &&
      hour >= 1 && hour <= 12 &&
      minute >= 0 && minute <= 59
    ) {
      commitDate(selectedDate, nextClock);
    }
  };

  const normalizeClockField = (field) => {
    const current = clock[field];
    let nextValue = current;

    if (field === "hour") {
      const parsed = Number(current);
      nextValue = pad2(Number.isFinite(parsed) && parsed >= 1 && parsed <= 12 ? parsed : 12);
    } else {
      const parsed = Number(current);
      nextValue = pad2(Number.isFinite(parsed) && parsed >= 0 && parsed <= 59 ? parsed : 0);
    }

    const nextClock = { ...clock, [field]: nextValue };
    setClock(nextClock);

    if (selectedDate) commitDate(selectedDate, nextClock);
  };

  const chooseDate = (date) => {
    if (dateKey(date) < todayKey) return;
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    commitDate(date);
  };

  const chooseToday = () => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    commitDate(date);
  };

  const clearDate = () => {
    lastValueRef.current = "";
    onChange("");
    setClock(getDefaultClockParts());
    setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(visibleMonth);

  const selectedLabel = parsedValue
    ? `${new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(parsedValue.date)} · ${pad2(parsedValue.hour)}:${pad2(parsedValue.minute)} ${parsedValue.period}`
    : "Choose publication date and time";

  const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <>
      <button
        ref={triggerRef}
        id="article-scheduled-at"
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`${inputClass} flex min-h-[48px] w-full items-center justify-between gap-3 text-left transition-all duration-200 ${
          open
            ? "border-[#ce2638] bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10)]"
            : "hover:border-[#c9cdd5]"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#fff0f2] text-[#ce2638]">
            <CalendarDays size={17} />
          </span>
          <span className="min-w-0">
            <span className={`block truncate text-[13px] font-bold ${parsedValue ? "text-[#252a32]" : "text-[#8a909b]"}`}>
              {selectedLabel}
            </span>
            <span className="mt-0.5 block text-[10.5px] font-medium text-[#9aa1ad]">
              Local publication time
            </span>
          </span>
        </span>

        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && position && createPortal(
        <div
          ref={menuRef}
          role="dialog"
          aria-label="Choose publication date and time"
          style={{
            position: "fixed",
            top: position.top,
            left: position.left,
            width: position.width,
            maxHeight: position.maxHeight,
            zIndex: 100000,
          }}
          className="overflow-y-auto rounded-2xl border border-[#e6e8ec] bg-white p-4 shadow-[0_20px_60px_rgba(18,22,31,0.22)]"
        >
          {/* CALENDAR HEADER */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ce2638]">
                Publication date
              </p>
              <h3 className="mt-1 text-[16px] font-bold text-[#16181d]">
                {monthLabel}
              </h3>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setVisibleMonth((current) =>
                  new Date(current.getFullYear(), current.getMonth() - 1, 1)
                )}
                className="grid h-8 w-8 place-items-center rounded-full text-[#626a76] transition-colors hover:bg-[#f1f2f5] hover:text-[#16181d]"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setVisibleMonth((current) =>
                  new Date(current.getFullYear(), current.getMonth() + 1, 1)
                )}
                className="grid h-8 w-8 place-items-center rounded-full text-[#626a76] transition-colors hover:bg-[#f1f2f5] hover:text-[#16181d]"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          {/* WEEKDAYS */}
          <div className="mb-1 grid grid-cols-7 gap-1">
            {weekdayLabels.map((day) => (
              <span
                key={day}
                className="grid h-8 place-items-center text-[10px] font-bold uppercase tracking-wide text-[#9aa1ad]"
              >
                {day}
              </span>
            ))}
          </div>

          {/* DAYS */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((date) => {
              const key = dateKey(date);
              const inMonth = date.getMonth() === visibleMonth.getMonth();
              const selected = key === selectedKey;
              const isToday = key === todayKey;
              const isPast = key < todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={isPast}
                  aria-pressed={selected}
                  aria-label={new Intl.DateTimeFormat("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }).format(date)}
                  onClick={() => chooseDate(date)}
                  className={`relative grid aspect-square min-w-0 place-items-center rounded-xl text-[12px] font-semibold transition-all ${
                    selected
                      ? "bg-[#ce2638] text-white shadow-[0_5px_14px_rgba(206,38,56,0.24)]"
                      : isPast
                        ? "cursor-not-allowed text-[#d5d8de]"
                        : inMonth
                          ? "text-[#343943] hover:bg-[#fff0f2] hover:text-[#ce2638]"
                          : "text-[#c0c5ce] hover:bg-[#f7f8fa]"
                  } ${isToday && !selected ? "ring-1 ring-inset ring-[#ce2638]" : ""}`}
                >
                  {date.getDate()}
                  {isToday && !selected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ce2638]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* TODAY SHORTCUT */}
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={chooseToday}
              className="rounded-full px-3 py-1.5 text-[11.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2]"
            >
              Today
            </button>
          </div>

          {/* TIME SELECTOR */}
          <div className="mt-3 border-t border-[#eceef1] pt-4">
            <div className="mb-3 flex items-center gap-2">
              <Clock3 size={15} className="text-[#ce2638]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7d8491]">
                Publication time
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-semibold text-[#8a909b]">Hour</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={clock.hour}
                  onChange={(event) => handleClockChange("hour", event.target.value)}
                  onBlur={() => normalizeClockField("hour")}
                  aria-label="Hour"
                  placeholder="09"
                  className="h-10 w-full rounded-xl border border-[#e6e8ec] bg-[#f8f9fb] px-3 text-center text-[14px] font-bold text-[#252a32] outline-none transition focus:border-[#ce2638] focus:bg-white focus:ring-2 focus:ring-[#ce2638]/10"
                />
              </label>

              <span className="mt-5 text-[16px] font-bold text-[#9aa1ad]">:</span>

              <label className="min-w-0 flex-1">
                <span className="mb-1 block text-[10px] font-semibold text-[#8a909b]">Minute</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={clock.minute}
                  onChange={(event) => handleClockChange("minute", event.target.value)}
                  onBlur={() => normalizeClockField("minute")}
                  aria-label="Minute"
                  placeholder="00"
                  className="h-10 w-full rounded-xl border border-[#e6e8ec] bg-[#f8f9fb] px-3 text-center text-[14px] font-bold text-[#252a32] outline-none transition focus:border-[#ce2638] focus:bg-white focus:ring-2 focus:ring-[#ce2638]/10"
                />
              </label>

              <div className="mt-5 flex h-10 shrink-0 items-center rounded-xl bg-[#f1f2f5] p-1">
                {["AM", "PM"].map((period) => (
                  <button
                    key={period}
                    type="button"
                    aria-pressed={clock.period === period}
                    onClick={() => {
                      const nextClock = { ...clock, period };
                      setClock(nextClock);
                      if (selectedDate) commitDate(selectedDate, nextClock);
                    }}
                    className={`h-8 rounded-lg px-2.5 text-[11px] font-bold transition-colors ${
                      clock.period === period
                        ? "bg-white text-[#ce2638] shadow-sm"
                        : "text-[#7d8491] hover:text-[#343943]"
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            </div>

            {!selectedDate && (
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#9aa1ad]">
                Select a date above, then confirm the publication time.
              </p>
            )}
          </div>

          {/* FOOTER */}
          <div className="mt-4 flex items-center justify-between border-t border-[#eceef1] pt-3">
            <button
              type="button"
              onClick={clearDate}
              className="rounded-full px-3 py-2 text-[11.5px] font-bold text-[#7d8491] transition-colors hover:bg-[#f4f5f7] hover:text-[#ce2638]"
            >
              Clear
            </button>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-[#16181d] px-5 py-2 text-[11.5px] font-bold text-white transition-colors hover:bg-[#343943]"
            >
              Done
            </button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ==========================================
   CUSTOM CATEGORY SELECT
========================================== */

function CategorySelect({ categories, value, onChange, disabled }) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState(null);

  const selectedCategory = categories.find(
    (category) => String(category.id) === String(value)
  );

  const filteredCategories = categories.filter((category) =>
    String(category.name || "").toLowerCase().includes(query.trim().toLowerCase())
  );

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const gap = 8;
    const viewportPadding = 12;
    const belowSpace = window.innerHeight - rect.bottom - gap - viewportPadding;
    const aboveSpace = rect.top - gap - viewportPadding;
    const placeAbove = belowSpace < 230 && aboveSpace > belowSpace;
    const availableSpace = Math.max(
      140,
      Math.min(320, placeAbove ? aboveSpace : belowSpace)
    );

    setPosition({
      left: Math.max(
        viewportPadding,
        Math.min(rect.left, window.innerWidth - rect.width - viewportPadding)
      ),
      top: placeAbove
        ? Math.max(viewportPadding, rect.top - gap - availableSpace)
        : rect.bottom + gap,
      width: Math.min(rect.width, window.innerWidth - viewportPadding * 2),
      maxHeight: availableSpace,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;

    updatePosition();
    searchRef.current?.focus();

    const handleViewportChange = () => updatePosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }

      setOpen(false);
      setQuery("");
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const chooseCategory = (categoryId) => {
    onChange(categoryId);
    setOpen(false);
    setQuery("");
  };

  return (
    <>
      <button
        ref={triggerRef}
        id="article-category"
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="article-category-options"
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
          setQuery("");
        }}
        className={`${selectClass} flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className={`min-w-0 truncate ${selectedCategory ? "text-[#252a32]" : "text-[#8a909b]"}`}>
          {selectedCategory?.name || "Select a category"}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && position &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              left: position.left,
              top: position.top,
              width: position.width,
              maxHeight: position.maxHeight,
              zIndex: 1000,
            }}
            className="overflow-hidden rounded-2xl border border-[#e6e8ec] bg-white p-2 shadow-[0_18px_48px_rgba(18,22,31,0.18)]"
          >
            <div className="relative mb-2">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa1ad]"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
                className="h-10 w-full rounded-xl border border-[#eceef1] bg-[#f8f9fb] pl-9 pr-3 text-[13px] text-[#252a32] outline-none transition placeholder:text-[#a3a9b4] focus:border-[#ce2638]/50 focus:bg-white focus:ring-2 focus:ring-[#ce2638]/10"
              />
            </div>

            <div
              id="article-category-options"
              role="listbox"
              aria-label="Categories"
              className="max-h-[min(240px,calc(100vh-180px))] overflow-y-auto"
            >
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => chooseCategory("")}
                className={`flex min-h-10 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${!value
                  ? "bg-[#fff0f2] font-bold text-[#ce2638]"
                  : "text-[#626a76] hover:bg-[#f4f5f7] hover:text-[#16181d]"
                  }`}
              >
                <span>No category</span>
                {!value && <Check size={15} strokeWidth={2.5} />}
              </button>

              {filteredCategories.map((category) => {
                const selected = String(category.id) === String(value);

                return (
                  <button
                    key={category.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => chooseCategory(String(category.id))}
                    className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${selected
                      ? "bg-[#fff0f2] font-bold text-[#ce2638]"
                      : "text-[#343943] hover:bg-[#f4f5f7]"
                      }`}
                  >
                    <span className="min-w-0 truncate">{category.name}</span>
                    {selected && <Check size={15} className="shrink-0" strokeWidth={2.5} />}
                  </button>
                );
              })}

              {filteredCategories.length === 0 && (
                <p className="px-3 py-5 text-center text-[12.5px] text-[#8a909b]">
                  No matching categories found.
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function TagMultiSelect({
  tags = [],
  selectedIds = [],
  onToggle,
  disabled = false,
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState(null);

  // Normalize selected IDs.
  const selected = selectedIds.map(Number);

  // Get selected tags.
  const selectedTags = tags.filter((tag) =>
    selected.includes(Number(tag.id))
  );

  // Search tags.
  const filteredTags = tags.filter((tag) =>
    String(tag.name || "")
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  // ============================================
  // DROPDOWN POSITION
  // ============================================

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;

    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    const gap = 8;
    const viewportPadding = 12;

    const belowSpace =
      window.innerHeight -
      rect.bottom -
      gap -
      viewportPadding;

    const aboveSpace =
      rect.top -
      gap -
      viewportPadding;

    const placeAbove =
      belowSpace < 230 &&
      aboveSpace > belowSpace;

    const availableSpace = Math.max(
      140,
      Math.min(
        320,
        placeAbove ? aboveSpace : belowSpace
      )
    );

    setPosition({
      left: Math.max(
        viewportPadding,
        Math.min(
          rect.left,
          window.innerWidth -
          rect.width -
          viewportPadding
        )
      ),

      top: placeAbove
        ? Math.max(
          viewportPadding,
          rect.top - gap - availableSpace
        )
        : rect.bottom + gap,

      width: Math.min(
        rect.width,
        window.innerWidth -
        viewportPadding * 2
      ),

      maxHeight: availableSpace,
    });
  }, []);

  // ============================================
  // OPEN DROPDOWN
  // ============================================

  useLayoutEffect(() => {
    if (!open) return undefined;

    updatePosition();

    searchRef.current?.focus();

    const handleViewportChange = () =>
      updatePosition();

    window.addEventListener(
      "resize",
      handleViewportChange
    );

    window.addEventListener(
      "scroll",
      handleViewportChange,
      true
    );

    return () => {
      window.removeEventListener(
        "resize",
        handleViewportChange
      );

      window.removeEventListener(
        "scroll",
        handleViewportChange,
        true
      );
    };
  }, [open, updatePosition]);

  // ============================================
  // CLICK OUTSIDE / ESCAPE
  // ============================================

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }

      setOpen(false);
      setQuery("");
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");

        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  // ============================================
  // TOGGLE TAG
  // ============================================

  const handleToggle = (tagId) => {
    onToggle(Number(tagId));

    // Keep dropdown open for multiple selections.
  };

  // ============================================
  // CLEAR ALL
  // ============================================

  const clearAll = () => {
    selectedTags.forEach((tag) => {
      if (selected.includes(Number(tag.id))) {
        onToggle(Number(tag.id));
      }
    });
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <>
      {/* TRIGGER */}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select multiple tags"
        onClick={() => {
          if (disabled) return;

          setOpen((current) => !current);
          setQuery("");
        }}
        className={`${selectClass} flex items-center justify-between gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="min-w-0 flex-1 truncate">
          {selectedTags.length === 0 ? (
            <span className="text-[#8a909b]">
              Select tags...
            </span>
          ) : selectedTags.length === 1 ? (
            <span className="font-semibold text-[#252a32]">
              {selectedTags[0].name}
            </span>
          ) : (
            <span className="font-semibold text-[#252a32]">
              {selectedTags.length} tags selected
            </span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2">
          {selectedTags.length > 0 && (
            <span className="rounded-full bg-[#fff0f2] px-2.5 py-1 text-[11px] font-bold text-[#ce2638]">
              {selectedTags.length}
            </span>
          )}

          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`text-[#8a909b] transition-transform ${open ? "rotate-180" : ""
              }`}
          />
        </span>
      </button>

      {/* SELECTED TAG PREVIEW */}

      {selectedTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {selectedTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex h-8 items-center gap-2 rounded-full bg-[#f1f2f5] px-3 text-[12px] font-bold text-[#343943]"
            >
              {tag.name}

              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove ${tag.name}`}
                  onClick={() =>
                    handleToggle(tag.id)
                  }
                  className="text-[#8a909b] transition-colors hover:text-[#ce2638]"
                >
                  <X size={13} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* DROPDOWN PORTAL */}

      {open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              left: position.left,
              top: position.top,
              width: position.width,
              maxHeight: position.maxHeight,
              zIndex: 1000,
            }}
            className="overflow-hidden rounded-2xl border border-[#e6e8ec] bg-white p-2 shadow-[0_18px_48px_rgba(18,22,31,0.18)]"
          >

            {/* SEARCH */}

            <div className="relative mb-2">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#9aa1ad]"
              />

              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                placeholder="Search tags..."
                aria-label="Search tags"
                className="h-10 w-full rounded-xl border border-[#eceef1] bg-[#f8f9fb] pl-9 pr-3 text-[13px] text-[#252a32] outline-none transition placeholder:text-[#a3a9b4] focus:border-[#ce2638]/50 focus:bg-white focus:ring-2 focus:ring-[#ce2638]/10"
              />
            </div>

            {/* SELECTION HEADER */}

            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#9aa1ad]">
                Available tags
              </span>

              {selectedTags.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-[11px] font-bold text-[#ce2638] hover:underline"
                >
                  Clear selection
                </button>
              )}
            </div>

            {/* TAG OPTIONS */}

            <div
              role="listbox"
              aria-label="Select tags"
              aria-multiselectable="true"
              className="max-h-[min(240px,calc(100vh-180px))] overflow-y-auto"
            >
              {filteredTags.map((tag) => {
                const selectedTag = selected.includes(
                  Number(tag.id)
                );

                return (
                  <button
                    key={tag.id}
                    type="button"
                    role="option"
                    aria-selected={selectedTag}
                    onClick={() =>
                      handleToggle(tag.id)
                    }
                    className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${selectedTag
                      ? "bg-[#fff0f2] font-bold text-[#ce2638]"
                      : "text-[#343943] hover:bg-[#f4f5f7]"
                      }`}
                  >
                    <span className="min-w-0 truncate">
                      {tag.name}
                    </span>

                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${selectedTag
                        ? "border-[#ce2638] bg-[#ce2638] text-white"
                        : "border-[#d9dce2] bg-white text-transparent"
                        }`}
                    >
                      <Check
                        size={13}
                        strokeWidth={3}
                      />
                    </span>
                  </button>
                );
              })}

              {filteredTags.length === 0 && (
                <p className="px-3 py-5 text-center text-[12.5px] text-[#8a909b]">
                  No matching tags found.
                </p>
              )}
            </div>

            {/* FOOTER */}

            <div className="mt-2 flex items-center justify-between border-t border-[#eceef1] px-3 pt-3">
              <span className="text-[11.5px] font-semibold text-[#8a909b]">
                {selectedTags.length} selected
              </span>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                }}
                className="rounded-full bg-[#16181d] px-4 py-2 text-[11.5px] font-bold text-white transition-colors hover:bg-[#343943]"
              >
                Done
              </button>
            </div>

          </div>,
          document.body
        )}
    </>
  );
}

/* ==========================================
   PAGE
========================================== */

export default function ArticleEditor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(id);

  const [form, setForm] = useState(INITIAL_FORM);
  const [blocks, setBlocks] = useState(INITIAL_BLOCKS);

  const [contentMode, setContentMode] = useState("blocks");
  const [legacyContent, setLegacyContent] = useState("");

  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [initialTagIds, setInitialTagIds] = useState([]);

  const [featuredMedia, setFeaturedMedia] = useState(null);

  const [articleId, setArticleId] = useState(id || null);
  const [currentStatus, setCurrentStatus] = useState("draft");

  const [scheduledAt, setScheduledAt] = useState("");
  const [reviewNote, setReviewNote] = useState("");

  const [loading, setLoading] = useState(isEditing);
  const [action, setAction] = useState("");
  const [pageError, setPageError] = useState("");
  const [dialog, setDialog] = useState(null);

  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const isLocked = LOCKED_STATUSES.includes(currentStatus);
  const isBusy = Boolean(action);

  // Submit and schedule are only allowed from these states.
  const canUseWorkflow =
    !articleId ||
    ["draft", "rejected", "archived"].includes(currentStatus);

  /* ==========================================
     LOAD INITIAL DATA
  ========================================== */

  useEffect(() => {
    const controller = new AbortController();

    const loadEditor = async () => {
      try {
        setLoading(true);
        setPageError("");

        const requests = [
          getAdminCategories({ signal: controller.signal }),
          getAdminTags({ signal: controller.signal }),
        ];

        if (isEditing) {
          requests.push(
            getAdminArticleById(id, { signal: controller.signal })
          );
        }

        const results = await Promise.all(requests);

        if (controller.signal.aborted) return;

        setCategories(normalizeRows(results[0], ["categories", "items"]));

        setTags(normalizeRows(results[1], ["tags", "items"]));

        if (isEditing) {
          const article = getArticleFromResponse(results[2]);

          if (!article) {
            throw new Error("Article not found.");
          }

          const content = getContentData(article);

          setArticleId(article.id);
          setCurrentStatus(article.status || "draft");

          setForm({
            title: article.title || "",
            slug: article.slug || "",
            subtitle: article.subtitle || "",
            excerpt: article.excerpt || "",
            category_id: article.category_id
              ? String(article.category_id)
              : "",
            image_caption: article.image_caption || "",
            image_credit: article.image_credit || "",

            is_featured: Boolean(Number(article.is_featured)),
            is_breaking: Boolean(Number(article.is_breaking)),
            is_trending: Boolean(Number(article.is_trending)),

            seo_title: article.seo_title || "",
            meta_description: article.meta_description || "",
            canonical_url: article.canonical_url || "",
          });

          setContentMode(content.mode);
          setBlocks(content.blocks.length ? content.blocks : INITIAL_BLOCKS);
          setLegacyContent(content.legacyContent);

          const currentTagIds = toTagIds(article.tags || []);

          setSelectedTagIds(currentTagIds);
          setInitialTagIds(currentTagIds);

          if (article.featured_image_id) {
            setFeaturedMedia({
              id: article.featured_image_id,
              url:
                article.featured_image_thumb_url ||
                article.featured_image_url ||
                "",
              original_name: `Featured image #${article.featured_image_id}`,
              thumb_url: article.featured_image_thumb_url || "",
            });
          }
        }
      } catch (error) {
        if (isCanceledRequest(error, controller.signal)) {
          return;
        }

        setPageError(getErrorMessage(error));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadEditor();

    return () => controller.abort();
  }, [id, isEditing]);

  /* ==========================================
     FORM UPDATE
  ========================================== */

  const updateField = (field, value) => {
    setForm((current) => {
      const updated = {
        ...current,
        [field]: value,
      };

      // Automatically generate a slug from English headlines.
      // Never overwrite a manually entered slug.
      if (
        field === "title" &&
        !articleId &&
        !slugManuallyEdited
      ) {
        updated.slug = generateEnglishSlug(value);
      }

      return updated;
    });
  };

  const toggleTag = (tagId) => {
    setSelectedTagIds((current) =>
      current.includes(tagId)
        ? current.filter((idValue) => idValue !== tagId)
        : [...current, tagId]
    );
  };

  /* ==========================================
     SAVE ARTICLE
  ========================================== */

  const persistArticle = useCallback(async () => {
    const validationError = validateArticle(
      form,
      blocks,
      contentMode,
      legacyContent
    );

    if (validationError) {
      throw new Error(validationError);
    }

    const payload = buildPayload(
      form,
      blocks,
      contentMode,
      legacyContent,
      featuredMedia
    );

    let response;

    if (articleId) {
      response = await updateAdminArticle(articleId, payload);
    } else {
      response = await createAdminArticle(payload);
    }

    const savedArticle = getArticleFromResponse(response);

    const savedId = savedArticle?.id || articleId;

    if (!savedId) {
      throw new Error("Article saved, but the server did not return its ID.");
    }

    setArticleId(savedId);

    if (savedArticle?.status) {
      setCurrentStatus(savedArticle.status);
    }

    // Save tag associations separately from article content.
    const tagsChanged =
      selectedTagIds.length !== initialTagIds.length ||
      selectedTagIds.some((tagId) => !initialTagIds.includes(tagId));

    if (tagsChanged) {
      try {
        await replaceArticleTags(savedId, selectedTagIds);

        setInitialTagIds([...selectedTagIds]);
      } catch (tagError) {
        toast.error(
          `Article saved, but tags could not be updated: ${getErrorMessage(tagError)}`
        );
      }
    }

    if (!articleId) {
      navigate(`/admin/articles/${savedId}/edit`, {
        replace: true,
      });
    }

    return savedId;
  }, [
    form,
    blocks,
    contentMode,
    legacyContent,
    featuredMedia,
    articleId,
    selectedTagIds,
    initialTagIds,
    navigate,
  ]);

  /* ==========================================
     WORKFLOW ACTIONS
  ========================================== */

  const handleSave = async () => {
    try {
      setAction("save");
      setPageError("");

      await persistArticle();

      toast.success(
        isEditing
          ? "Article changes saved successfully."
          : "Article draft created successfully."
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const handleSubmitReview = async () => {
    if (articleId && !canUseWorkflow) {
      toast.error(
        "Only draft, rejected or archived articles can be submitted for review."
      );
      return;
    }

    try {
      setAction("submit");
      setPageError("");

      const savedId = await persistArticle();

      await submitArticleForReview(savedId);

      setCurrentStatus("in_review");

      toast.success("Article submitted for editorial review.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const runPublish = async () => {
    setDialog(null);

    try {
      setAction("publish");
      setPageError("");

      const savedId = await persistArticle();

      await publishAdminArticle(savedId);

      setCurrentStatus("published");

      toast.success("Article published successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const handlePublish = () => {
    if (currentStatus === "published") {
      toast.error("This article is already published.");
      return;
    }

    setDialog({
      title: "Publish this article now?",
      message:
        "It may become visible on the public website straight away.",
      confirmLabel: "Publish now",
      tone: "brand",
      onConfirm: runPublish,
    });
  };

  const handleSchedule = async () => {
    if (!scheduledAt) {
      toast.error("Choose a publication date and time.");
      return;
    }

    if (!canUseWorkflow) {
      toast.error(
        "Only draft, rejected or archived articles can be scheduled."
      );
      return;
    }

    const date = new Date(scheduledAt);

    if (Number.isNaN(date.getTime()) || date <= new Date()) {
      toast.error("Choose a valid future publication time.");
      return;
    }

    try {
      setAction("schedule");
      setPageError("");

      const savedId = await persistArticle();

      await scheduleAdminArticle(savedId, date.toISOString());

      setCurrentStatus("scheduled");

      toast.success("Article scheduled successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const handleReview = async (decision) => {
    if (currentStatus !== "in_review") {
      toast.error("This article is not awaiting review.");
      return;
    }

    if (decision === "reject" && !reviewNote.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }

    try {
      setAction(decision);

      const savedId = await persistArticle();

      await reviewArticle(savedId, {
        decision,
        review_note: decision === "reject" ? reviewNote.trim() : null,
      });

      setCurrentStatus(decision === "approve" ? "published" : "rejected");

      setReviewNote("");

      toast.success(
        decision === "approve"
          ? "Article approved and published."
          : "Article rejected. The reporter can revise it."
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const runArchive = async () => {
    setDialog(null);

    try {
      setAction("archive");

      await archiveAdminArticle(articleId);

      setCurrentStatus("archived");

      toast.success("Article archived successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAction("");
    }
  };

  const handleArchive = () => {
    if (!articleId) {
      toast.error("Save the article before archiving.");
      return;
    }

    setDialog({
      title: "Archive this article?",
      message:
        "It will be taken off the public site. You can restore it later by editing it.",
      confirmLabel: "Archive article",
      tone: "ink",
      onConfirm: runArchive,
    });
  };

  const pageTitle = useMemo(
    () => (isEditing ? "Edit article" : "Create article"),
    [isEditing]
  );

  const closeDialog = useCallback(() => setDialog(null), []);

  /* ==========================================
     LOADING AND LOAD-ERROR STATES
  ========================================== */

  if (loading) {
    return (
      <div className="grid min-h-[380px] place-items-center">
        <div className="flex flex-col items-center gap-3 text-[#7d8491]">
          <LoaderCircle size={28} className="animate-spin" />
          <span className="text-[14px] font-semibold">
            Loading article editor…
          </span>
        </div>
      </div>
    );
  }

  if (pageError && isEditing && !articleId) {
    return (
      <div className="mx-auto flex min-h-[380px] max-w-md flex-col items-center justify-center gap-3 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
          <AlertCircle size={24} />
        </div>

        <strong
          className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
        >
          Unable to open this article
        </strong>

        <p className="text-[14px] leading-relaxed text-[#7d8491]">
          {pageError}
        </p>

        <Link
          to="/admin/articles"
          className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37]"
        >
          <ArrowLeft size={15} />
          Back to articles
        </Link>
      </div>
    );
  }

  const seoUrl =
    form.canonical_url.trim() ||
    (form.slug
      ? `24journalism.com/${form.slug}`
      : "24journalism.com");
  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <ConfirmDialog dialog={dialog} onCancel={closeDialog} />

      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/admin/articles"
            className="mb-4 inline-flex items-center gap-2 text-[13px] font-bold text-[#7d8491] transition-colors hover:text-[#ce2638]"
          >
            <ArrowLeft size={15} />
            Articles
          </Link>

          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            {pageTitle}
          </h1>

          <p className="mt-3 text-[14px] text-[#7d8491]">
            Write, organise and prepare your story for publication.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StatusPill status={currentStatus} />

          <span className="text-[13px] font-semibold text-[#8a909b]">
            {articleId ? `Article #${articleId}` : "Not saved yet"}
          </span>
        </div>
      </div>

      {pageError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl bg-[#fff4f5] px-5 py-4 text-[13.5px] font-semibold text-[#b42332] ring-1 ring-[#f6d3d8]"
        >
          <AlertCircle size={18} className="shrink-0" />
          <span className="min-w-0 break-words">{pageError}</span>
        </div>
      )}

      {isLocked && (
        <div className="flex items-center gap-3 rounded-2xl bg-[#fff7e9] px-5 py-4 text-[13.5px] font-semibold text-[#9b6b22] ring-1 ring-[#f4e3c4]">
          <AlertCircle size={18} className="shrink-0" />
          <span>
            This article is {getStatusLabel(currentStatus).toLowerCase()}.
            Editing is disabled by the current workflow.
          </span>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* =====================================
            WRITING AREA
        ===================================== */}

        <div className="flex min-w-0 flex-col gap-6">
          {/* STORY */}

          <section className={`${panelClass} sm:p-9`}>
            <label htmlFor="article-title" className={labelClass}>
              Headline <span className="text-[#ce2638]">*</span>
            </label>

            <AutoGrowTextarea
              id="article-title"
              maxLength={300}
              disabled={isLocked}
              value={form.title}
              onChange={(event) => updateField("title", event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              placeholder="Write the headline"
              className={`mt-3 block w-full resize-none overflow-hidden bg-transparent ${headingFont} text-[40px] font-bold leading-[1.05] tracking-[0.2px] text-[#16181d] outline-none placeholder:text-[#d3d7de] disabled:opacity-60 sm:text-[54px]`}
            />

            <div className="mt-3 flex justify-end">
              <span
                className={`rounded-full px-3 py-1 text-[12px] font-semibold ${form.title.length > 270
                  ? "bg-[#fff0f2] text-[#ce2638]"
                  : "bg-[#f4f5f7] text-[#7d8491]"
                  }`}
              >
                {form.title.length}/300
              </span>
            </div>

            <div className="mt-2 border-t border-[#eceef1] pt-6">
              <label htmlFor="article-subtitle" className={labelClass}>
                Subtitle
              </label>

              <AutoGrowTextarea
                id="article-subtitle"
                maxLength={400}
                disabled={isLocked}
                value={form.subtitle}
                onChange={(event) =>
                  updateField("subtitle", event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="Add a supporting headline"
                className="mt-3 block w-full resize-none overflow-hidden bg-transparent text-[20px] font-semibold leading-snug text-[#626a76] outline-none placeholder:font-medium placeholder:text-[#d3d7de] disabled:opacity-60"
              />
            </div>

            <div className="mt-6">
              <Field
                label="Excerpt"
                htmlFor="article-excerpt"
                hint="A short summary shown on listing pages and in shares."
              >
                <textarea
                  id="article-excerpt"
                  rows={3}
                  maxLength={10000}
                  disabled={isLocked}
                  value={form.excerpt}
                  onChange={(event) =>
                    updateField("excerpt", event.target.value)
                  }
                  placeholder="Summarise the story in a couple of sentences"
                  className={textareaClass}
                />
              </Field>
            </div>
            <div className="mt-6">
              <Field
                label="URL Slug"
                htmlFor="article-slug"
                hint="Use English or Manglish. Example: malappuram-rain-alert"
              >
                <input
                  id="article-slug"
                  type="text"
                  maxLength={180}
                  disabled={isLocked}
                  value={form.slug}
                  onChange={(event) => {
                    setSlugManuallyEdited(true);

                    const value = event.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]+/g, "-")
                      .replace(/-{2,}/g, "-")
                      .replace(/^-+/g, "");

                    updateField("slug", value);
                  }}
                  onBlur={() => {
                    updateField(
                      "slug",
                      form.slug.replace(/-+$/g, "")
                    );
                  }}
                  placeholder="malappuram-rain-alert"
                  className={inputClass}
                />
              </Field>

              <p className="mt-2 break-all text-[12px] text-[#8a909b]">
                Preview: 24journalism.com/{form.slug || "your-news-slug"}
              </p>
            </div>
          </section>

          {/* LEAD IMAGE */}

          <Panel
            title="Lead image"
            description="The main picture shown with your article."
            icon={ImageIcon}
          >
            <fieldset disabled={isLocked} className="m-0 min-w-0 border-0 p-0">
              <ArticleMediaPicker
                type="image"
                value={featuredMedia}
                buttonLabel="Choose lead image"
                onSelect={setFeaturedMedia}
              />

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Caption" htmlFor="article-image-caption">
                  <input
                    id="article-image-caption"
                    type="text"
                    maxLength={300}
                    value={form.image_caption}
                    onChange={(event) =>
                      updateField("image_caption", event.target.value)
                    }
                    placeholder="Shown below the image"
                    className={inputClass}
                  />
                </Field>

                <Field label="Credit" htmlFor="article-image-credit">
                  <input
                    id="article-image-credit"
                    type="text"
                    maxLength={200}
                    value={form.image_credit}
                    onChange={(event) =>
                      updateField("image_credit", event.target.value)
                    }
                    placeholder="Photographer or agency"
                    className={inputClass}
                  />
                </Field>
              </div>
            </fieldset>
          </Panel>

          {/* BODY */}

          <Panel
            title="Story body"
            description="Compose your report with structured content blocks."
            icon={FileText}
          >
            {contentMode === "legacy" ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3 rounded-2xl bg-[#fff7e9] px-4 py-3.5 text-[13px] leading-relaxed text-[#98702f] ring-1 ring-[#f2e4ca]">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />

                  <span>
                    This article uses legacy HTML or text content. It is kept
                    in its original format.
                  </span>
                </div>

                <textarea
                  rows={16}
                  disabled={isLocked}
                  value={legacyContent}
                  onChange={(event) => setLegacyContent(event.target.value)}
                  placeholder="Legacy article content"
                  spellCheck
                  className={`${textareaClass} font-mono text-[13px]`}
                />

                <span className={hintClass}>
                  Saved as legacy content. It is not converted to blocks
                  automatically.
                </span>
              </div>
            ) : (
              <fieldset
                disabled={isLocked}
                className="m-0 min-w-0 border-0 p-0"
              >
                <ArticleBlockEditor blocks={blocks} onChange={setBlocks} />
              </fieldset>
            )}
          </Panel>
        </div>

        {/* =====================================
            SIDEBAR
        ===================================== */}

        <aside className="grid min-w-0 gap-6 md:grid-cols-2 xl:sticky xl:top-[100px] xl:max-h-[calc(100vh-190px)] xl:grid-cols-1 xl:overflow-y-auto xl:pr-1 xl:[scrollbar-width:thin]">
          {/* SCHEDULE */}

          <Panel
            title="Schedule"
            description="Publish automatically at a future time."
            icon={CalendarClock}
          >
            <Field
              label="Publish date and time"
              htmlFor="article-scheduled-at"
              hint="Choose a future date and local publication time."
            >
              <DateTimePicker
                value={scheduledAt}
                onChange={setScheduledAt}
                disabled={isLocked || !canUseWorkflow}
              />
            </Field>

            <button
              type="button"
              onClick={handleSchedule}
              disabled={isBusy || isLocked || !canUseWorkflow}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#f1f2f5] text-[13px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {action === "schedule" ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <CalendarClock size={15} />
              )}
              Schedule publication
            </button>
          </Panel>

          {/* ORGANISATION */}

          <Panel
            title="Organisation"
            description="Category and topics for this story."
            icon={Tags}
          >
            <Field label="Category" htmlFor="article-category">
              <CategorySelect
                categories={categories}
                value={form.category_id}
                onChange={(value) => updateField("category_id", value)}
                disabled={isLocked}
              />
            </Field>

            <fieldset
              disabled={isLocked}
              className="m-0 mt-6 min-w-0 border-0 p-0"
            >
              <legend className={`${labelClass} mb-3`}>
                Tags
              </legend>

              <TagMultiSelect
                tags={tags}
                selectedIds={selectedTagIds}
                onToggle={toggleTag}
                disabled={isLocked}
              />
            </fieldset>
          </Panel>

          {/* DISPLAY FEATURES */}

          <Panel
            title="Display"
            description="Highlight this story on the website."
            icon={Settings2}
          >
            <fieldset
              disabled={isLocked}
              className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0"
            >
              {FEATURE_OPTIONS.map((item) => (
                <SwitchRow
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  checked={form[item.key]}
                  onChange={(event) =>
                    updateField(item.key, event.target.checked)
                  }
                />
              ))}
            </fieldset>
          </Panel>

          {/* SEO */}

          <Panel
            title="Search"
            description="How this story appears in search results."
            icon={Search}
          >
            <div className="flex flex-col gap-5">
              <SeoPreview
                title={form.seo_title || form.title}
                url={seoUrl}
                description={form.meta_description || form.excerpt}
              />

              <Field label="SEO title" htmlFor="article-seo-title">
                <input
                  id="article-seo-title"
                  type="text"
                  maxLength={200}
                  disabled={isLocked}
                  value={form.seo_title}
                  onChange={(event) =>
                    updateField("seo_title", event.target.value)
                  }
                  placeholder="Search result headline"
                  className={inputClass}
                />
              </Field>

              <Field
                label="Meta description"
                htmlFor="article-meta-description"
                hint={`${form.meta_description.length}/320 characters`}
              >
                <textarea
                  id="article-meta-description"
                  rows={4}
                  maxLength={320}
                  disabled={isLocked}
                  value={form.meta_description}
                  onChange={(event) =>
                    updateField("meta_description", event.target.value)
                  }
                  placeholder="Write a description for search engines"
                  className={textareaClass}
                />
              </Field>

              <Field label="Canonical URL" htmlFor="article-canonical-url">
                <input
                  id="article-canonical-url"
                  type="url"
                  maxLength={400}
                  disabled={isLocked}
                  value={form.canonical_url}
                  onChange={(event) =>
                    updateField("canonical_url", event.target.value)
                  }
                  placeholder="https://example.com/article"
                  className={inputClass}
                />
              </Field>
            </div>
          </Panel>
        </aside>
      </div>

      {/* =====================================
          ACTION BAR
      ===================================== */}

      <section
        aria-label="Article actions"
        className="sticky bottom-4 z-20 rounded-[28px] bg-[#14161b] p-4 text-white shadow-[0_18px_48px_rgba(18,22,31,0.3)] sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-bold ${statusStyles[normalizeStatus(currentStatus)].pill
                }`}
            >
              <i
                className={`h-1.5 w-1.5 rounded-full ${statusStyles[normalizeStatus(currentStatus)].dot
                  }`}
              />
              {getStatusLabel(currentStatus)}
            </span>

            <span className="text-[13px] font-semibold text-[#a5acb8]">
              {articleId ? `Article #${articleId}` : "Unsaved article"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={isBusy || isLocked}
              className={`${barButton} bg-white/10 text-white hover:bg-white/20`}
            >
              {action === "save" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save {isEditing ? "changes" : "draft"}
            </button>

            <button
              type="button"
              onClick={handleSubmitReview}
              disabled={isBusy || isLocked || !canUseWorkflow}
              className={`${barButton} bg-[#fff5e7] text-[#9a6210] hover:bg-[#ffe9c8]`}
            >
              {action === "submit" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              Submit for review
            </button>

            {currentStatus === "in_review" && (
              <>
                <button
                  type="button"
                  onClick={() => handleReview("approve")}
                  disabled={isBusy}
                  className={`${barButton} bg-[#1f9d63] text-white hover:bg-[#1a8754]`}
                >
                  {action === "approve" ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  Approve and publish
                </button>

                <button
                  type="button"
                  onClick={() => handleReview("reject")}
                  disabled={isBusy}
                  className={`${barButton} bg-white/10 text-[#ff8a96] hover:bg-white/20`}
                >
                  {action === "reject" ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <XCircle size={16} />
                  )}
                  Reject
                </button>
              </>
            )}

            {isEditing && currentStatus !== "archived" && (
              <button
                type="button"
                onClick={handleArchive}
                disabled={isBusy}
                className={`${barButton} bg-white/10 text-white hover:bg-white/20`}
              >
                {action === "archive" ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Archive size={16} />
                )}
                Archive
              </button>
            )}

            <button
              type="button"
              onClick={handlePublish}
              disabled={isBusy || currentStatus === "published"}
              className={`${barButton} bg-[#ce2638] text-white shadow-[0_10px_24px_rgba(206,38,56,0.35)] hover:bg-[#b51f30]`}
            >
              {action === "publish" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Eye size={16} />
              )}
              Publish now
            </button>
          </div>
        </div>

        {currentStatus === "in_review" && (
          <div className="mt-4 border-t border-white/10 pt-4">
            <label
              htmlFor="article-review-note"
              className="text-[12.5px] font-semibold text-[#a5acb8]"
            >
              Rejection note (needed only when rejecting)
            </label>

            <textarea
              id="article-review-note"
              rows={2}
              maxLength={500}
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder="Explain what needs to change in this article"
              className="mt-2 w-full resize-y rounded-2xl bg-white/10 px-4 py-3 text-[13.5px] text-white outline-none transition placeholder:text-white/40 focus:bg-white/15 focus:shadow-[0_0_0_3px_rgba(255,255,255,0.14)]"
            />
          </div>
        )}
      </section>
    </div>
  );
}