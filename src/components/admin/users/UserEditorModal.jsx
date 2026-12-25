import { useEffect, useState, useRef } from "react";
import toast from "react-hot-toast";
import { createPortal } from "react-dom";

import { X, LoaderCircle, ChevronDown, Check } from "lucide-react";

import PasswordField from "./PasswordField";

import {
    EMPTY_FORM,
    KNOWN_ROLES,
    formatRole,
    getErrorMessage,
    getUserRole,
} from "./userHelpers";

import {
    headingFont,
    labelClass,
    hintClass,
    inputClass,
    textareaClass,
    selectClass,
} from "../articles/articleEditorStyles";

import {
    createUser,
    updateUser,
    updateUserRole,
} from "../../../services/admin/userService";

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

function RoleSelect({ id, value, onChange, roles, required }) {
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState(null);

    const triggerRef = useRef(null);
    const menuRef = useRef(null);

    const selectedRole = roles.find((role) => role === value) || roles[0];

    const updatePosition = () => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const margin = 12;
        const width = Math.min(rect.width, window.innerWidth - margin * 2);

        const spaceBelow = window.innerHeight - rect.bottom - margin;
        const spaceAbove = rect.top - margin;

        const estimatedHeight = Math.min(260, roles.length * 44 + 48);
        const openAbove =
            spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

        const availableSpace = openAbove ? spaceAbove : spaceBelow;

        setPosition({
            left: Math.max(
                margin,
                Math.min(rect.left, window.innerWidth - width - margin)
            ),
            width,
            maxHeight: Math.max(120, Math.min(260, availableSpace)),
            top: openAbove ? undefined : rect.bottom + 8,
            bottom: openAbove
                ? window.innerHeight - rect.top + 8
                : undefined,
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

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [isOpen]);

    const handleSelect = (role) => {
        onChange(role);
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    return (
        <>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-required={required}
                onClick={() => setIsOpen((current) => !current)}
                className={`${selectClass} flex w-full items-center justify-between gap-3 text-left`}
            >
                <span className="truncate">
                    {selectedRole ? formatRole(selectedRole) : "Select role"}
                </span>

                <ChevronDown
                    size={16}
                    className={`shrink-0 text-[#8a909b] transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                        }`}
                />
            </button>

            {isOpen &&
                position &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="listbox"
                        aria-label="Select user role"
                        className="fixed z-[9999] overflow-y-auto rounded-2xl border border-[#eceef1] bg-white p-2 shadow-[0_14px_40px_rgba(20,25,35,0.16)]"
                        style={{
                            left: position.left,
                            width: position.width,
                            maxHeight: position.maxHeight,
                            top: position.top,
                            bottom: position.bottom,
                        }}
                    >
                        <div className="px-3 pb-2 pt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#a0a6b0]">
                            Choose user role
                        </div>

                        <div className="space-y-1">
                            {roles.map((role) => {
                                const active = role === value;

                                return (
                                    <button
                                        key={role}
                                        type="button"
                                        role="option"
                                        aria-selected={active}
                                        onClick={() => handleSelect(role)}
                                        className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 ${active
                                            ? "bg-[#fff0f2] text-[#ce2638]"
                                            : "text-[#424955] hover:bg-[#f5f6f8]"
                                            }`}
                                    >
                                        <span
                                            className={`text-[13px] ${active ? "font-bold" : "font-semibold"
                                                }`}
                                        >
                                            {formatRole(role)}
                                        </span>

                                        <span
                                            className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${active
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

export default function UserEditorModal({
    user,
    isSuperAdmin,
    currentUserId,
    onClose,
    onSaved,
}) {
    const isEditing = Boolean(user?.id);
    const isSelf = Number(currentUserId) === Number(user?.id);

    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (user) {
            setForm({
                name: user.name || "",
                email: user.email || "",
                password: "",
                designation: user.designation || "",
                bio: user.bio || "",
                role: getUserRole(user) || "reporter",
            });
        } else {
            setForm({
                ...EMPTY_FORM,
                role: "reporter",
            });
        }
    }, [user, isSuperAdmin]);

    // Esc closes the editor, unless it is saving
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !saving) onClose();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [saving, onClose]);

    const updateField = (field, value) => {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    };

    const availableRoles = isSuperAdmin ? KNOWN_ROLES : ["reporter", "editor"];

    const handleSubmit = async (event) => {
        event.preventDefault();

        const name = form.name.trim();
        const email = form.email.trim().toLowerCase();
        const designation = form.designation.trim();
        const bio = form.bio.trim();

        if (!name || name.length > 120) {
            return toast.error("Name is required and must not exceed 120 characters.");
        }

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return toast.error("Enter a valid email address.");
        }

        if (email.length > 190) {
            return toast.error("Email address is too long.");
        }

        if (designation.length > 120) {
            return toast.error("Designation must not exceed 120 characters.");
        }

        if (!isEditing && form.password.length < 12) {
            return toast.error("Password must contain at least 12 characters.");
        }

        if (!form.role) {
            return toast.error("Please select a user role.");
        }

        const payload = {
            name,
            email,
            designation,
            bio,
        };

        setSaving(true);

        try {
            if (!isEditing) {
                await createUser({
                    ...payload,
                    password: form.password,
                    role: form.role,
                });

                toast.success("User created successfully.");
            } else {
                await updateUser(user.id, payload);

                const previousRole = getUserRole(user);

                if (isSuperAdmin && !isSelf && previousRole !== form.role) {
                    await updateUserRole(user.id, form.role);
                }

                toast.success("User profile updated successfully.");
            }

            await onSaved?.();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const selectedRole = getUserRole(user);

    const roleOptions = [
        ...new Set([...(selectedRole ? [selectedRole] : []), ...availableRoles]),
    ];

    return (
        <div
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !saving) onClose();
            }}
            className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
        >
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="users-editor-title"
                className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
            >
                <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
                    <div>
                        <h2
                            id="users-editor-title"
                            className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
                        >
                            {isEditing ? "Edit user" : "Create new user"}
                        </h2>

                        <p className="mt-2 text-[13px] text-[#7d8491]">
                            {isEditing
                                ? `Manage account #${user.id}`
                                : "Add a new member to your newsroom."}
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

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                    <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
                        {/* ACCOUNT */}
                        <div className="flex flex-col gap-5">
                            <div>
                                <h3
                                    className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                                >
                                    Account information
                                </h3>

                                <p className="mt-2 text-[13px] text-[#7d8491]">
                                    Basic login and personal information.
                                </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="Full name" htmlFor="user-name" required>
                                    <input
                                        id="user-name"
                                        type="text"
                                        maxLength={120}
                                        value={form.name}
                                        onChange={(event) => updateField("name", event.target.value)}
                                        placeholder="Enter full name"
                                        required
                                        autoFocus
                                        className={inputClass}
                                    />
                                </Field>

                                <Field label="Email address" htmlFor="user-email" required>
                                    <input
                                        id="user-email"
                                        type="email"
                                        maxLength={190}
                                        value={form.email}
                                        onChange={(event) => updateField("email", event.target.value)}
                                        placeholder="name@example.com"
                                        required
                                        className={inputClass}
                                    />
                                </Field>

                                {!isEditing && (
                                    <Field
                                        label="Initial password"
                                        htmlFor="user-password"
                                        required
                                        className="sm:col-span-2"
                                        hint={`${form.password.length}/12 characters minimum`}
                                    >
                                        <PasswordField
                                            id="user-password"
                                            value={form.password}
                                            onChange={(event) =>
                                                updateField("password", event.target.value)
                                            }
                                            placeholder="Minimum 12 characters"
                                            minLength={12}
                                            required
                                        />
                                    </Field>
                                )}
                            </div>
                        </div>

                        {/* PROFESSIONAL */}
                        <div className="flex flex-col gap-5">
                            <div>
                                <h3
                                    className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                                >
                                    Professional information
                                </h3>

                                <p className="mt-2 text-[13px] text-[#7d8491]">
                                    Newsroom designation and biography.
                                </p>
                            </div>

                            <Field label="Designation" htmlFor="user-designation">
                                <input
                                    id="user-designation"
                                    type="text"
                                    maxLength={120}
                                    value={form.designation}
                                    onChange={(event) =>
                                        updateField("designation", event.target.value)
                                    }
                                    placeholder="e.g. Senior Reporter, Editor"
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Biography" htmlFor="user-bio">
                                <textarea
                                    id="user-bio"
                                    rows={4}
                                    value={form.bio}
                                    onChange={(event) => updateField("bio", event.target.value)}
                                    placeholder="Short professional biography"
                                    className={textareaClass}
                                />
                            </Field>
                        </div>

                        {/* ROLE: create */}
                        {!isEditing && (
                            <div className="flex flex-col gap-5">
                                <div>
                                    <h3
                                        className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                                    >
                                        Account role
                                    </h3>

                                    <p className="mt-2 text-[13px] text-[#7d8491]">
                                        Choose the role for the new account.
                                    </p>
                                </div>

                                <Field
                                    label="User role"
                                    htmlFor="user-role"
                                    required
                                    hint={
                                        !isSuperAdmin
                                            ? "Administrators can create Editors and Reporters only."
                                            : undefined
                                    }
                                >
                                    <RoleSelect
                                        id="user-role"
                                        value={form.role}
                                        onChange={(value) => updateField("role", value)}
                                        roles={availableRoles}
                                        required
                                    />
                                </Field>
                            </div>
                        )}

                        {/* ROLE: edit */}
                        {isEditing && isSuperAdmin && !isSelf && (
                            <div className="flex flex-col gap-5">
                                <div>
                                    <h3
                                        className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                                    >
                                        Account role
                                    </h3>

                                    <p className="mt-2 text-[13px] text-[#7d8491]">
                                        Role changes are restricted to Super Administrators.
                                    </p>
                                </div>

                                <Field label="User role" htmlFor="user-role-edit">
                                    <RoleSelect
                                        id="user-role-edit"
                                        value={form.role}
                                        onChange={(value) => updateField("role", value)}
                                        roles={roleOptions}
                                    />
                                </Field>
                            </div>
                        )}

                        {isEditing && isSelf && (
                            <div className="rounded-2xl bg-[#f7f8fa] px-5 py-4 text-[13px] leading-relaxed text-[#626a76]">
                                You cannot change your own role through this form. Your profile
                                information can still be updated.
                            </div>
                        )}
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
                            disabled={saving}
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving && <LoaderCircle size={16} className="animate-spin" />}
                            {saving ? "Saving…" : isEditing ? "Save changes" : "Create user"}
                        </button>
                    </footer>
                </form>
            </section>
        </div>
    );
}