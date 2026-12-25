import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import {
  X,
  LoaderCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock3,
  Check,
} from "lucide-react";

import MediaChoice from "../shared/MediaChoice";
import SwitchRow from "../shared/SwitchRow";

import {
  headingFont,
  labelClass,
  hintClass,
  inputClass,
  textareaClass,
} from "../articles/articleEditorStyles";

import {
  getAdvertisement,
  createAdvertisement,
  updateAdvertisement,
} from "../../../services/admin/advertisementService";

const EMPTY_FORM = {
  title: "",
  advertiser: "",
  description: "",
  placement: "home_top",
  target_url: "",
  alt_text: "",
  show_desktop: true,
  show_mobile: true,
  starts_at: "",
  ends_at: "",
  is_active: true,
  priority: 0,
  display_seconds: 10,
  frequency_hours: 12,
  image_media_id: "",
  mobile_image_media_id: "",
};

const DEFAULT_PLACEMENTS = [
  "opening", "homepage_banner", "sidebar_rectangle", "article_inline",
  "search_banner", "analytics_banner", "home_top", "home_sidebar",
  "home_infeed", "article_sidebar", "article_content", "footer", "mobile",
];

const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.response?.data?.error ||
  error?.message || "Something went wrong. Please try again.";

const extractAdvertisement = (response) =>
  response?.advertisement || response?.data?.advertisement || response?.data || response;

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
};

const toIsoDateTime = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const toBoolean = (value) =>
  value === true || value === 1 || value === "1" || value === "true";

const normalizeForm = (ad) => ({
  ...EMPTY_FORM,
  title: ad?.title || "",
  advertiser: ad?.advertiser || "",
  description: ad?.description || "",
  placement: ad?.placement || "home_top",
  target_url: ad?.target_url || "",
  alt_text: ad?.alt_text || "",
  show_desktop: toBoolean(ad?.show_desktop ?? true),
  show_mobile: toBoolean(ad?.show_mobile ?? true),
  starts_at: toDateTimeLocal(ad?.starts_at),
  ends_at: toDateTimeLocal(ad?.ends_at),
  is_active: toBoolean(ad?.is_active ?? true),
  priority: ad?.priority ?? 0,
  display_seconds: ad?.display_seconds ?? 10,
  frequency_hours: ad?.frequency_hours ?? 12,
  image_media_id: ad?.image_media_id ? String(ad.image_media_id) : "",
  mobile_image_media_id: ad?.mobile_image_media_id ? String(ad.mobile_image_media_id) : "",
});

const labelFromKey = (value) => String(value || "").split("_")
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

function SectionHeading({ title, description }) {
  return (
    <div>
      <h3
        className={`${headingFont} text-[24px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
      >
        {title}
      </h3>

      <p className="mt-2 text-[13px] text-[#7d8491]">{description}</p>
    </div>
  );
}

function Field({ label, htmlFor, required, hint, className = "", children }) {
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
        {required && <span className="ml-1 text-[#ce2638]">*</span>}
      </label>

      {children}

      {hint && <span className={hintClass}>{hint}</span>}
    </div>
  );
}

function SelectedNote({ item, prefix }) {
  if (!item) return null;

  return (
    <span className="truncate text-[12.5px] font-semibold text-[#626a76]">
      {prefix}: {item.original_name || item.filename || `Media #${item.id}`}
    </span>
  );
}


// ============================================
// CUSTOM PORTAL POSITIONING
// ============================================

function getFloatingPosition(element, preferredWidth, preferredHeight = 300) {
  if (!element) return null;

  const rect = element.getBoundingClientRect();
  const margin = 12;
  const width = Math.min(preferredWidth, window.innerWidth - margin * 2);
  const left = Math.max(
    margin,
    Math.min(rect.left, window.innerWidth - width - margin)
  );

  const spaceBelow = window.innerHeight - rect.bottom - margin;
  const spaceAbove = rect.top - margin;
  const openAbove = spaceBelow < preferredHeight && spaceAbove > spaceBelow;
  const available = Math.max(160, Math.min(380, (openAbove ? spaceAbove : spaceBelow) - 8));

  return {
    left,
    width,
    maxHeight: available,
    top: openAbove ? undefined : rect.bottom + 8,
    bottom: openAbove ? window.innerHeight - rect.top + 8 : undefined,
  };
}

// ============================================
// CUSTOM PLACEMENT SELECT
// ============================================

function PlacementSelect({ id, value, options, onChange, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const selected = options.find((option) => option === value);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setPosition(getFloatingPosition(triggerRef.current, 340, 360));
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const frame = requestAnimationFrame(updatePosition);
    const handleOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) return;
      setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  const choose = (option) => {
    onChange(option);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-required="true"
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-11 w-full min-w-0 items-center justify-between gap-3 rounded-xl border border-[#e6e8ec] bg-white px-4 text-left text-[13px] font-semibold text-[#252a32] outline-none transition focus:border-[#ce2638] focus:shadow-[0_0_0_3px_rgba(206,38,56,0.10)] disabled:cursor-not-allowed disabled:opacity-60 ${isOpen ? "border-[#ce2638]" : ""}`}
      >
        <span className="min-w-0 truncate">
          {selected ? labelFromKey(selected) : "Select placement"}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && position && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          aria-label="Advertisement placement options"
          className="fixed z-[9999] overflow-y-auto rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_18px_50px_rgba(20,25,35,0.16)]"
          style={{
            left: position.left,
            width: position.width,
            top: position.top,
            bottom: position.bottom,
            maxHeight: position.maxHeight,
          }}
        >
          <div className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
            Choose placement
          </div>
          <div className="space-y-1">
            {options.map((option) => {
              const active = option === value;
              return (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => choose(option)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${
                    active
                      ? "bg-[#fff0f2] text-[#ce2638]"
                      : "text-[#424955] hover:bg-[#f5f6f8]"
                  }`}
                >
                  <span className={`text-[13px] ${active ? "font-bold" : "font-semibold"}`}>
                    {labelFromKey(option)}
                  </span>
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${active ? "bg-[#ce2638] text-white" : "text-transparent group-hover:bg-[#eceef1]"}`}>
                    <Check size={12} strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

// ============================================
// CUSTOM DATE + TIME PICKER
// ============================================

const localDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseLocalDateKey = (value) => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const formatLocalDate = (value) => {
  const date = parseLocalDateKey(value);
  if (!date || Number.isNaN(date.getTime())) return "Choose date";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

function CampaignDateTimePicker({ id, value, onChange, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [timeDraft, setTimeDraft] = useState(value?.split("T")[1] || "00:00");
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = parseLocalDateKey(value?.split("T")[0]) || new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const dateValue = value?.split("T")[0] || "";
  const timeValue = value?.split("T")[1] || timeDraft || "00:00";
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = localDateKey(new Date());
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(visibleMonth);
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const days = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  useEffect(() => {
    setTimeDraft(value?.split("T")[1] || "00:00");
  }, [value]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setPosition(getFloatingPosition(triggerRef.current, 340, 390));
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const frame = requestAnimationFrame(updatePosition);
    const handleOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) return;
      setIsOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  const openCalendar = () => {
    const selectedDate = parseLocalDateKey(dateValue) || new Date();
    setVisibleMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    setIsOpen((current) => !current);
  };

  const selectDate = (day) => {
    const nextDate = localDateKey(new Date(year, month, day));
    onChange(`${nextDate}T${timeValue || "00:00"}`);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const changeTime = (nextTime) => {
    setTimeDraft(nextTime);
    if (dateValue) onChange(`${dateValue}T${nextTime}`);
  };

  const clearDate = () => {
    onChange("");
    setIsOpen(false);
  };

  const selectToday = () => {
    onChange(`${today}T${timeValue || "00:00"}`);
    setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_116px] gap-2">
      {/* DATE FIELD */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={openCalendar}
        className={`flex h-11 min-w-0 items-center justify-between gap-2 rounded-xl border border-[#e6e8ec] bg-white px-3 text-left text-[12.5px] font-semibold text-[#252a32] outline-none transition hover:border-[#cfd3da] focus:border-[#ce2638] focus:shadow-[0_0_0_3px_rgba(206,38,56,0.10)] disabled:cursor-not-allowed disabled:opacity-60 ${isOpen ? "border-[#ce2638]" : ""}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarDays size={16} className="shrink-0 text-[#8a909b]" />
          <span className="truncate">{formatLocalDate(dateValue)}</span>
        </span>
        <ChevronDown size={14} className={`shrink-0 text-[#8a909b] transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* TIME FIELD */}
      <label className="relative flex h-11 min-w-0 items-center gap-2 rounded-xl border border-[#e6e8ec] bg-white px-3 transition focus-within:border-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.10)]">
        <Clock3 size={15} className="shrink-0 text-[#8a909b]" />
        <input
          type="time"
          aria-label={`${id === "ad-starts-at" ? "Start" : "End"} time`}
          value={timeValue}
          disabled={disabled}
          onChange={(event) => changeTime(event.target.value)}
          className="h-full w-full min-w-0 bg-transparent text-[12.5px] font-semibold text-[#252a32] outline-none disabled:cursor-not-allowed disabled:opacity-60"
        />
      </label>

      {/* CALENDAR PANEL */}
      {isOpen && position && createPortal(
        <div
          ref={menuRef}
          role="dialog"
          aria-label="Choose campaign date"
          className="fixed z-[9999] overflow-y-auto rounded-2xl border border-[#eceef1] bg-white p-4 shadow-[0_18px_50px_rgba(20,25,35,0.16)]"
          style={{
            left: position.left,
            width: position.width,
            top: position.top,
            bottom: position.bottom,
            maxHeight: position.maxHeight,
          }}
        >
          {/* MONTH HEADER */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
                Choose date
              </span>
              <h4 className="mt-1 text-[17px] font-extrabold text-[#16181d]">
                {monthLabel}
              </h4>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}
                aria-label="Previous month"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition hover:bg-[#e7e9ed]"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}
                aria-label="Next month"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition hover:bg-[#e7e9ed]"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>

          {/* WEEKDAYS */}
          <div className="mt-5 grid grid-cols-7 gap-1">
            {weekdays.map((day) => (
              <span key={day} className="grid h-8 place-items-center text-[10.5px] font-bold text-[#a0a6b0]">
                {day}
              </span>
            ))}
          </div>

          {/* DAYS */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} className="h-9" />;

              const date = localDateKey(new Date(year, month, day));
              const active = date === dateValue;
              const isToday = date === today;

              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectDate(day)}
                  className={`relative grid h-9 place-items-center rounded-xl text-[12px] font-semibold transition-all duration-150 ${
                    active
                      ? "bg-[#ce2638] text-white shadow-[0_3px_10px_rgba(206,38,56,0.22)]"
                      : isToday
                        ? "bg-[#fff0f2] font-extrabold text-[#ce2638]"
                        : "text-[#343943] hover:bg-[#f1f2f5]"
                  }`}
                >
                  {day}
                  {isToday && !active && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[#ce2638]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* CALENDAR FOOTER */}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#eceef1] pt-3">
            <button
              type="button"
              onClick={clearDate}
              className="rounded-full px-3 py-2 text-[11.5px] font-bold text-[#7d8491] transition hover:bg-[#f1f2f5] hover:text-[#343943]"
            >
              Clear date
            </button>
            <button
              type="button"
              onClick={selectToday}
              className="rounded-full bg-[#f1f2f5] px-4 py-2 text-[11.5px] font-bold text-[#343943] transition hover:bg-[#e7e9ed]"
            >
              Today
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default function AdvertisementEditorModal({
  advertisement,
  media = [],
  mediaLoading = false,
  placements = DEFAULT_PLACEMENTS,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(advertisement?.id);
  const isSample = Boolean(advertisement?.is_sample);

  const [form, setForm] = useState(() => normalizeForm(advertisement));
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      if (!advertisement?.id) {
        setForm(normalizeForm(null));
        setLoading(false);
        setLoadError("");
        return;
      }

      setLoading(true);
      setLoadError("");

      try {
        const response = await getAdvertisement(advertisement.id);

        if (active) setForm(normalizeForm(extractAdvertisement(response)));
      } catch (error) {
        if (active) {
          setLoadError(getErrorMessage(error));
          toast.error(getErrorMessage(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => { active = false; };
  }, [advertisement?.id]);

  // Esc closes the editor, unless it is saving
  const closeRef = useRef(null);
  closeRef.current = () => {
    if (!saving) onClose?.();
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const updateField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const desktopMedia = media.find((item) => String(item.id) === String(form.image_media_id));
  const mobileMedia = media.find((item) => String(item.id) === String(form.mobile_image_media_id));

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSample) return toast.error("Sample advertisements cannot be modified.");

    const title = form.title.trim();

    if (!title) return toast.error("Advertisement title is required.");
    if (!form.placement) return toast.error("Please select an advertisement placement.");
    if (!form.image_media_id) return toast.error("Please select a desktop advertisement image.");
    if (!form.show_desktop && !form.show_mobile) return toast.error("Enable at least one device type.");

    const startsAt = toIsoDateTime(form.starts_at);
    const endsAt = toIsoDateTime(form.ends_at);

    if (form.starts_at && !startsAt) return toast.error("Please enter a valid campaign start date.");
    if (form.ends_at && !endsAt) return toast.error("Please enter a valid campaign end date.");

    if (startsAt && endsAt && new Date(startsAt) > new Date(endsAt)) {
      return toast.error("Campaign end date must be after its start date.");
    }

    const targetUrl = form.target_url.trim();

    if (targetUrl) {
      try {
        const parsed = new URL(targetUrl);

        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
      } catch {
        return toast.error("Enter a valid HTTP or HTTPS target URL.");
      }
    }

    const payload = {
      title,
      advertiser: form.advertiser.trim() || null,
      description: form.description.trim() || null,
      placement: form.placement,
      target_url: targetUrl || null,
      alt_text: form.alt_text.trim() || null,
      show_desktop: Boolean(form.show_desktop),
      show_mobile: Boolean(form.show_mobile),
      starts_at: startsAt,
      ends_at: endsAt,
      is_active: Boolean(form.is_active),
      priority: Number(form.priority) || 0,
      display_seconds: Number(form.display_seconds) || 10,
      frequency_hours: Number(form.frequency_hours) || 0,
      image_media_id: Number(form.image_media_id),
      mobile_image_media_id: form.mobile_image_media_id ? Number(form.mobile_image_media_id) : null,
    };

    setSaving(true);

    try {
      if (isEditing) {
        await updateAdvertisement(advertisement.id, payload);
        toast.success("Advertisement updated successfully.");
      } else {
        await createAdvertisement(payload);
        toast.success("Advertisement created successfully.");
      }

      onSaved?.();
      onClose?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose?.();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ads-editor-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="ads-editor-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              {isEditing ? "Edit advertisement" : "Create advertisement"}
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              {isEditing
                ? `Advertisement #${advertisement.id}`
                : "Add a creative and choose where it appears."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        {loading ? (
          <div className="space-y-4 px-6 py-6 sm:px-7" aria-busy="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-2xl bg-[#f1f2f5]" />
            ))}
          </div>
        ) : loadError ? (
          <div className="px-6 py-10 text-center text-[14px] font-semibold text-[#b42332] sm:px-7">
            {loadError}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
              {isSample && (
                <div className="mb-6 rounded-2xl bg-[#f7f8fa] px-5 py-4 text-[13px] leading-relaxed text-[#626a76]">
                  This is a sample advertisement. It is read-only and cannot be modified.
                </div>
              )}

              <fieldset disabled={isSample} className="m-0 flex min-w-0 flex-col gap-9 border-0 p-0">
                {/* CAMPAIGN DETAILS */}
                <div className="flex flex-col gap-5">
                  <SectionHeading
                    title="Campaign details"
                    description="Identify the advertiser and where the campaign goes."
                  />

                  <Field label="Advertisement title" htmlFor="ad-title" required>
                    <input
                      id="ad-title"
                      type="text"
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      maxLength={200}
                      placeholder="Enter campaign title"
                      required
                      className={inputClass}
                    />
                  </Field>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Advertiser" htmlFor="ad-advertiser">
                      <input
                        id="ad-advertiser"
                        type="text"
                        value={form.advertiser}
                        onChange={(e) => updateField("advertiser", e.target.value)}
                        maxLength={160}
                        placeholder="Company or brand name"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Placement" htmlFor="ad-placement" required>
                      <PlacementSelect
                        id="ad-placement"
                        value={form.placement}
                        options={placements}
                        onChange={(value) => updateField("placement", value)}
                        disabled={isSample}
                      />
                    </Field>
                  </div>

                  <Field label="Description" htmlFor="ad-description">
                    <textarea
                      id="ad-description"
                      rows={3}
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Optional campaign description"
                      className={textareaClass}
                    />
                  </Field>

                  <Field
                    label="Target URL"
                    htmlFor="ad-target-url"
                    hint="Visitors are redirected here when they click the advertisement."
                  >
                    <input
                      id="ad-target-url"
                      type="url"
                      value={form.target_url}
                      onChange={(e) => updateField("target_url", e.target.value)}
                      maxLength={500}
                      placeholder="https://advertiser.com/landing-page"
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Image alt text" htmlFor="ad-alt-text">
                    <input
                      id="ad-alt-text"
                      type="text"
                      value={form.alt_text}
                      onChange={(e) => updateField("alt_text", e.target.value)}
                      maxLength={255}
                      placeholder="Describe the advertisement image"
                      className={inputClass}
                    />
                  </Field>
                </div>

                {/* IMAGES */}
                <div className="flex flex-col gap-5">
                  <SectionHeading
                    title="Images"
                    description="Choose creatives from your Media Library."
                  />

                  <div className="flex flex-col gap-3">
                    <span className={labelClass}>
                      Desktop image <span className="text-[#ce2638]">*</span>
                    </span>

                    <MediaChoice
                      items={media}
                      loading={mediaLoading}
                      value={form.image_media_id}
                      onChange={(id) => updateField("image_media_id", id)}
                    />

                    <SelectedNote item={desktopMedia} prefix="Desktop creative" />
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className={labelClass}>Mobile image</span>

                      {form.mobile_image_media_id && !isSample && (
                        <button
                          type="button"
                          onClick={() => updateField("mobile_image_media_id", "")}
                          className="text-[12.5px] font-bold text-[#ce2638] hover:underline"
                        >
                          Use desktop image
                        </button>
                      )}
                    </div>

                    <MediaChoice
                      items={media}
                      loading={mediaLoading}
                      value={form.mobile_image_media_id}
                      onChange={(id) => updateField("mobile_image_media_id", id)}
                    />

                    {mobileMedia ? (
                      <SelectedNote item={mobileMedia} prefix="Mobile creative" />
                    ) : (
                      <span className={hintClass}>
                        No mobile image selected. The desktop image is used on mobile.
                      </span>
                    )}
                  </div>
                </div>

                {/* SCHEDULE AND VISIBILITY */}
                <div className="flex flex-col gap-5">
                  <SectionHeading
                    title="Schedule and visibility"
                    description="Control when and on which devices the advertisement appears."
                  />

                  <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                    <Field label="Start date and time" htmlFor="ad-starts-at" hint="Leave blank to start immediately.">
                      <CampaignDateTimePicker
                        id="ad-starts-at"
                        value={form.starts_at}
                        onChange={(value) => updateField("starts_at", value)}
                        disabled={isSample}
                      />
                    </Field>

                    <Field label="End date and time" htmlFor="ad-ends-at" hint="Leave blank for no end date.">
                      <CampaignDateTimePicker
                        id="ad-ends-at"
                        value={form.ends_at}
                        onChange={(value) => updateField("ends_at", value)}
                        disabled={isSample}
                      />
                    </Field>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-3">
                    <Field label="Priority" htmlFor="ad-priority" hint="Higher priority appears first.">
                      <input
                        id="ad-priority"
                        type="number"
                        min="0"
                        max="100000"
                        value={form.priority}
                        onChange={(e) => updateField("priority", e.target.value)}
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Display time (seconds)" htmlFor="ad-display-seconds">
                      <input
                        id="ad-display-seconds"
                        type="number"
                        min="1"
                        max="300"
                        value={form.display_seconds}
                        onChange={(e) => updateField("display_seconds", e.target.value)}
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Frequency (hours)" htmlFor="ad-frequency-hours" hint="Use 0 for no frequency limit.">
                      <input
                        id="ad-frequency-hours"
                        type="number"
                        min="0"
                        max="720"
                        value={form.frequency_hours}
                        onChange={(e) => updateField("frequency_hours", e.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <div className="flex flex-col gap-5 rounded-2xl bg-[#f7f8fa] p-5">
                    <SwitchRow
                      label="Show on desktop"
                      description="Display this creative on desktop devices."
                      checked={form.show_desktop}
                      onChange={(e) => updateField("show_desktop", e.target.checked)}
                    />

                    <SwitchRow
                      label="Show on mobile"
                      description="Display this creative on mobile and tablets."
                      checked={form.show_mobile}
                      onChange={(e) => updateField("show_mobile", e.target.checked)}
                    />

                    <SwitchRow
                      label="Campaign active"
                      description="Active campaigns can display within their date window."
                      checked={form.is_active}
                      onChange={(e) => updateField("is_active", e.target.checked)}
                    />
                  </div>
                </div>
              </fieldset>
            </div>

            <footer className="flex justify-end gap-3 border-t border-[#eceef1] px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || isSample}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <LoaderCircle size={16} className="animate-spin" />}
                {saving
                  ? "Saving…"
                  : isEditing
                    ? "Save advertisement"
                    : "Create advertisement"}
              </button>
            </footer>
          </form>
        )}
      </section>
    </div>
  );
}