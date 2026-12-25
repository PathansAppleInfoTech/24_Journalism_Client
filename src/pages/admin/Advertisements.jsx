import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import toast from "react-hot-toast";

import {
    CalendarDays,
    BarChart3,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Check,
    LayoutGrid,
    ExternalLink,
    Eye,
    LoaderCircle,
    Megaphone,
    Monitor,
    MousePointerClick,
    Pencil,
    Plus,
    Power,
    RefreshCw,
    RotateCcw,
    Search,
    Smartphone,
    Tablet,
    Trash2,
    X,
} from "lucide-react";

import AdvertisementEditorModal from "../../components/admin/advertisements/AdvertisementEditorModal";
import AdvertisementAnalyticsModal from "../../components/admin/advertisements/AdvertisementAnalyticsModal";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
    headingFont,
    panelClass,
} from "../../components/admin/articles/articleEditorStyles";

import {
    getAdvertisements,
    getAdvertisementAnalytics,
    getAdvertisementMedia,
    updateAdvertisementStatus,
    deleteAdvertisement,
} from "../../services/admin/advertisementService";


const DEFAULT_PLACEMENTS = [
    "opening", "homepage_banner", "sidebar_rectangle", "article_inline",
    "search_banner", "analytics_banner", "home_top", "home_sidebar",
    "home_infeed", "article_sidebar", "article_content", "footer", "mobile",
];

const PLACEMENT_LABELS = {
    opening: "Opening",
    homepage_banner: "Homepage Banner",
    sidebar_rectangle: "Sidebar Rectangle",
    article_inline: "Article Inline",
    search_banner: "Search Banner",
    analytics_banner: "Analytics Banner",
    home_top: "Home Top",
    home_sidebar: "Home Sidebar",
    home_infeed: "Home In-feed",
    article_sidebar: "Article Sidebar",
    article_content: "Article Content",
    footer: "Footer",
    mobile: "Mobile",
};

const STATUS_FILTERS = [
    { value: "all", label: "All" },
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "scheduled", label: "Scheduled" },
    { value: "expired", label: "Expired" },
];

const STATUS_STYLES = {
    active: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
    inactive: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
    scheduled: { pill: "bg-[#edf3ff] text-[#3562b0]", dot: "bg-[#2f6fe4]" },
    expired: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
};

const softFocus =
    "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

const pillDateInput =
    "h-11 rounded-full bg-[#f1f2f5] px-4 text-[13px] font-semibold text-[#16181d] outline-none transition focus:bg-white focus:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

/* ==========================================
   HELPERS (unchanged logic)
========================================== */

const isCanceled = (error) =>
    error?.code === "ERR_CANCELED" || error?.name === "CanceledError" || error?.name === "AbortError";

const getErrorMessage = (error) =>
    error?.response?.data?.message || error?.response?.data?.error || error?.message || "Something went wrong. Please try again.";

const extractMedia = (response) => {
    const candidates = [response?.media, response?.data?.media, response?.items, response?.data?.items,
    Array.isArray(response?.data) ? response.data : null, Array.isArray(response) ? response : null];
    return candidates.find(Array.isArray) || [];
};

const formatNumber = (value) => new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const formatDate = (value) => {
    if (!value) return "No date set";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(date);
};

const localDateValue = (date) => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const getInitialDateRange = () => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 29);
    return { from: localDateValue(from), to: localDateValue(to) };
};

const resolveMediaUrl = (value) => {
    if (!value) return "";
    const url = String(value).trim();
    if (/^(https?:)?\/\//i.test(url) || /^(data:|blob:)/i.test(url)) return url;
    const base = String(import.meta.env.VITE_API || import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
    const path = url.startsWith("/") ? url : `/${url}`;
    return base ? `${base}${path}` : path;
};

const getStatus = (ad) => {
    if (ad?.display_status) return {
        label: ad.display_status.charAt(0).toUpperCase() + ad.display_status.slice(1),
        className: ad.display_status,
    };
    if (!ad?.is_active) return { label: "Inactive", className: "inactive" };
    const now = Date.now();
    const starts = ad?.starts_at ? new Date(ad.starts_at).getTime() : null;
    const ends = ad?.ends_at ? new Date(ad.ends_at).getTime() : null;
    if (starts && starts > now) return { label: "Scheduled", className: "scheduled" };
    if (ends && ends < now) return { label: "Expired", className: "expired" };
    return { label: "Active", className: "active" };
};

const getCtr = (impressions, clicks) => {
    const total = Number(impressions) || 0;

    return total ? ((Number(clicks) || 0) / total) * 100 : 0;
};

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

const rowButton =
    "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40";

const headingCell =
    "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const bodyCell =
    "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

function PanelTitle({ title, description }) {
    return (
        <div>
            <h3
                className={`${headingFont} text-[24px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
            >
                {title}
            </h3>

            <p className="mt-2 text-[13px] leading-relaxed text-[#7d8491]">
                {description}
            </p>
        </div>
    );
}

function Placeholder({ children }) {
    return (
        <div className="flex min-h-[120px] items-center justify-center text-[13px] text-[#8a909b]">
            {children}
        </div>
    );
}

/* ==========================================
   CUSTOM PLACEMENT FILTER
========================================== */

function PlacementFilterDropdown({
    placements,
    value,
    onChange,
    placementLabel,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const selectedLabel = value ? placementLabel(value) : "All placements";

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleOutsidePointer = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setIsOpen(false);
        };

        document.addEventListener("pointerdown", handleOutsidePointer);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handleOutsidePointer);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const choosePlacement = (nextValue) => {
        onChange(nextValue);
        setIsOpen(false);
    };

    return (
        <div ref={dropdownRef} className="relative z-30 w-full min-w-0 xl:w-[270px] xl:shrink-0">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((current) => !current)}
                className={`flex h-12 w-full min-w-0 items-center gap-3 rounded-full bg-[#f1f2f5] px-4 text-left outline-none transition-all duration-200 hover:bg-[#e9ebef] focus-visible:ring-2 focus-visible:ring-[#ce2638] ${isOpen ? "bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.10),0_10px_28px_rgba(18,22,31,0.08)]" : ""
                    }`}
            >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[#8a909b]">
                    <LayoutGrid size={15} />
                </span>

                <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#969daa]">
                        Placement
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-bold text-[#252a32]">
                        {selectedLabel}
                    </span>
                </span>

                <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${isOpen ? "rotate-180 text-[#ce2638]" : ""
                        }`}
                />
            </button>

            {isOpen && (
                <div className="absolute left-0 top-[calc(100%+10px)] z-[80] w-full min-w-0 overflow-hidden rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_18px_48px_rgba(20,25,35,0.16)]">
                    <div className="flex items-center justify-between px-3 pb-2 pt-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
                            Filter by placement
                        </span>
                        <span className="rounded-full bg-[#f4f5f7] px-2 py-0.5 text-[10px] font-bold text-[#8a909b]">
                            {placements.length + 1} options
                        </span>
                    </div>

                    <div
                        role="listbox"
                        aria-label="Advertisement placement"
                        className="max-h-[min(360px,55vh)] space-y-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
                    >
                        {[{ value: "", label: "All placements" }, ...placements.map((placement) => ({
                            value: placement,
                            label: placementLabel(placement),
                        }))].map((option) => {
                            const active = value === option.value;

                            return (
                                <button
                                    key={option.value || "all-placements"}
                                    type="button"
                                    role="option"
                                    aria-selected={active}
                                    onClick={() => choosePlacement(option.value)}
                                    className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 ${active
                                        ? "bg-[#fff0f2] text-[#ce2638]"
                                        : "text-[#424955] hover:bg-[#f5f6f8]"
                                        }`}
                                >
                                    <span className={`min-w-0 truncate text-[13px] ${active ? "font-extrabold" : "font-semibold"}`}>
                                        {option.label}
                                    </span>
                                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors ${active
                                        ? "bg-[#ce2638] text-white"
                                        : "text-transparent group-hover:bg-[#eceef1]"
                                        }`}>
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

// ============================================
// CUSTOM CAMPAIGN DATE PICKER
// ============================================

const dateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const parseLocalDate = (value) => {
    if (!value) return null;

    const [year, month, day] = value.split("-").map(Number);

    return new Date(year, month - 1, day);
};

const displayDate = (value) => {
    const date = parseLocalDate(value);

    if (!date || Number.isNaN(date.getTime())) return "Select date";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

function CampaignDatePicker({
    label,
    value,
    min,
    max,
    onChange,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const selected = parseLocalDate(value) || new Date();

        return new Date(
            selected.getFullYear(),
            selected.getMonth(),
            1
        );
    });

    const [position, setPosition] = useState(null);

    const triggerRef = useRef(null);
    const menuRef = useRef(null);

    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();

    const selectedDate = value || "";
    const today = dateKey(new Date());

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const monthLabel = new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
    }).format(visibleMonth);

    const currentMonthIndex = year * 12 + month;

    const minDate = parseLocalDate(min);
    const maxDate = parseLocalDate(max);

    const canGoPrevious =
        !minDate ||
        currentMonthIndex > minDate.getFullYear() * 12 + minDate.getMonth();

    const canGoNext =
        !maxDate ||
        currentMonthIndex < maxDate.getFullYear() * 12 + maxDate.getMonth();

    const updatePosition = () => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();

        const width = Math.min(320, window.innerWidth - 24);
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;

        const openAbove = spaceBelow < 370 && spaceAbove > spaceBelow;

        setPosition({
            left: Math.max(
                12,
                Math.min(rect.left, window.innerWidth - width - 12)
            ),
            width,
            top: openAbove ? undefined : rect.bottom + 8,
            bottom: openAbove
                ? window.innerHeight - rect.top + 8
                : undefined,
            maxHeight: Math.max(
                260,
                Math.min(390, (openAbove ? spaceAbove : spaceBelow) - 16)
            ),
        });
    };

    useEffect(() => {
        if (!isOpen) return;

        const frame = requestAnimationFrame(updatePosition);

        const handleOutsideClick = (event) => {
            if (
                triggerRef.current?.contains(event.target) ||
                menuRef.current?.contains(event.target)
            ) {
                return;
            }

            setIsOpen(false);
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            cancelAnimationFrame(frame);

            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);

            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [isOpen]);

    const openCalendar = () => {
        const selected = parseLocalDate(value) || new Date();

        setVisibleMonth(
            new Date(selected.getFullYear(), selected.getMonth(), 1)
        );

        setIsOpen((current) => !current);
    };

    const changeMonth = (offset) => {
        setVisibleMonth(
            new Date(year, month + offset, 1)
        );
    };

    const selectDate = (day) => {
        const selected = dateKey(new Date(year, month, day));

        if (min && selected < min) return;
        if (max && selected > max) return;

        onChange(selected);
        setIsOpen(false);

        triggerRef.current?.focus();
    };

    const selectToday = () => {
        if (min && today < min) return;
        if (max && today > max) return;

        onChange(today);
        setVisibleMonth(
            new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        );

        setIsOpen(false);
    };

    return (
        <div className="flex min-w-0 flex-col gap-1.5">

            {/* LABEL */}

            <span className="text-[12px] font-semibold text-[#8a909b]">
                {label}
            </span>

            {/* CALENDAR TRIGGER */}

            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                onClick={openCalendar}
                className={`flex h-11 w-full min-w-0 items-center justify-between gap-3 rounded-full bg-[#f1f2f5] px-4 text-left text-[13px] font-semibold text-[#252a32] outline-none transition focus:bg-white focus:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)] ${isOpen ? "bg-white" : ""
                    }`}
            >
                <span className="flex min-w-0 items-center gap-2.5">
                    <CalendarDays
                        size={16}
                        className="shrink-0 text-[#8a909b]"
                    />

                    <span className="truncate">
                        {displayDate(value)}
                    </span>
                </span>

                <ChevronDown
                    size={15}
                    className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {/* CALENDAR PANEL */}

            {isOpen &&
                position &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="dialog"
                        aria-label={`${label} date calendar`}
                        className="fixed z-[9999] overflow-y-auto rounded-2xl border border-[#eceef1] bg-white p-4 shadow-[0_18px_50px_rgba(20,25,35,0.16)]"
                        style={{
                            left: position.left,
                            width: position.width,
                            top: position.top,
                            bottom: position.bottom,
                            maxHeight: position.maxHeight,
                        }}
                    >

                        {/* MONTH NAVIGATION */}

                        <div className="flex items-center justify-between gap-3">

                            <div>
                                <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
                                    Select {label} date
                                </span>

                                <h4 className="mt-1 text-[17px] font-extrabold text-[#16181d]">
                                    {monthLabel}
                                </h4>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => changeMonth(-1)}
                                    disabled={!canGoPrevious}
                                    aria-label="Previous month"
                                    className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition hover:bg-[#e7e9ed] disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                    <ChevronLeft size={17} />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => changeMonth(1)}
                                    disabled={!canGoNext}
                                    aria-label="Next month"
                                    className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition hover:bg-[#e7e9ed] disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                    <ChevronRight size={17} />
                                </button>
                            </div>
                        </div>

                        {/* WEEK DAYS */}

                        <div className="mt-5 grid grid-cols-7 gap-1">
                            {weekdays.map((day) => (
                                <span
                                    key={day}
                                    className="grid h-9 place-items-center text-[11px] font-bold text-[#a0a6b0]"
                                >
                                    {day}
                                </span>
                            ))}
                        </div>

                        {/* DATE GRID */}

                        <div className="grid grid-cols-7 gap-1">
                            {days.map((day, index) => {
                                if (!day) {
                                    return (
                                        <span
                                            key={`empty-${index}`}
                                            className="h-9"
                                        />
                                    );
                                }

                                const date = dateKey(
                                    new Date(year, month, day)
                                );

                                const active = date === selectedDate;
                                const isToday = date === today;

                                const disabled =
                                    (min && date < min) ||
                                    (max && date > max);

                                return (
                                    <button
                                        key={date}
                                        type="button"
                                        disabled={disabled}
                                        aria-pressed={active}
                                        onClick={() => selectDate(day)}
                                        className={`relative grid h-9 place-items-center rounded-xl text-[12.5px] font-semibold transition-all duration-150 ${active
                                                ? "bg-[#ce2638] text-white shadow-[0_3px_10px_rgba(206,38,56,0.22)]"
                                                : isToday
                                                    ? "bg-[#fff0f2] font-extrabold text-[#ce2638]"
                                                    : "text-[#343943] hover:bg-[#f1f2f5]"
                                            } ${disabled
                                                ? "cursor-not-allowed opacity-25 hover:bg-transparent"
                                                : ""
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

                        {/* FOOTER */}

                        <div className="mt-4 flex items-center justify-between border-t border-[#eceef1] pt-3">
                            <span className="text-[11px] font-medium text-[#8a909b]">
                                {value ? displayDate(value) : "No date selected"}
                            </span>

                            <button
                                type="button"
                                onClick={selectToday}
                                disabled={(min && today < min) || (max && today > max)}
                                className="rounded-full bg-[#f1f2f5] px-4 py-2 text-[11px] font-bold text-[#343943] transition hover:bg-[#e7e9ed] disabled:cursor-not-allowed disabled:opacity-40"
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

/* ==========================================
   PAGE
========================================== */

export default function Advertisements() {
    const initialRange = useMemo(() => getInitialDateRange(), []);

    const [advertisements, setAdvertisements] = useState([]);
    const [media, setMedia] = useState([]);
    const [placements, setPlacements] = useState(DEFAULT_PLACEMENTS);
    const [analytics, setAnalytics] = useState(null);
    const [analyticsError, setAnalyticsError] = useState("");
    const [loading, setLoading] = useState(true);
    const [mediaLoading, setMediaLoading] = useState(true);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [refreshKey, setRefreshKey] = useState(0);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [placementFilter, setPlacementFilter] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
    const [dateRange, setDateRange] = useState(initialRange);
    const [editorOpen, setEditorOpen] = useState(false);
    const [editingAdvertisement, setEditingAdvertisement] = useState(null);
    const [analyticsAdvertisement, setAnalyticsAdvertisement] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [dialog, setDialog] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            setLoading(true);

            try {
                const response = await getAdvertisements({
                    page, limit: 20, search: search || undefined,
                    status: statusFilter, placement: placementFilter || undefined,
                }, { signal: controller.signal });

                if (controller.signal.aborted) return;

                setAdvertisements(Array.isArray(response?.advertisements) ? response.advertisements : []);

                if (Array.isArray(response?.placements) && response.placements.length) {
                    setPlacements(response.placements);
                }

                setPagination(response?.pagination || {
                    page, limit: 20, total: response?.advertisements?.length || 0, totalPages: 1,
                });
            } catch (error) {
                if (!isCanceled(error)) {
                    toast.error(getErrorMessage(error));
                    setAdvertisements([]);
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        load();

        return () => controller.abort();
    }, [page, search, statusFilter, placementFilter, refreshKey]);

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            setMediaLoading(true);

            try {
                const response = await getAdvertisementMedia({ signal: controller.signal });

                if (!controller.signal.aborted) setMedia(extractMedia(response));
            } catch (error) {
                if (!isCanceled(error)) {
                    toast.error(`Could not load Media Library images: ${getErrorMessage(error)}`);
                    setMedia([]);
                }
            } finally {
                if (!controller.signal.aborted) setMediaLoading(false);
            }
        };

        load();

        return () => controller.abort();
    }, [refreshKey]);

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            setAnalyticsLoading(true);
            setAnalyticsError("");

            try {
                const response = await getAdvertisementAnalytics(dateRange, { signal: controller.signal });

                if (!controller.signal.aborted) setAnalytics(response);
            } catch (error) {
                if (!isCanceled(error)) {
                    setAnalyticsError(getErrorMessage(error));
                    setAnalytics(null);
                }
            } finally {
                if (!controller.signal.aborted) setAnalyticsLoading(false);
            }
        };

        load();

        return () => controller.abort();
    }, [dateRange, refreshKey]);

    const refresh = () => setRefreshKey((current) => current + 1);

    const applySearch = (event) => {
        event.preventDefault();
        setPage(1);
        setSearch(searchInput.trim());
    };

    const resetFilters = () => {
        setSearchInput("");
        setSearch("");
        setStatusFilter("all");
        setPlacementFilter("");
        setPage(1);
    };

    const hasActiveFilters =
        Boolean(search) || statusFilter !== "all" || Boolean(placementFilter);

    const searchChanged = searchInput.trim() !== search;

    const openCreate = () => {
        setEditingAdvertisement(null);
        setEditorOpen(true);
    };

    const openEdit = (ad) => {
        setEditingAdvertisement(ad);
        setEditorOpen(true);
    };

    const placementLabel = (value) =>
        PLACEMENT_LABELS[value] ||
        String(value || "")
            .split("_")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

    const handleToggleStatus = async (ad) => {
        if (ad.is_sample) return toast.error("Sample advertisements cannot be modified.");

        const next = !ad.is_active;

        setBusyId(ad.id);

        try {
            await updateAdvertisementStatus(ad.id, next);
            toast.success(next ? "Advertisement activated." : "Advertisement deactivated.");
            refresh();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setBusyId(null);
        }
    };

    const runDelete = async (ad) => {
        setDialog(null);
        setBusyId(ad.id);

        try {
            await deleteAdvertisement(ad.id);
            toast.success("Advertisement deleted successfully.");

            if (advertisements.length === 1 && page > 1) setPage((current) => current - 1);
            else refresh();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = (ad) => {
        if (ad.is_sample) return toast.error("Sample advertisements cannot be deleted.");

        setDialog({
            title: `Delete “${ad.title}”?`,
            message: "The advertisement and its settings will be removed. This can’t be undone.",
            confirmLabel: "Delete advertisement",
            tone: "brand",
            onConfirm: () => runDelete(ad),
        });
    };

    /* ==========================================
       DERIVED
    ========================================== */

    const summary = analytics?.summary || {};
    const placementPerformance = analytics?.placementPerformance || [];
    const topAdvertisements = analytics?.topAdvertisements || [];
    const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
    const currentPage = Number(pagination.page) || page;
    const totalImpressions = Number(summary.impressions) || 0;
    const maxPlacementImpressions = Math.max(
        ...placementPerformance.map((item) => Number(item.impressions) || 0),
        1
    );

    const metricCards = [
        { label: "Total advertisements", value: formatNumber(pagination.total), note: "Matching the current filters", icon: Megaphone, tone: "bg-[#fff0f2] text-[#ce2638]", ready: true },
        { label: "Impressions", value: formatNumber(summary.impressions), note: "In the selected period", icon: Eye, tone: "bg-[#eef4ff] text-[#2f6fe4]", ready: !analyticsLoading },
        { label: "Clicks", value: formatNumber(summary.clicks), note: "In the selected period", icon: MousePointerClick, tone: "bg-[#eaf8f0] text-[#1f9d63]", ready: !analyticsLoading },
        { label: "Click-through rate", value: `${Number(summary.ctr || 0).toFixed(2)}%`, note: "Clicks divided by impressions", icon: BarChart3, tone: "bg-[#fff6e9] text-[#c48324]", ready: !analyticsLoading },
    ];

    const deviceRows = [
        { label: "Desktop", value: summary.desktopImpressions, icon: Monitor },
        { label: "Mobile", value: summary.mobileImpressions, icon: Smartphone },
        { label: "Tablet", value: summary.tabletImpressions, icon: Tablet },
    ];

    const topDeviceValue = Math.max(...deviceRows.map((row) => Number(row.value) || 0), 0);

    return (
        <div className="flex w-full min-w-0 flex-col gap-6">
            <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />

            {/* PAGE HEAD */}

            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1
                        className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                    >
                        Advertisements
                    </h1>

                    <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
                        Manage campaign creatives, placements, schedules and performance.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={loading || analyticsLoading}
                        aria-label="Refresh advertisements"
                        title="Refresh advertisements"
                        className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw size={17} className={loading || analyticsLoading ? "animate-spin" : ""} />
                    </button>

                    <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
                    >
                        <Plus size={17} strokeWidth={2.4} />
                        Create advertisement
                    </button>
                </div>
            </div>

            {/* METRICS */}

            <section
                aria-label="Advertising metrics"
                className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
                {metricCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <article
                            key={card.label}
                            className="flex min-h-[160px] flex-col justify-between rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec]"
                        >
                            <span className={`grid h-12 w-12 place-items-center rounded-full ${card.tone}`}>
                                <Icon size={21} strokeWidth={1.8} />
                            </span>

                            <div className="mt-5 flex flex-col gap-1.5">
                                {card.ready ? (
                                    <strong className={`${headingFont} text-[42px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}>
                                        {card.value}
                                    </strong>
                                ) : (
                                    <span className="block h-9 w-24 animate-pulse rounded-full bg-[#eef0f3]" aria-label="Loading" />
                                )}

                                <span className="text-[14px] font-bold text-[#343943]">{card.label}</span>
                                <span className="text-[12.5px] text-[#7d8491]">{card.note}</span>
                            </div>
                        </article>
                    );
                })}
            </section>

            {/* ANALYTICS */}

            <section className={`${panelClass} flex flex-col gap-6`}>
                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <PanelTitle
                        title="Campaign analytics"
                        description="Impressions, clicks and placement performance for the period you choose."
                    />

                    <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-2">

                        <div className="min-w-0 sm:w-[190px]">
                            <CampaignDatePicker
                                label="From"
                                value={dateRange.from}
                                max={dateRange.to}
                                onChange={(value) =>
                                    setDateRange((current) => ({
                                        ...current,
                                        from: value,
                                    }))
                                }
                            />
                        </div>

                        <div className="min-w-0 sm:w-[190px]">
                            <CampaignDatePicker
                                label="To"
                                value={dateRange.to}
                                min={dateRange.from}
                                onChange={(value) =>
                                    setDateRange((current) => ({
                                        ...current,
                                        to: value,
                                    }))
                                }
                            />
                        </div>

                    </div>
                </div>

                {analyticsError ? (
                    <div role="alert" className="rounded-2xl bg-[#fff4f5] px-5 py-4 text-[13.5px] font-semibold text-[#b42332] ring-1 ring-[#f6d3d8]">
                        {analyticsError}
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* DEVICES */}
                        <div className="min-w-0 rounded-2xl bg-[#f7f8fa] p-5">
                            <h4 className="text-[14px] font-bold text-[#343943]">Device impressions</h4>
                            <p className="mt-1 text-[12.5px] text-[#7d8491]">Distribution by visitor device.</p>

                            {analyticsLoading ? (
                                <Placeholder>Loading analytics…</Placeholder>
                            ) : (
                                <div className="mt-5 flex flex-col gap-5">
                                    {deviceRows.map((item) => {
                                        const Icon = item.icon;
                                        const value = Number(item.value) || 0;
                                        const percent = totalImpressions
                                            ? Math.min(100, (value / totalImpressions) * 100)
                                            : 0;

                                        return (
                                            <div key={item.label}>
                                                <div className="flex items-center justify-between gap-3 text-[13px]">
                                                    <span className="inline-flex items-center gap-2 font-semibold text-[#626a76]">
                                                        <Icon size={15} className="text-[#a3a9b4]" />
                                                        {item.label}
                                                    </span>

                                                    <span className="flex items-baseline gap-2">
                                                        <strong className="font-extrabold tabular-nums text-[#16181d]">
                                                            {formatNumber(value)}
                                                        </strong>
                                                        <span className="w-11 text-right text-[12px] font-semibold text-[#8a909b]">
                                                            {percent.toFixed(0)}%
                                                        </span>
                                                    </span>
                                                </div>

                                                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e7e9ed]">
                                                    <div
                                                        className={`h-full rounded-full transition-[width] duration-500 ${value > 0 && value === topDeviceValue ? "bg-[#ce2638]" : "bg-[#c3c8d1]"
                                                            }`}
                                                        style={{ width: `${percent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* TOP ADS */}
                        <div className="min-w-0 rounded-2xl bg-[#f7f8fa] p-5">
                            <h4 className="text-[14px] font-bold text-[#343943]">Top advertisements</h4>
                            <p className="mt-1 text-[12.5px] text-[#7d8491]">Ranked by clicks and impressions.</p>

                            {analyticsLoading ? (
                                <Placeholder>Loading analytics…</Placeholder>
                            ) : topAdvertisements.length ? (
                                <ol className="mt-3 divide-y divide-[#e6e8ec]">
                                    {topAdvertisements.slice(0, 5).map((item, index) => (
                                        <li key={item.id} className="flex items-center gap-4 py-3.5">
                                            <span
                                                className={`w-8 shrink-0 ${headingFont} text-[28px] font-bold leading-none ${index === 0 ? "text-[#ce2638]" : "text-[#c3c8d1]"
                                                    }`}
                                            >
                                                {index + 1}
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <strong className="block truncate text-[13.5px] font-bold text-[#252a32]">
                                                    {item.title}
                                                </strong>

                                                <span className="mt-0.5 block truncate text-[12px] text-[#8a909b]">
                                                    {placementLabel(item.placement)} · {item.advertiser || "No advertiser"}
                                                </span>
                                            </div>

                                            <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12px] font-extrabold tabular-nums text-[#343943]">
                                                {formatNumber(item.clicks_count)} clicks
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <Placeholder>No advertisement activity found.</Placeholder>
                            )}
                        </div>
                    </div>
                )}

                {/* PLACEMENT PERFORMANCE */}
                <div>
                    <h4 className="text-[14px] font-bold text-[#343943]">Placement performance</h4>
                    <p className="mt-1 text-[12.5px] text-[#7d8491]">Compare delivery across page placements.</p>

                    {analyticsLoading ? (
                        <Placeholder>Loading placement performance…</Placeholder>
                    ) : placementPerformance.length ? (
                        <div className="-mx-2 mt-3 overflow-x-auto px-2">
                            <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left">
                                <thead>
                                    <tr>
                                        {["Placement", "Impressions", "Clicks", "CTR"].map((heading) => (
                                            <th key={heading} className="whitespace-nowrap border-b border-[#eceef1] px-3 py-3 text-[12px] font-bold text-[#8a909b] first:pl-0">
                                                {heading}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>

                                <tbody>
                                    {placementPerformance.map((item) => (
                                        <tr key={item.placement} className="group">
                                            <td className="border-b border-[#f0f1f3] py-3.5 pl-0 pr-3 text-[13.5px] font-bold text-[#252a32] group-last:border-b-0">
                                                {placementLabel(item.placement)}
                                            </td>

                                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 group-last:border-b-0">
                                                <div className="flex items-center gap-3">
                                                    <span className="w-20 text-[13px] font-semibold tabular-nums text-[#343943]">
                                                        {formatNumber(item.impressions)}
                                                    </span>

                                                    <span className="hidden h-2 w-24 overflow-hidden rounded-full bg-[#f1f2f5] sm:block">
                                                        <span
                                                            className="block h-full rounded-full bg-[#c3c8d1]"
                                                            style={{ width: `${((Number(item.impressions) || 0) / maxPlacementImpressions) * 100}%` }}
                                                        />
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 text-[13px] font-semibold tabular-nums text-[#343943] group-last:border-b-0">
                                                {formatNumber(item.clicks)}
                                            </td>

                                            <td className="border-b border-[#f0f1f3] px-3 py-3.5 group-last:border-b-0">
                                                <span className="rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-extrabold tabular-nums text-[#343943]">
                                                    {Number(item.ctr || 0).toFixed(2)}%
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <Placeholder>No placement statistics for this date range.</Placeholder>
                    )}
                </div>
            </section>

            {/* CAMPAIGN LIBRARY */}

            <section className="relative z-10 min-w-0 overflow-visible rounded-3xl bg-white ring-1 ring-[#e6e8ec]">
                <div className="flex flex-col gap-5 border-b border-[#eceef1] p-5 sm:p-6">
                    <div>
                        <h2 className={`${headingFont} text-[28px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}>
                            Campaign library
                        </h2>

                        <p className="mt-2 text-[13px] text-[#7d8491]">
                            Search, filter, edit and monitor every advertisement.
                        </p>
                    </div>

                    <div role="group" aria-label="Filter by status" className="-mx-1 flex touch-pan-x gap-2 overflow-x-auto overflow-y-hidden px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {STATUS_FILTERS.map((option) => {
                            const active = statusFilter === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => {
                                        setStatusFilter(option.value);
                                        setPage(1);
                                    }}
                                    className={`h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${active ? "bg-[#16181d] text-white" : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                                        }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row xl:items-center">
                        <form
                            role="search"
                            onSubmit={applySearch}
                            className={`box-border flex h-12 w-full min-w-0 flex-none items-center gap-2 rounded-full bg-[#f1f2f5] px-3 text-[#8a909b] sm:gap-3 sm:pl-4 sm:pr-1.5 xl:min-w-[300px] xl:flex-1 ${softFocus} focus-within:text-[#ce2638]`}
                        >
                            <Search size={18} className="shrink-0 text-[#8a909b]" aria-hidden="true" />

                            <input
                                type="search"
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value)}
                                placeholder="Search title or advertiser"
                                aria-label="Search advertisements"
                                className="h-full w-full min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
                            />

                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput("");
                                        if (search) {
                                            setSearch("");
                                            setPage(1);
                                        }
                                    }}
                                    aria-label="Clear search"
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d]"
                                >
                                    <X size={16} />
                                </button>
                            )}

                            {searchChanged && (
                                <button
                                    type="submit"
                                    className="h-8 shrink-0 rounded-full bg-[#ce2638] px-3 text-[11.5px] font-bold text-white transition-colors hover:bg-[#b51f30] sm:px-4 sm:text-[12.5px]"
                                >
                                    <span className="sm:hidden">Go</span>
                                    <span className="hidden sm:inline">Search</span>
                                </button>
                            )}
                        </form>

                        <PlacementFilterDropdown
                            placements={placements}
                            value={placementFilter}
                            placementLabel={placementLabel}
                            onChange={(value) => {
                                setPlacementFilter(value);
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

                {loading ? (
                    <div className="w-full overflow-x-auto" aria-busy="true">
                        <table className="w-full min-w-[1080px] border-separate border-spacing-0">
                            <tbody>
                                {Array.from({ length: 5 }).map((_, index) => (
                                    <tr key={index} aria-hidden="true">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="h-[54px] w-[72px] animate-pulse rounded-xl bg-[#f1f2f5]" />
                                                <div className="w-44 space-y-2.5">
                                                    <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f1f2f5]" />
                                                    <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-[#f1f2f5]" />
                                                </div>
                                            </div>
                                        </td>

                                        {Array.from({ length: 6 }).map((__, cell) => (
                                            <td key={cell} className="px-4 py-4">
                                                <div className="h-3.5 w-20 animate-pulse rounded-full bg-[#f1f2f5]" />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : advertisements.length ? (
                    <>
                        <div className="w-full overflow-x-auto">
                            <table className="w-full min-w-[1080px] border-separate border-spacing-0 text-left">
                                <thead>
                                    <tr>
                                        <th className={headingCell}>Advertisement</th>
                                        <th className={headingCell}>Placement</th>
                                        <th className={headingCell}>Devices</th>
                                        <th className={headingCell}>Campaign window</th>
                                        <th className={headingCell}>Performance</th>
                                        <th className={headingCell}>Status</th>
                                        <th className={headingCell}>
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {advertisements.map((ad) => {
                                        const status = getStatus(ad);
                                        const style = STATUS_STYLES[status.className] || STATUS_STYLES.inactive;
                                        const imageUrl = resolveMediaUrl(ad.image_thumb_url || ad.image_url);
                                        const sample = Boolean(ad.is_sample);

                                        return (
                                            <tr key={ad.id} className="group transition-colors hover:bg-[#fafbfc]">
                                                <td className={bodyCell}>
                                                    <div className="flex min-w-[260px] items-center gap-4">
                                                        <div className="grid h-[54px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">
                                                            {imageUrl ? (
                                                                <img src={imageUrl} alt={ad.alt_text || ad.title} loading="lazy" className="h-full w-full object-cover" />
                                                            ) : (
                                                                <Megaphone size={19} />
                                                            )}
                                                        </div>

                                                        <div className="min-w-0">
                                                            <strong className="block max-w-[220px] truncate text-[14px] font-bold text-[#16181d]">
                                                                {ad.title}
                                                            </strong>

                                                            <span className="mt-0.5 block truncate text-[12px] text-[#8a909b]">
                                                                {ad.advertiser || `Advertisement #${ad.id}`}
                                                            </span>

                                                            {sample && (
                                                                <span className="mt-1.5 inline-flex rounded-full bg-[#f1f2f4] px-2.5 py-1 text-[11px] font-bold text-[#626a76]">
                                                                    Sample
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className={bodyCell}>
                                                    <span className="inline-flex whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-semibold text-[#4b535e]">
                                                        {placementLabel(ad.placement)}
                                                    </span>
                                                </td>

                                                <td className={bodyCell}>
                                                    <div className="flex items-center gap-2 text-[#8a909b]">
                                                        <span title={ad.show_desktop ? "Shown on desktop" : "Hidden on desktop"} className={ad.show_desktop ? "text-[#343943]" : "opacity-30"}>
                                                            <Monitor size={17} />
                                                        </span>

                                                        <span title={ad.show_mobile ? "Shown on mobile" : "Hidden on mobile"} className={ad.show_mobile ? "text-[#343943]" : "opacity-30"}>
                                                            <Smartphone size={17} />
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className={bodyCell}>
                                                    <div className="space-y-1.5 whitespace-nowrap text-[12.5px] text-[#626a76]">
                                                        <div><span className="inline-block w-11 font-bold text-[#a3a9b4]">Start</span>{formatDate(ad.starts_at)}</div>
                                                        <div><span className="inline-block w-11 font-bold text-[#a3a9b4]">End</span>{formatDate(ad.ends_at)}</div>
                                                    </div>
                                                </td>

                                                <td className={bodyCell}>
                                                    <strong className="block text-[14px] font-extrabold tabular-nums text-[#16181d]">
                                                        {formatNumber(ad.impressions_count)}
                                                    </strong>

                                                    <span className="mt-0.5 block whitespace-nowrap text-[12px] text-[#8a909b]">
                                                        {formatNumber(ad.clicks_count)} clicks, {getCtr(ad.impressions_count, ad.clicks_count).toFixed(2)}% CTR
                                                    </span>
                                                </td>

                                                <td className={bodyCell}>
                                                    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${style.pill}`}>
                                                        <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                                                        {status.label}
                                                    </span>
                                                </td>

                                                <td className={bodyCell}>
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button type="button" title="View analytics" aria-label={`View analytics for ${ad.title}`} onClick={() => setAnalyticsAdvertisement(ad)} className={rowButton}>
                                                            <BarChart3 size={16} />
                                                        </button>

                                                        <button type="button" title={sample ? "Sample advertisements are read-only" : "Edit advertisement"} aria-label={`Edit ${ad.title}`} onClick={() => openEdit(ad)} disabled={sample} className={rowButton}>
                                                            <Pencil size={15} />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            title={ad.is_active ? "Deactivate" : "Activate"}
                                                            aria-label={ad.is_active ? `Deactivate ${ad.title}` : `Activate ${ad.title}`}
                                                            aria-pressed={Boolean(ad.is_active)}
                                                            onClick={() => handleToggleStatus(ad)}
                                                            disabled={sample || busyId === ad.id}
                                                            className={`${rowButton} ${ad.is_active ? "!bg-[#eaf8f0] !text-[#1b7f50] hover:!bg-[#d9f1e3]" : ""}`}
                                                        >
                                                            {busyId === ad.id ? <LoaderCircle size={15} className="animate-spin" /> : <Power size={15} />}
                                                        </button>

                                                        <button type="button" title="Delete advertisement" aria-label={`Delete ${ad.title}`} onClick={() => handleDelete(ad)} disabled={sample || busyId === ad.id} className={`${rowButton} hover:!bg-[#fff0f2] hover:!text-[#ce2638]`}>
                                                            <Trash2 size={15} />
                                                        </button>

                                                        {ad.target_url && (
                                                            <a href={ad.target_url} target="_blank" rel="noreferrer" title="Open target URL" aria-label={`Open target URL for ${ad.title}`} className={rowButton}>
                                                                <ExternalLink size={15} />
                                                            </a>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <nav aria-label="Pagination" className="flex flex-col gap-4 border-t border-[#eceef1] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <span className="text-[13px] text-[#7d8491]">
                                Showing{" "}
                                <strong className="font-extrabold text-[#16181d]">{advertisements.length}</strong>{" "}
                                of{" "}
                                <strong className="font-extrabold text-[#16181d]">{formatNumber(pagination.total)}</strong>{" "}
                                advertisements
                            </span>

                            <div className="flex items-center justify-between gap-2 sm:justify-end">
                                <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="Previous page" className={stepButton}>
                                    <ChevronLeft size={16} />
                                    <span className="hidden sm:inline">Previous</span>
                                </button>

                                <span className="text-[13px] text-[#7d8491] md:hidden">
                                    Page <strong className="font-extrabold text-[#16181d]">{currentPage}</strong> of {totalPages}
                                </span>

                                <div className="hidden items-center gap-1 md:flex">
                                    {getPageItems(page, totalPages).map((item) =>
                                        typeof item === "string" ? (
                                            <span key={item} aria-hidden="true" className="w-6 text-center text-[#a3a9b4]">…</span>
                                        ) : (
                                            <button
                                                key={item}
                                                type="button"
                                                onClick={() => setPage(item)}
                                                aria-label={`Page ${item}`}
                                                aria-current={item === page ? "page" : undefined}
                                                className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${item === page ? "bg-[#16181d] text-white" : "text-[#626a76] hover:bg-[#f1f2f5]"
                                                    }`}
                                            >
                                                {item}
                                            </button>
                                        )
                                    )}
                                </div>

                                <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages} aria-label="Next page" className={stepButton}>
                                    <span className="hidden sm:inline">Next</span>
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </nav>
                    </>
                ) : (
                    <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center">
                        <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
                            <Megaphone size={24} />
                        </div>

                        <h3 className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}>
                            {hasActiveFilters ? "No advertisements match" : "No advertisements yet"}
                        </h3>

                        <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
                            {hasActiveFilters
                                ? "Try a different status or placement, or clear the filters."
                                : "Create your first campaign to start placing advertisements."}
                        </p>

                        {hasActiveFilters ? (
                            <button type="button" onClick={resetFilters} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]">
                                <RotateCcw size={15} />
                                Clear filters
                            </button>
                        ) : (
                            <button type="button" onClick={openCreate} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]">
                                <Plus size={16} strokeWidth={2.4} />
                                Create advertisement
                            </button>
                        )}
                    </div>
                )}
            </section>

            {editorOpen && (
                <AdvertisementEditorModal
                    advertisement={editingAdvertisement}
                    media={media}
                    mediaLoading={mediaLoading}
                    placements={placements}
                    onClose={() => {
                        setEditorOpen(false);
                        setEditingAdvertisement(null);
                    }}
                    onSaved={refresh}
                />
            )}

            {analyticsAdvertisement && (
                <AdvertisementAnalyticsModal
                    advertisement={analyticsAdvertisement}
                    from={dateRange.from}
                    to={dateRange.to}
                    onClose={() => setAnalyticsAdvertisement(null)}
                />
            )}
        </div>
    );
}