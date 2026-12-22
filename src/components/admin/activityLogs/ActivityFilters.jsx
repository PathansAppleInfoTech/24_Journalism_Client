
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  RotateCcw,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

function PillInput({ id, label, type = "text", value, onChange, ...rest }) {
  return (
    <label
      htmlFor={id}
      className={`flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-[#f1f2f5] px-4 ${softFocus}`}
    >
      <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
        {label}
      </span>

      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-bold text-[#252a32] outline-none placeholder:font-medium placeholder:text-[#a3a9b4]"
        {...rest}
      />
    </label>
  );
}

const pad = (number) => String(number).padStart(2, "0");

function dateToString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

function parseDate(value) {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDisplayDate(value) {
  const date = parseDate(value);

  if (!date) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function CalendarPicker({ id, label, value, onChange }) {
  const triggerRef = useRef(null);
  const calendarRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState(() => {
    const initial = parseDate(value) || new Date();

    return {
      year: initial.getFullYear(),
      month: initial.getMonth(),
    };
  });

  const [position, setPosition] = useState(null);

  const today = new Date();
  const todayString = dateToString(today);
  const selectedDate = parseDate(value);
  const selectedString = selectedDate ? dateToString(selectedDate) : "";

  const monthDate = new Date(view.year, view.month, 1);

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(monthDate);

  const firstDayOffset = (monthDate.getDay() + 6) % 7;
  const daysInMonth = new Date(
    view.year,
    view.month + 1,
    0
  ).getDate();

  const calendarDays = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();

    const width = Math.min(320, window.innerWidth - 24);
    const estimatedHeight = 375;

    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - width - 12)
    );

    const spaceBelow = window.innerHeight - rect.bottom;
    const showAbove =
      spaceBelow < estimatedHeight && rect.top > estimatedHeight;

    const top = showAbove
      ? Math.max(12, rect.top - estimatedHeight - 8)
      : Math.min(
          rect.bottom + 8,
          window.innerHeight - estimatedHeight - 12
        );

    setPosition({ top, left, width });
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        calendarRef.current?.contains(event.target)
      ) {
        return;
      }

      setIsOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const openCalendar = () => {
    const current = parseDate(value) || new Date();

    setView({
      year: current.getFullYear(),
      month: current.getMonth(),
    });

    setPosition(null);
    setIsOpen((previous) => !previous);
  };

  const changeMonth = (direction) => {
    const next = new Date(
      view.year,
      view.month + direction,
      1
    );

    setView({
      year: next.getFullYear(),
      month: next.getMonth(),
    });
  };

  const selectDate = (day) => {
    const selected = new Date(view.year, view.month, day);

    // Preserve the existing event-based onChange API.
    onChange({
      target: {
        value: dateToString(selected),
      },
    });

    setIsOpen(false);
  };

  const selectToday = () => {
    onChange({
      target: {
        value: todayString,
      },
    });

    setView({
      year: today.getFullYear(),
      month: today.getMonth(),
    });

    setIsOpen(false);
  };

  const clearDate = () => {
    onChange({
      target: {
        value: "",
      },
    });

    setIsOpen(false);
  };

  return (
    <>
      <div className="relative min-w-0">
        <div
          className={`flex h-11 min-w-0 items-center gap-2.5 rounded-full bg-[#f1f2f5] px-4 ${softFocus} ${
            isOpen ? "bg-white shadow-[0_0_0_3px_rgba(206,38,56,0.14)]" : ""
          }`}
        >
          <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
            {label}
          </span>

          <button
            ref={triggerRef}
            id={id}
            type="button"
            onClick={openCalendar}
            aria-label={`${label} date`}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            className="flex h-full min-w-0 flex-1 items-center gap-2 text-left outline-none"
          >
            <CalendarDays
              size={15}
              className="shrink-0 text-[#8a909b]"
            />

            <span
              className={`min-w-0 flex-1 truncate text-[13px] font-bold ${
                value ? "text-[#252a32]" : "text-[#a3a9b4]"
              }`}
            >
              {value ? formatDisplayDate(value) : "Select date"}
            </span>

            <ChevronDown
              size={15}
              className={`shrink-0 text-[#8a909b] transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={calendarRef}
            role="dialog"
            aria-label={`Choose ${label.toLowerCase()} date`}
            className="fixed z-[9999] overflow-hidden rounded-2xl border border-[#e8eaf0] bg-white p-4 shadow-[0_20px_65px_rgba(18,22,31,0.18)]"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
            }}
          >
            {/* Calendar header */}
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#a3a9b4]">
                  Select {label} date
                </p>

                <h3 className="mt-1 text-[19px] font-extrabold text-[#16181d]">
                  {monthLabel}
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="grid h-9 w-9 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition hover:bg-[#e7e9ed] hover:text-[#16181d]"
                >
                  <ChevronLeft size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="grid h-9 w-9 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition hover:bg-[#e7e9ed] hover:text-[#16181d]"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            {/* Weekdays */}
            <div className="mb-2 grid grid-cols-7 text-center">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                (day) => (
                  <span
                    key={day}
                    className="py-2 text-[10px] font-bold uppercase tracking-wide text-[#a3a9b4]"
                  >
                    {day}
                  </span>
                )
              )}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-y-1">
              {calendarDays.map((day, index) => {
                if (!day) {
                  return <span key={`empty-${index}`} />;
                }

                const date = new Date(view.year, view.month, day);
                const dateString = dateToString(date);

                const isSelected = dateString === selectedString;
                const isToday = dateString === todayString;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => selectDate(day)}
                    aria-pressed={isSelected}
                    aria-label={date.toDateString()}
                    className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full text-[12.5px] font-bold transition ${
                      isSelected
                        ? "bg-[#ce2638] text-white shadow-[0_4px_12px_rgba(206,38,56,0.3)]"
                        : isToday
                          ? "bg-[#fff0f2] text-[#ce2638]"
                          : "text-[#343943] hover:bg-[#f1f2f5]"
                    }`}
                  >
                    {day}

                    {isToday && !isSelected && (
                      <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#ce2638]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-4 flex items-center justify-between border-t border-[#eceef1] pt-3">
              <button
                type="button"
                onClick={clearDate}
                disabled={!value}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11.5px] font-bold text-[#8a909b] transition hover:bg-[#f4f5f7] hover:text-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X size={13} />
                Clear
              </button>

              <button
                type="button"
                onClick={selectToday}
                className="rounded-full bg-[#16181d] px-4 py-2 text-[11.5px] font-bold text-white transition hover:bg-[#2a2e37]"
              >
                Today
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export default function ActivityFilters({
  draft,
  onChange,
  onApply,
  onClear,
  hasActiveFilters,
  canClear,
}) {
  return (
    <form
      onSubmit={onApply}
      className="flex flex-col gap-4 border-b border-[#eceef1] p-5 sm:p-6"
    >
      {/* Search */}
      <div
        className={`flex h-11 min-w-0 items-center gap-3 rounded-full bg-[#f1f2f5] pl-4 pr-4 text-[#8a909b] ${softFocus} focus-within:text-[#ce2638]`}
      >
        <Search size={17} className="shrink-0" aria-hidden="true" />

        <input
          id="activity-search"
          type="search"
          value={draft.search}
          onChange={(event) => onChange("search", event.target.value)}
          placeholder="Search action, user, email or IP address"
          aria-label="Search activity"
          className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {/* Filters */}
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <PillInput
          id="activity-action"
          label="Action"
          placeholder="e.g. article.create"
          value={draft.action}
          onChange={(event) => onChange("action", event.target.value)}
        />

        <PillInput
          id="activity-entity"
          label="Entity"
          placeholder="e.g. article"
          value={draft.entity_type}
          onChange={(event) => onChange("entity_type", event.target.value)}
        />

        <PillInput
          id="activity-user-id"
          label="User ID"
          type="number"
          min="1"
          placeholder="Enter user ID"
          value={draft.user_id}
          onChange={(event) => onChange("user_id", event.target.value)}
        />

        <CalendarPicker
          id="activity-date-from"
          label="From"
          value={draft.date_from}
          onChange={(event) => onChange("date_from", event.target.value)}
        />

        <CalendarPicker
          id="activity-date-to"
          label="To"
          value={draft.date_to}
          onChange={(event) => onChange("date_to", event.target.value)}
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="h-11 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] focus-visible:ring-offset-2"
        >
          Apply filters
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!canClear}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <RotateCcw size={14} />
          Clear filters
        </button>

        {hasActiveFilters && (
          <span className="rounded-full bg-[#fff0f2] px-3.5 py-1.5 text-[12px] font-bold text-[#ce2638]">
            Filters applied
          </span>
        )}
      </div>
    </form>
  );
}
