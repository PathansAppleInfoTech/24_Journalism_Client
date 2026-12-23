
import { useEffect, useRef, useState } from "react";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";

import { getDateRange } from "./analyticsHelpers";
import { headingFont } from "../articles/articleEditorStyles";

const PRESETS = [
    { label: "Last 7 days", days: 7 },
    { label: "Last 30 days", days: 30 },
    { label: "Last 90 days", days: 90 },
    { label: "All time", days: "all" },
];

const WEEK_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const dateField =
    "flex h-12 min-w-0 w-full items-center gap-3 rounded-2xl border border-transparent bg-[#f4f5f7] px-4 text-left transition-all duration-200 hover:border-[#e5e7eb] focus-within:border-[#ce2638]/30 focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.08)]";

const MONTH_FORMAT = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
});

const DATE_FORMAT = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
});

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function toDateValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function fromDateValue(value) {
    if (!value) return null;

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

    if (!match) return null;

    const date = new Date(
        Number(match[1]),
        Number(match[2]) - 1,
        Number(match[3])
    );

    return toDateValue(date) === value ? date : null;
}

function formatDate(value) {
    const date = fromDateValue(value);

    return date ? DATE_FORMAT.format(date) : "Select date";
}

function isSameDay(a, b) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function getCalendarDays(month) {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();

    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    // Monday-first calendar.
    const startOffset = (firstDay.getDay() + 6) % 7;

    return [
        ...Array.from({ length: startOffset }, () => null),
        ...Array.from(
            { length: daysInMonth },
            (_, index) => new Date(year, monthIndex, index + 1)
        ),
    ];
}

// --------------------------------------------------
// CUSTOM CALENDAR
// --------------------------------------------------

function CalendarPicker({
    value,
    minDate,
    maxDate,
    onSelect,
    onClear,
    title,
}) {
    const selectedDate = fromDateValue(value);

    const [month, setMonth] = useState(
        () =>
            selectedDate ||
            new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );

    const days = getCalendarDays(month);
    const today = toDateValue(new Date());

    const min = minDate || "";
    const max = maxDate || today;

    const previousMonth = () => {
        setMonth(
            (current) =>
                new Date(
                    current.getFullYear(),
                    current.getMonth() - 1,
                    1
                )
        );
    };

    const nextMonth = () => {
        setMonth(
            (current) =>
                new Date(
                    current.getFullYear(),
                    current.getMonth() + 1,
                    1
                )
        );
    };

    return (
        <div
            className="absolute left-0 top-[calc(100%+10px)] z-50 w-[min(340px,calc(100vw-40px))] rounded-[22px] border border-[#e9eaf0] bg-white p-5 shadow-[0_20px_65px_rgba(20,25,40,0.16)] animate-in fade-in slide-in-from-top-2 duration-200"
            role="dialog"
            aria-label={title}
        >
            {/* CALENDAR HEADER */}
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9ba1ad]">
                        Select date
                    </p>

                    <h3 className="mt-1 text-[17px] font-bold text-[#16181d]">
                        {MONTH_FORMAT.format(month)}
                    </h3>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={previousMonth}
                        aria-label="Previous month"
                        className="grid size-9 place-items-center rounded-xl bg-[#f3f4f6] text-[#555d6a] transition hover:bg-[#e9ebef] hover:text-[#16181d]"
                    >
                        <ChevronLeft size={17} />
                    </button>

                    <button
                        type="button"
                        onClick={nextMonth}
                        aria-label="Next month"
                        className="grid size-9 place-items-center rounded-xl bg-[#f3f4f6] text-[#555d6a] transition hover:bg-[#e9ebef] hover:text-[#16181d]"
                    >
                        <ChevronRight size={17} />
                    </button>
                </div>
            </div>

            {/* WEEK DAYS */}
            <div className="mb-2 grid grid-cols-7 gap-1">
                {WEEK_DAYS.map((day) => (
                    <div
                        key={day}
                        className="grid h-9 place-items-center text-[11px] font-bold text-[#a0a5af]"
                    >
                        {day}
                    </div>
                ))}
            </div>

            {/* DATE GRID */}
            <div className="grid grid-cols-7 gap-1">
                {days.map((date, index) => {
                    if (!date) {
                        return (
                            <div key={`empty-${index}`} className="h-10" />
                        );
                    }

                    const dateValue = toDateValue(date);

                    const isSelected = dateValue === value;
                    const isToday = dateValue === today;

                    const disabled =
                        (min && dateValue < min) ||
                        (max && dateValue > max);

                    const selectedClass = isSelected
                        ? "bg-[#ce2638] !text-white shadow-[0_4px_12px_rgba(206,38,56,0.25)]"
                        : isToday
                            ? "border border-[#ce2638]/40 font-bold text-[#ce2638]"
                            : "text-[#343a46] hover:bg-[#f1f2f5]";

                    return (
                        <button
                            key={dateValue}
                            type="button"
                            disabled={Boolean(disabled)}
                            aria-label={DATE_FORMAT.format(date)}
                            aria-pressed={isSelected}
                            onClick={() => onSelect(dateValue)}
                            className={`grid h-10 place-items-center rounded-xl text-[12px] font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-25 ${selectedClass}`}
                        >
                            {date.getDate()}
                        </button>
                    );
                })}
            </div>

            {/* FOOTER */}
            <div className="mt-5 flex items-center justify-between border-t border-[#eff0f3] pt-4">
                <button
                    type="button"
                    onClick={onClear}
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-[#858b97] transition hover:text-[#ce2638]"
                >
                    <X size={14} />
                    Clear date
                </button>

                <span className="rounded-full bg-[#fff0f2] px-3 py-1.5 text-[10px] font-bold text-[#b32233]">
                    {selectedDate
                        ? DATE_FORMAT.format(selectedDate)
                        : "No date selected"}
                </span>
            </div>
        </div>
    );
}

// --------------------------------------------------
// CUSTOM DATE FIELD
// --------------------------------------------------

function DatePickerField({
    id,
    label,
    value,
    minDate,
    maxDate,
    onChange,
}) {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event) => {
            if (!wrapperRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div ref={wrapperRef} className="relative min-w-0 flex-1 sm:w-[230px] sm:flex-none">
            <button
                id={id}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
                className={dateField}
            >
                <CalendarDays
                    size={17}
                    className="shrink-0 text-[#ce2638]"
                />

                <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#989eaa]">
                        {label}
                    </span>

                    <span
                        className={`mt-0.5 block truncate text-[13px] font-bold ${value ? "text-[#252a32]" : "text-[#a0a5af]"
                            }`}
                    >
                        {formatDate(value)}
                    </span>
                </span>

                <ChevronRight
                    size={15}
                    className={`shrink-0 text-[#a0a5af] transition-transform ${open ? "rotate-90" : ""
                        }`}
                />
            </button>

            {open && (
                <CalendarPicker
                    key={`${id}-${value || "empty"}`}
                    value={value}
                    minDate={minDate}
                    maxDate={maxDate}
                    title={`${label} date`}
                    onSelect={(nextValue) => {
                        onChange(nextValue);
                        setOpen(false);
                    }}
                    onClear={() => {
                        onChange("");
                        setOpen(false);
                    }}
                />
            )}
        </div>
    );
}

// --------------------------------------------------
// REPORTING PERIOD
// --------------------------------------------------

export default function ReportingPeriod({
    draft,
    applied,
    periodLabel,
    onChange,
    onApply,
    onPreset,
}) {
    const today = toDateValue(new Date());

    const isPresetActive = (days) => {
        if (days === "all") {
            return !applied.date_from && !applied.date_to;
        }

        const range = getDateRange(days);

        return (
            applied.date_from === range.date_from &&
            applied.date_to === range.date_to
        );
    };

    return (
        <section className="rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
            {/* HEADER */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2
                        className={`${headingFont} text-[26px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                    >
                        Reporting period
                    </h2>

                    <p className="mt-2 text-[13px] text-[#7d8491]">
                        Choose the dates used for the analytics below.
                    </p>
                </div>

                <span className="rounded-full bg-[#fff0f2] px-4 py-2 text-[12.5px] font-bold text-[#b32233]">
                    {periodLabel}
                </span>
            </div>

            {/* QUICK PRESETS */}
            <div
                role="group"
                aria-label="Date range presets"
                className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-1"      >
                {PRESETS.map((preset) => {
                    const active = isPresetActive(preset.days);

                    return (
                        <button
                            key={preset.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onPreset(preset.days)}
                            className={`h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${active
                                    ? "bg-[#16181d] text-white shadow-sm"
                                    : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
                                }`}
                        >
                            {preset.label}
                        </button>
                    );
                })}
            </div>

            {/* DATE SELECTION */}
            <form
                onSubmit={onApply}
                className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
                <DatePickerField
                    id="analytics-date-from"
                    label="From"
                    value={draft.date_from}
                    maxDate={draft.date_to || today}
                    onChange={(value) => onChange("date_from", value)}
                />

                <DatePickerField
                    id="analytics-date-to"
                    label="To"
                    value={draft.date_to}
                    minDate={draft.date_from}
                    maxDate={today}
                    onChange={(value) => onChange("date_to", value)}
                />

                <button
                    type="submit"
                    className="h-12 shrink-0 rounded-2xl bg-[#ce2638] px-7 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#b51f30] hover:shadow-[0_12px_28px_rgba(206,38,56,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] focus-visible:ring-offset-2"
                >
                    Apply period
                </button>
            </form>
        </section>
    );
}
