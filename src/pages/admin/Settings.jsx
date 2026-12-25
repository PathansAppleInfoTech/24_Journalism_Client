import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { Plus, RefreshCw, Search, X } from "lucide-react";

import SettingsGroupList from "../../components/admin/settings/SettingsGroupList";
import SettingCard from "../../components/admin/settings/SettingCard";
import AddSettingModal from "../../components/admin/settings/AddSettingModal";
import SettingsSaveBar from "../../components/admin/settings/SettingsSaveBar";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  DEFAULT_GROUPS,
  formatLabel,
  getErrorMessage,
  getGroupIcon,
  getSettingDisplayValue,
  getSettingType,
  getValueFromDraft,
  isSameValue,
  parseSettingValue,
} from "../../components/admin/settings/settingsHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import {
  getAdminSettings,
  bulkUpdateSiteSettings,
  deleteSiteSetting,
} from "../../services/admin/settingsService";

const softFocus =
  "transition focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(206,38,56,0.14),0_8px_24px_rgba(18,22,31,0.08)]";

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
  const [dialog, setDialog] = useState(null);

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

        const serverGroups = Object.keys(response?.data?.groups || {});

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

  const groupSettings = useMemo(
    () => settings.filter((setting) => setting.group === selectedGroup),
    [settings, selectedGroup]
  );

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

  const groupCounts = useMemo(() => {
    const counts = {};

    settings.forEach((setting) => {
      counts[setting.group] = (counts[setting.group] || 0) + 1;
    });

    return counts;
  }, [settings]);

  const selectedDirtyCount = groupSettings.filter((setting) =>
    dirtyKeys.has(setting.key)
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
        type === "boolean" ? Boolean(rawValue) : getValueFromDraft(setting, rawValue);

      isOriginal = isSameValue(nextValue, setting.value);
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
  const runSave = async () => {
    setDialog(null);

    if (!dirtyKeys.size || saving) return;

    const changedSettings = settings.filter(
      (setting) => setting.group === selectedGroup && dirtyKeys.has(setting.key)
    );

    if (!changedSettings.length) return;

    let payload;

    try {
      payload = changedSettings.map((setting) => ({
        key: setting.key,
        group: setting.group,
        value: getValueFromDraft(setting, drafts[setting.key]),
      }));
    } catch (error) {
      return toast.error(error.message);
    }

    if (payload.length > 100) {
      return toast.error("Save a maximum of 100 changed settings at a time.");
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

  const handleSave = () => {
    if (!selectedDirtyCount || saving) return;

    setDialog({
      title: `Save ${selectedDirtyCount} ${selectedDirtyCount === 1 ? "change" : "changes"}?`,
      message: `The updated values in the ${formatLabel(selectedGroup)} group will go live on the website.`,
      confirmLabel: "Save changes",
      tone: "brand",
      onConfirm: runSave,
    });
  };

  // Discard changes in the current group
  const discardGroupChanges = (group) => {
    const groupKeys = settings
      .filter((setting) => setting.group === group)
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
  };

  const handleDiscard = () => {
    if (!selectedDirtyCount || saving) return;

    setDialog({
      title: "Discard unsaved changes?",
      message: "All unsaved changes in this settings group will be lost.",
      confirmLabel: "Discard changes",
      tone: "ink",
      onConfirm: () => {
        setDialog(null);
        discardGroupChanges(selectedGroup);
      },
    });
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
  const runDelete = async (setting) => {
    setDialog(null);
    setDeletingKey(setting.key);

    try {
      await deleteSiteSetting(setting.key);

      toast.success("Setting deleted successfully.");

      setSettings((current) =>
        current.filter((item) => item.key !== setting.key)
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

  const handleDeleteSetting = (setting) => {
    if (saving || deletingKey) return;

    setDialog({
      title: `Delete “${setting.key}”?`,
      message: "This setting will be permanently removed. This can’t be undone.",
      confirmLabel: "Delete setting",
      tone: "brand",
      onConfirm: () => runDelete(setting),
    });
  };

  // Switch groups
  const switchGroup = (group) => {
    setSelectedGroup(group);
    setSearch("");
  };

  const handleGroupChange = (group) => {
    if (saving || group === selectedGroup) return;

    if (selectedDirtyCount > 0) {
      setDialog({
        title: "Discard unsaved changes?",
        message: "You have unsaved changes in this group. Switching will discard them.",
        confirmLabel: "Discard and switch",
        tone: "ink",
        onConfirm: () => {
          setDialog(null);
          discardGroupChanges(selectedGroup);
          switchGroup(group);
        },
      });

      return;
    }

    switchGroup(group);
  };

  const runRefresh = () => {
    setDialog(null);
    setDrafts({});
    setDirtyKeys(new Set());
    setRefreshKey((value) => value + 1);
  };

  const handleRefresh = () => {
    if (dirtyCount) {
      setDialog({
        title: "Refresh and discard changes?",
        message: "Refreshing will discard all unsaved changes.",
        confirmLabel: "Refresh",
        tone: "ink",
        onConfirm: runRefresh,
      });

      return;
    }

    runRefresh();
  };

  const GroupIcon = getGroupIcon(selectedGroup);

  const summary =
    loading && !settings.length
      ? "Loading site settings…"
      : `${settings.length.toLocaleString("en-IN")} ${
          settings.length === 1 ? "setting" : "settings"
        } in ${groups.length} ${groups.length === 1 ? "group" : "groups"}.`;

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Site Settings
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            {summary} Manage website information, branding, SEO, social links
            and other configuration.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || saving}
            aria-label="Refresh settings"
            title="Refresh settings"
            className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            disabled={loading || saving}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus size={17} strokeWidth={2.4} />
            Add setting
          </button>
        </div>
      </div>

      {/* GROUPS AND SETTINGS */}

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <SettingsGroupList
          groups={groups}
          selectedGroup={selectedGroup}
          counts={groupCounts}
          loading={loading}
          disabled={saving}
          onSelect={handleGroupChange}
        />

        <section className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
                <GroupIcon size={24} strokeWidth={1.8} />
              </span>

              <div>
                <h2
                  className={`${headingFont} text-[34px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
                >
                  {formatLabel(selectedGroup)}
                </h2>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  {groupSettings.length} configuration{" "}
                  {groupSettings.length === 1 ? "setting" : "settings"}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#f1f2f5] px-3.5 py-1.5 text-[12px] font-bold text-[#626a76]">
              {filteredSettings.length} shown
            </span>
          </div>

          <div
            className={`flex h-11 min-w-0 items-center gap-3 rounded-full bg-[#f1f2f5] pl-4 pr-2 text-[#8a909b] ${softFocus} focus-within:text-[#ce2638]`}
          >
            <Search size={17} className="shrink-0" aria-hidden="true" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search settings"
              aria-label="Search settings"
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

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2" aria-busy="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-44 animate-pulse rounded-3xl bg-[#f1f2f5]"
                />
              ))}
            </div>
          ) : filteredSettings.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-[#e6e8ec]">
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
                <GroupIcon size={24} />
              </div>

              <h3
                className={`${headingFont} text-[28px] font-bold leading-none text-[#16181d]`}
              >
                {search ? "No matching settings" : "No settings in this group"}
              </h3>

              <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
                {search
                  ? "Try a different search term."
                  : "Add a setting to configure this section of your website."}
              </p>

              {!search && (
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
                >
                  <Plus size={16} strokeWidth={2.4} />
                  Add setting
                </button>
              )}
            </div>
          ) : (
            <div className="grid items-start gap-5 md:grid-cols-2">
              {filteredSettings.map((setting) => (
                <SettingCard
                  key={setting.key}
                  setting={setting}
                  draft={drafts[setting.key]}
                  dirty={dirtyKeys.has(setting.key)}
                  onChange={handleSettingChange}
                  onDelete={handleDeleteSetting}
                  deleting={deletingKey === setting.key}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedDirtyCount > 0 && (
        <SettingsSaveBar
          count={selectedDirtyCount}
          groupName={formatLabel(selectedGroup)}
          saving={saving}
          loading={loading}
          onSave={handleSave}
          onDiscard={handleDiscard}
        />
      )}

      {addModalOpen && (
        <AddSettingModal
          groups={groups}
          selectedGroup={selectedGroup}
          existingKeys={existingKeys}
          onClose={() => setAddModalOpen(false)}
          onAdd={handleAddSetting}
          saving={saving}
        />
      )}

      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}