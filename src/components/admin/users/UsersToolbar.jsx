import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  Search,
  X,
  RotateCcw,
  ChevronDown,
  Check,
} from "lucide-react";

import { ROLE_FILTERS, formatRole } from "./userHelpers";

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

// ============================================
// CUSTOM ACCOUNT DROPDOWN
// ============================================

function AccountDropdown({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const options = [
    { value: "all", label: "All accounts" },
    { value: "active", label: "Active accounts" },
    { value: "inactive", label: "Inactive accounts" },
  ];

  const selectedOption =
    options.find((option) => option.value === value) || options[0];

  const updatePosition = () => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const shouldOpenAbove =
      spaceBelow < 220 && spaceAbove > spaceBelow;

    const availableSpace = shouldOpenAbove
      ? spaceAbove - 12
      : spaceBelow - 12;

    const menuHeight = Math.min(220, Math.max(120, availableSpace));

    setPosition({
      left: rect.left,
      width: rect.width,
      maxHeight: menuHeight,
      top: shouldOpenAbove
        ? undefined
        : rect.bottom + 8,
      bottom: shouldOpenAbove
        ? window.innerHeight - rect.top + 8
        : undefined,
    });
  };

  useEffect(() => {
    if (!isOpen) return;

    updatePosition();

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

    const handleViewportChange = () => {
      updatePosition();
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen]);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      {/* DROPDOWN TRIGGER */}

      <button
        ref={triggerRef}
        id="users-status-filter"
        type="button"
        aria-label="Filter by account status"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-11 w-full min-w-0 items-center gap-2 rounded-full bg-[#f1f2f5] pl-4 pr-4 text-left outline-none ${softFocus} ${
          isOpen ? "bg-white" : ""
        }`}
      >
        <span className="shrink-0 text-[12px] font-semibold text-[#8a909b]">
          Account
        </span>

        <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#252a32]">
          {selectedOption.label}
        </span>

        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* DROPDOWN MENU */}

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label="Account status options"
            className="fixed z-[9999] overflow-y-auto rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_14px_40px_rgba(20,25,35,0.16)]"
            style={{
              left: position.left,
              width: position.width,
              top: position.top,
              bottom: position.bottom,
              maxHeight: position.maxHeight,
            }}
          >
            <div className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
              Account status
            </div>

            <div className="space-y-1">
              {options.map((option) => {
                const active = value === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => handleSelect(option.value)}
                    className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 ${
                      active
                        ? "bg-[#fff0f2] text-[#ce2638]"
                        : "text-[#424955] hover:bg-[#f5f6f8]"
                    }`}
                  >
                    <span
                      className={`text-[13px] ${
                        active ? "font-bold" : "font-semibold"
                      }`}
                    >
                      {option.label}
                    </span>

                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                        active
                          ? "bg-[#ce2638] text-white"
                          : "text-transparent group-hover:bg-[#eceef1]"
                      }`}
                    >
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
// USERS TOOLBAR
// ============================================

export default function UsersToolbar({
  searchInput,
  onSearchChange,
  roleFilter,
  onRoleChange,
  statusFilter,
  onStatusChange,
  hasActiveFilters,
  onReset,
}) {
  const roleOptions = [
    { value: "", label: "All roles" },
    ...ROLE_FILTERS.map((role) => ({
      value: role,
      label: formatRole(role),
    })),
  ];

  return (
    <div className="box-border flex w-full min-w-0 flex-col gap-5 border-b border-[#eceef1] p-4 sm:p-6">

      {/* ROLE FILTERS */}

      <div
        role="group"
        aria-label="Filter by role"
        className="-mx-1 flex min-w-0 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {roleOptions.map((option) => {
          const active = roleFilter === option.value;

          return (
            <button
              key={option.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onRoleChange(option.value)}
              className={`h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] ${
                active
                  ? "bg-[#16181d] text-white"
                  : "bg-[#f1f2f5] text-[#626a76] hover:bg-[#e7e9ed]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* SEARCH AND ACCOUNT FILTER */}

      <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_240px_auto] lg:items-center">

        {/* SEARCH FIELD */}

        <div
          className={`box-border flex h-12 w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-full bg-[#f1f2f5] px-3.5 text-[#8a909b] transition-all duration-200 focus-within:bg-white focus-within:text-[#ce2638] focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)] sm:col-span-2 sm:gap-3 sm:pl-4 sm:pr-2 lg:col-span-1`}
        >
          <Search
            size={18}
            className="shrink-0"
            aria-hidden="true"
          />

          <input
            type="search"
            value={searchInput}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, email or designation"
            aria-label="Search users"
            className="h-full w-0 min-w-0 flex-1 appearance-none bg-transparent text-[13px] font-semibold text-[#16181d] outline-none placeholder:font-medium placeholder:text-[#a3a9b4] sm:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
          />

          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              title="Clear search"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8a909b] transition-colors hover:bg-[#e7e9ed] hover:text-[#16181d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* ACCOUNT DROPDOWN */}

        <div className="w-full min-w-0">
          <AccountDropdown
            value={statusFilter}
            onChange={onStatusChange}
          />
        </div>

        {/* CLEAR FILTERS */}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#ce2638] transition-colors hover:bg-[#fff0f2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] sm:col-span-2 sm:w-fit sm:justify-self-end lg:col-span-1"
          >
            <RotateCcw size={14} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}