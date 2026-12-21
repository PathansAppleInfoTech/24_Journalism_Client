import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
    getAdminSettings,
    bulkUpdateSiteSettings,
    deleteSiteSetting,
} from "../../services/settingsService";

import "./Settings.css";

const DEFAULT_GROUPS = [
    "general",
    "branding",
    "contact",
    "social",
    "seo",
    "homepage",
    "footer",
];

const PRIVATE_KEY_PATTERN =
    /(password|secret|token|api[_-]?key|private|credential|smtp|access[_-]?key)/i;

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

// Decode JSON values returned by the database.
const parseSettingValue = (value) => {
    if (typeof value !== "string") return value;

    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
};

const formatLabel = (value) =>
    String(value || "")
        .replace(/[._-]+/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .map((word) =>
            word.charAt(0).toUpperCase() + word.slice(1)
        )
        .join(" ");

const isSameValue = (a, b) =>
    JSON.stringify(a) === JSON.stringify(b);

const getSettingType = (value) => {
    if (typeof value === "boolean") return "boolean";
    if (typeof value === "number") return "number";

    if (value !== null && typeof value === "object") {
        return "json";
    }

    return "string";
};

const getSettingDisplayValue = (value) => {
    if (value === null) return "null";
    if (value === undefined) return "";

    if (typeof value === "object") {
        return JSON.stringify(value, null, 2);
    }

    return String(value);
};

const getValueFromDraft = (setting, draft) => {
    const type = getSettingType(setting.value);

    if (type === "boolean") {
        return Boolean(draft);
    }

    if (type === "number") {
        if (String(draft).trim() === "") return null;

        const value = Number(draft);

        if (!Number.isFinite(value)) {
            throw new Error(
                `Invalid number for ${setting.key}.`
            );
        }

        return value;
    }

    if (type === "json") {
        try {
            return JSON.parse(draft);
        } catch {
            throw new Error(
                `Invalid JSON format for ${setting.key}.`
            );
        }
    }

    return String(draft);
};

const getGroupIcon = (group) => {
    const icons = {
        general: "⚙",
        branding: "◇",
        contact: "✉",
        social: "◎",
        seo: "⌕",
        homepage: "▦",
        footer: "▤",
    };

    return icons[group] || "▣";
};

/* =========================================================
   SETTING EDITOR
========================================================= */

function SettingEditor({
    setting,
    draft,
    dirty,
    onChange,
    onDelete,
    deleting,
}) {
    const type = getSettingType(setting.value);

    const [revealed, setRevealed] = useState(false);

    const sensitive = PRIVATE_KEY_PATTERN.test(setting.key);

    const currentValue = draft !== undefined
        ? draft
        : getSettingDisplayValue(setting.value);

    const longText =
        type === "string" &&
        (
            String(currentValue).length > 150 ||
            String(currentValue).includes("\n") ||
            /description|content|html|script|code|custom_css|custom_js/i.test(
                setting.key
            )
        );

    return (
        <article className="settings-item">

            <div className="settings-item-header">
                <div className="settings-item-title">
                    <h3>{formatLabel(setting.key)}</h3>

                    <code>{setting.key}</code>
                </div>

                <div className="settings-item-tools">
                    {dirty && (
                        <span className="settings-dirty-badge">
                            Modified
                        </span>
                    )}

                    <span className="settings-type-badge">
                        {type === "json" ? "JSON" : type}
                    </span>

                    <button
                        type="button"
                        className="settings-delete-button"
                        onClick={() => onDelete(setting)}
                        disabled={deleting}
                        title="Delete setting"
                        aria-label={`Delete ${setting.key}`}
                    >
                        {deleting ? "..." : "×"}
                    </button>
                </div>
            </div>

            <div className="settings-editor-control">

                {type === "boolean" ? (
                    <label className="settings-toggle-row">
                        <span>
                            <strong>
                                {currentValue ? "Enabled" : "Disabled"}
                            </strong>
                            <small>
                                Toggle this setting on or off.
                            </small>
                        </span>

                        <input
                            type="checkbox"
                            checked={Boolean(currentValue)}
                            onChange={(event) =>
                                onChange(setting, event.target.checked)
                            }
                        />
                    </label>
                ) : (
                    <div className="settings-value-wrapper">

                        {type === "json" || longText ? (
                            <textarea
                                className="settings-value-textarea"
                                value={currentValue}
                                spellCheck={false}
                                rows={type === "json" ? 7 : 4}
                                onChange={(event) =>
                                    onChange(setting, event.target.value)
                                }
                                placeholder="Enter setting value..."
                            />
                        ) : (
                            <input
                                className="settings-value-input"
                                type={
                                    sensitive && !revealed
                                        ? "password"
                                        : type === "number"
                                            ? "number"
                                            : "text"
                                }
                                step={type === "number" ? "any" : undefined}
                                value={currentValue}
                                onChange={(event) =>
                                    onChange(
                                        setting,
                                        event.target.value
                                    )
                                }
                                placeholder="Enter setting value..."
                            />
                        )}

                        {sensitive && (
                            <button
                                type="button"
                                className="settings-reveal-button"
                                onClick={() =>
                                    setRevealed((value) => !value)
                                }
                            >
                                {revealed ? "Hide value" : "Show value"}
                            </button>
                        )}

                        {type === "json" && (
                            <small className="settings-field-hint">
                                Enter valid JSON. Strings must be quoted,
                                and objects and arrays must use valid JSON syntax.
                            </small>
                        )}
                    </div>
                )}

            </div>

            {setting.updated_at && (
                <div className="settings-item-footer">
                    Last updated:{" "}
                    {new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                    }).format(new Date(setting.updated_at))}
                </div>
            )}

        </article>
    );
}

/* =========================================================
   ADD SETTING FORM
========================================================= */

function AddSettingPanel({
    groups,
    selectedGroup,
    existingKeys,
    onClose,
    onAdd,
    saving,
}) {
    const [key, setKey] = useState("");
    const [group, setGroup] = useState(selectedGroup || "general");
    const [type, setType] = useState("string");
    const [value, setValue] = useState("");

    const handleSubmit = (event) => {
        event.preventDefault();

        const cleanKey = key.trim().toLowerCase();

        if (!/^[a-z][a-z0-9_.-]{0,79}$/.test(cleanKey)) {
            return toast.error(
                "Use a valid setting key: letters, numbers, dots, hyphens or underscores."
            );
        }

        if (existingKeys.has(cleanKey)) {
            return toast.error(
                "A setting with this key already exists."
            );
        }

        let parsedValue;

        if (type === "boolean") {
            parsedValue = value === "true";
        } else if (type === "number") {
            if (!value.trim() || !Number.isFinite(Number(value))) {
                return toast.error("Enter a valid number.");
            }

            parsedValue = Number(value);
        } else if (type === "json") {
            try {
                parsedValue = JSON.parse(value);
            } catch {
                return toast.error("Enter valid JSON.");
            }
        } else {
            parsedValue = value;
        }

        onAdd({
            key: cleanKey,
            group,
            value: parsedValue,
        });
    };

    return (
        <div
            className="settings-add-overlay"
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !saving
                ) {
                    onClose();
                }
            }}
        >
            <section className="settings-add-modal">

                <header className="settings-modal-header">
                    <div>
                        <span className="settings-eyebrow">
                            CUSTOM CONFIGURATION
                        </span>

                        <h2>Add New Setting</h2>

                        <p>
                            Create a new website configuration value.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="settings-close-button"
                        onClick={onClose}
                        disabled={saving}
                    >
                        ×
                    </button>
                </header>

                <form onSubmit={handleSubmit}>
                    <div className="settings-add-body">

                        <div className="settings-form-field">
                            <label htmlFor="setting-key">
                                Setting Key <b>*</b>
                            </label>

                            <input
                                id="setting-key"
                                value={key}
                                onChange={(event) =>
                                    setKey(event.target.value)
                                }
                                placeholder="e.g. site_name"
                                maxLength={80}
                                required
                            />

                            <small>
                                Use lowercase letters, numbers, dots,
                                hyphens and underscores.
                            </small>
                        </div>

                        <div className="settings-form-field">
                            <label htmlFor="setting-group">
                                Settings Group <b>*</b>
                            </label>

                            <select
                                id="setting-group"
                                value={group}
                                onChange={(event) =>
                                    setGroup(event.target.value)
                                }
                            >
                                {groups.map((item) => (
                                    <option key={item} value={item}>
                                        {formatLabel(item)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="settings-form-field">
                            <label htmlFor="setting-type">
                                Value Type
                            </label>

                            <select
                                id="setting-type"
                                value={type}
                                onChange={(event) => {
                                    setType(event.target.value);
                                    setValue("");
                                }}
                            >
                                <option value="string">Text</option>
                                <option value="number">Number</option>
                                <option value="boolean">Boolean</option>
                                <option value="json">JSON / Object / Array</option>
                            </select>
                        </div>

                        <div className="settings-form-field">
                            <label>
                                Setting Value <b>*</b>
                            </label>

                            {type === "boolean" ? (
                                <select
                                    value={value}
                                    onChange={(event) =>
                                        setValue(event.target.value)
                                    }
                                    required
                                >
                                    <option value="">Choose value</option>
                                    <option value="true">True / Enabled</option>
                                    <option value="false">False / Disabled</option>
                                </select>
                            ) : type === "json" ? (
                                <textarea
                                    rows={6}
                                    value={value}
                                    onChange={(event) =>
                                        setValue(event.target.value)
                                    }
                                    placeholder={'{"example": true}'}
                                    spellCheck={false}
                                    required
                                />
                            ) : (
                                <input
                                    type={
                                        type === "number"
                                            ? "number"
                                            : "text"
                                    }
                                    step={type === "number" ? "any" : undefined}
                                    value={value}
                                    onChange={(event) =>
                                        setValue(event.target.value)
                                    }
                                    placeholder="Enter value..."
                                    required
                                />
                            )}
                        </div>

                    </div>

                    <footer className="settings-modal-footer">
                        <button
                            type="button"
                            className="settings-secondary-button"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="settings-primary-button"
                            disabled={saving}
                        >
                            {saving ? "Adding..." : "Add Setting"}
                        </button>
                    </footer>
                </form>

            </section>
        </div>
    );
}

/* =========================================================
   MAIN SETTINGS PAGE
========================================================= */

export default function Settings() {
    const [settings, setSettings] = useState([]);
    const [drafts, setDrafts] = useState({});
    const [dirtyKeys, setDirtyKeys] = useState(() => new Set());

    const [groups, setGroups] = useState(DEFAULT_GROUPS);
    const [selectedGroup, setSelectedGroup] = useState("general");
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [deletingKey, setDeletingKey] = useState(null);

    const [addModalOpen, setAddModalOpen] = useState(false);

    // Load settings
    useEffect(() => {
        let active = true;

        const loadSettings = async () => {
            setLoading(true);

            try {
                const response = await getAdminSettings();

                if (!active) return;

                const rows = Array.isArray(response?.data?.settings)
                    ? response.data.settings
                    : [];

                const normalized = rows.map((setting) => ({
                    ...setting,
                    key: String(setting.key),
                    group: String(setting.group || "general"),
                    value: parseSettingValue(setting.value),
                }));

                const serverGroups = Object.keys(
                    response?.data?.groups || {}
                );

                const discoveredGroups = [
                    ...new Set([
                        ...DEFAULT_GROUPS,
                        ...serverGroups,
                        ...normalized.map((setting) => setting.group),
                    ]),
                ].sort((a, b) => {
                    const ai = DEFAULT_GROUPS.indexOf(a);
                    const bi = DEFAULT_GROUPS.indexOf(b);

                    if (ai !== -1 && bi !== -1) return ai - bi;
                    if (ai !== -1) return -1;
                    if (bi !== -1) return 1;

                    return a.localeCompare(b);
                });

                setSettings(normalized);
                setGroups(discoveredGroups);
                setDrafts({});
                setDirtyKeys(new Set());
            } catch (error) {
                if (!active) return;

                toast.error(getErrorMessage(error));
                setSettings([]);
            } finally {
                if (active) setLoading(false);
            }
        };

        loadSettings();

        return () => {
            active = false;
        };
    }, [refreshKey]);

    // Current group settings
    const groupSettings = useMemo(
        () =>
            settings.filter(
                (setting) => setting.group === selectedGroup
            ),
        [settings, selectedGroup]
    );

    // Search group settings
    const filteredSettings = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return groupSettings;

        return groupSettings.filter((setting) =>
            [
                setting.key,
                formatLabel(setting.key),
                setting.group,
                getSettingDisplayValue(setting.value),
            ]
                .join(" ")
                .toLowerCase()
                .includes(term)
        );
    }, [groupSettings, search]);

    const dirtyCount = dirtyKeys.size;

    const existingKeys = useMemo(
        () => new Set(settings.map((setting) => setting.key)),
        [settings]
    );

    // Group counts
    const getGroupCount = (group) =>
        settings.filter(
            (setting) => setting.group === group
        ).length;

    // Update a setting draft
    const handleSettingChange = (setting, rawValue) => {
        setDrafts((current) => ({
            ...current,
            [setting.key]: rawValue,
        }));

        const type = getSettingType(setting.value);

        let isOriginal = false;

        try {
            const nextValue =
                type === "boolean"
                    ? Boolean(rawValue)
                    : getValueFromDraft(setting, rawValue);

            isOriginal = isSameValue(
                nextValue,
                setting.value
            );
        } catch {
            isOriginal = false;
        }

        setDirtyKeys((current) => {
            const next = new Set(current);

            if (isOriginal) {
                next.delete(setting.key);
            } else {
                next.add(setting.key);
            }

            return next;
        });
    };

    // Build bulk save payload
    const handleSave = async () => {
        if (!dirtyKeys.size || saving) return;

        const changedSettings = settings.filter(
            (setting) =>
                setting.group === selectedGroup &&
                dirtyKeys.has(setting.key)
        );

        if (!changedSettings.length) return;

        let payload;

        try {
            payload = changedSettings.map((setting) => ({
                key: setting.key,
                group: setting.group,
                value: getValueFromDraft(
                    setting,
                    drafts[setting.key]
                ),
            }));
        } catch (error) {
            return toast.error(error.message);
        }

        if (payload.length > 100) {
            return toast.error(
                "Save a maximum of 100 changed settings at a time."
            );
        }

        setSaving(true);

        try {
            await bulkUpdateSiteSettings(payload);

            toast.success(
                `${payload.length} setting${payload.length === 1 ? "" : "s"} saved successfully.`
            );

            setDrafts({});
            setDirtyKeys(new Set());
            setRefreshKey((value) => value + 1);
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    // Discard changes
    const handleDiscard = () => {
        if (!dirtyKeys.size || saving) return;

        const confirmed = window.confirm(
            "Discard all unsaved changes in this settings group?"
        );

        if (!confirmed) return;

        setDrafts((current) => {
            const next = { ...current };

            dirtyKeys.forEach((key) => delete next[key]);

            return next;
        });

        setDirtyKeys(new Set());
    };

    // Add a setting
    const handleAddSetting = async (newSetting) => {
        if (saving) return;

        setSaving(true);

        try {
            await bulkUpdateSiteSettings([newSetting]);

            toast.success("Setting created successfully.");

            setAddModalOpen(false);
            setSelectedGroup(newSetting.group);
            setSearch("");
            setRefreshKey((value) => value + 1);
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    // Delete a setting
    const handleDeleteSetting = async (setting) => {
        if (saving || deletingKey) return;

        const confirmed = window.confirm(
            `Permanently delete the "${setting.key}" setting?`
        );

        if (!confirmed) return;

        setDeletingKey(setting.key);

        try {
            await deleteSiteSetting(setting.key);

            toast.success("Setting deleted successfully.");

            setSettings((current) =>
                current.filter(
                    (item) => item.key !== setting.key
                )
            );

            setDrafts((current) => {
                const next = { ...current };
                delete next[setting.key];
                return next;
            });

            setDirtyKeys((current) => {
                const next = new Set(current);
                next.delete(setting.key);
                return next;
            });
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setDeletingKey(null);
        }
    };

    // Switch groups
    const handleGroupChange = (group) => {
        if (saving) return;

        const hasGroupChanges = settings.some(
            (setting) =>
                setting.group === selectedGroup &&
                dirtyKeys.has(setting.key)
        );

        if (hasGroupChanges) {
            const confirmed = window.confirm(
                "You have unsaved changes in this group. Discard them and switch?"
            );

            if (!confirmed) return;

            const groupKeys = settings
                .filter((setting) => setting.group === selectedGroup)
                .map((setting) => setting.key);

            setDrafts((current) => {
                const next = { ...current };
                groupKeys.forEach((key) => delete next[key]);
                return next;
            });

            setDirtyKeys((current) => {
                const next = new Set(current);
                groupKeys.forEach((key) => next.delete(key));
                return next;
            });
        }

        setSelectedGroup(group);
        setSearch("");
    };

    const handleRefresh = () => {
        if (dirtyCount) {
            const confirmed = window.confirm(
                "Refreshing will discard all unsaved changes. Continue?"
            );

            if (!confirmed) return;
        }

        setDrafts({});
        setDirtyKeys(new Set());
        setRefreshKey((value) => value + 1);
    };

    const selectedDirtyCount = groupSettings.filter(
        (setting) => dirtyKeys.has(setting.key)
    ).length;

    return (
        <div className="settings-page">

            {/* HEADER */}
            <div className="settings-page-header">
                <div>
                    <span className="settings-eyebrow">
                        WEBSITE CONFIGURATION
                    </span>

                    <h1>Site Settings</h1>

                    <p>
                        Manage website information, branding, SEO,
                        social links and other configurations.
                    </p>
                </div>

                <div className="settings-header-actions">

                    <button
                        type="button"
                        className="settings-refresh-button"
                        onClick={handleRefresh}
                        disabled={loading || saving}
                    >
                        ↻ Refresh
                    </button>

                    <button
                        type="button"
                        className="settings-add-button"
                        onClick={() => setAddModalOpen(true)}
                        disabled={loading || saving}
                    >
                        ＋ Add Setting
                    </button>

                </div>
            </div>

            {/* SUMMARY */}
            <div className="settings-summary-grid">

                <div className="settings-summary-card">
                    <div className="settings-summary-icon settings-icon-total">
                        ▤
                    </div>

                    <div>
                        <span>Total Settings</span>
                        <strong>
                            {settings.length.toLocaleString("en-IN")}
                        </strong>
                    </div>
                </div>

                <div className="settings-summary-card">
                    <div className="settings-summary-icon settings-icon-groups">
                        ◈
                    </div>

                    <div>
                        <span>Settings Groups</span>
                        <strong>
                            {groups.length.toLocaleString("en-IN")}
                        </strong>
                    </div>
                </div>

                <div className="settings-summary-card">
                    <div className="settings-summary-icon settings-icon-changes">
                        ✎
                    </div>

                    <div>
                        <span>Unsaved Changes</span>
                        <strong>
                            {selectedDirtyCount.toLocaleString("en-IN")}
                        </strong>
                    </div>
                </div>

            </div>

            {/* SETTINGS LAYOUT */}
            <div className="settings-layout">

                {/* GROUP SIDEBAR */}
                <aside className="settings-sidebar">

                    <div className="settings-sidebar-heading">
                        <div>
                            <h2>Configuration</h2>
                            <p>Choose a settings group.</p>
                        </div>
                    </div>

                    <div className="settings-group-list">
                        {groups.map((group) => {
                            const active = selectedGroup === group;
                            const count = getGroupCount(group);

                            return (
                                <button
                                    type="button"
                                    key={group}
                                    className={`settings-group-button ${
                                        active ? "active" : ""
                                    }`}
                                    onClick={() =>
                                        handleGroupChange(group)
                                    }
                                    disabled={saving}
                                >
                                    <span className="settings-group-icon">
                                        {getGroupIcon(group)}
                                    </span>

                                    <span className="settings-group-label">
                                        {formatLabel(group)}
                                    </span>

                                    <span className="settings-group-count">
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="settings-sidebar-note">
                        <strong>Configuration guide</strong>
                        <p>
                            Select a group, edit its values, and save
                            the changes. Changes are stored in your
                            site settings database.
                        </p>
                    </div>

                </aside>

                {/* SETTINGS PANEL */}
                <section className="settings-panel">

                    <div className="settings-panel-header">
                        <div>
                            <span className="settings-eyebrow">
                                SETTINGS GROUP
                            </span>

                            <h2>{formatLabel(selectedGroup)}</h2>

                            <p>
                                {groupSettings.length} configuration{" "}
                                {groupSettings.length === 1
                                    ? "setting"
                                    : "settings"}
                            </p>
                        </div>

                        <span className="settings-panel-icon">
                            {getGroupIcon(selectedGroup)}
                        </span>
                    </div>

                    {/* TOOLBAR */}
                    <div className="settings-toolbar">

                        <div className="settings-search">
                            <span>⌕</span>

                            <input
                                type="search"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search settings..."
                                aria-label="Search settings"
                            />

                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch("")}
                                    aria-label="Clear search"
                                >
                                    ×
                                </button>
                            )}
                        </div>

                        <span className="settings-results-count">
                            {filteredSettings.length} shown
                        </span>

                    </div>

                    {/* SETTINGS BODY */}
                    <div className="settings-body">

                        {loading ? (
                            <div className="settings-loading">
                                <span className="settings-spinner" />
                                <p>Loading site settings...</p>
                            </div>
                        ) : filteredSettings.length === 0 ? (
                            <div className="settings-empty">
                                <div className="settings-empty-icon">
                                    ⚙
                                </div>

                                <h3>
                                    {search
                                        ? "No matching settings"
                                        : "No settings in this group"}
                                </h3>

                                <p>
                                    {search
                                        ? "Try a different search term."
                                        : "Add a setting to configure this section of your website."}
                                </p>

                                {!search && (
                                    <button
                                        type="button"
                                        className="settings-empty-add"
                                        onClick={() =>
                                            setAddModalOpen(true)
                                        }
                                    >
                                        ＋ Add Setting
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="settings-items-grid">
                                {filteredSettings.map((setting) => (
                                    <SettingEditor
                                        key={setting.key}
                                        setting={setting}
                                        draft={drafts[setting.key]}
                                        dirty={dirtyKeys.has(setting.key)}
                                        onChange={handleSettingChange}
                                        onDelete={handleDeleteSetting}
                                        deleting={
                                            deletingKey === setting.key
                                        }
                                    />
                                ))}
                            </div>
                        )}

                    </div>

                    {/* SAVE FOOTER */}
                    <footer className="settings-panel-footer">

                        <div>
                            {selectedDirtyCount > 0 ? (
                                <span className="settings-unsaved-label">
                                    {selectedDirtyCount} unsaved{" "}
                                    {selectedDirtyCount === 1
                                        ? "change"
                                        : "changes"}
                                </span>
                            ) : (
                                <span className="settings-saved-label">
                                    All changes saved
                                </span>
                            )}
                        </div>

                        <div className="settings-footer-actions">

                            {selectedDirtyCount > 0 && (
                                <button
                                    type="button"
                                    className="settings-discard-button"
                                    onClick={handleDiscard}
                                    disabled={saving}
                                >
                                    Discard
                                </button>
                            )}

                            <button
                                type="button"
                                className="settings-save-button"
                                onClick={handleSave}
                                disabled={
                                    saving ||
                                    loading ||
                                    selectedDirtyCount === 0
                                }
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Changes"}
                            </button>

                        </div>

                    </footer>

                </section>

            </div>

            {/* ADD SETTING MODAL */}
            {addModalOpen && (
                <AddSettingPanel
                    groups={groups}
                    selectedGroup={selectedGroup}
                    existingKeys={existingKeys}
                    onClose={() => setAddModalOpen(false)}
                    onAdd={handleAddSetting}
                    saving={saving}
                />
            )}

        </div>
    );
}