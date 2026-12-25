import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { X, LoaderCircle, TriangleAlert } from "lucide-react";

import SwitchRow from "../shared/SwitchRow";

import { formatRole, getErrorMessage, getUserRole } from "./userHelpers";
import { headingFont } from "../articles/articleEditorStyles";

import {
  getUserPermissions,
  updateUserPermissions,
} from "../../../services/admin/userService";

export default function UserPermissionsModal({ user, onClose }) {
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    const loadPermissions = async () => {
      setLoading(true);

      try {
        const response = await getUserPermissions(user.id);

        if (!active) return;

        setPermissions(
          Array.isArray(response.permissions)
            ? response.permissions.map((permission) => ({
                ...permission,
                effective_granted: Boolean(permission.effective_granted),
              }))
            : []
        );
      } catch (error) {
        if (active) {
          toast.error(getErrorMessage(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPermissions();

    return () => {
      active = false;
    };
  }, [user.id]);

  // Esc closes the modal, unless it is saving
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const groupedPermissions = useMemo(() => {
    const groups = {};

    permissions.forEach((permission) => {
      const parts = String(permission.key || "").split(".");
      const groupKey = parts[0] || "general";

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }

      groups[groupKey].push(permission);
    });

    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [permissions]);

  const updatePermission = (key, granted) => {
    setPermissions((current) =>
      current.map((permission) =>
        permission.key === key
          ? { ...permission, effective_granted: granted }
          : permission
      )
    );
  };

  const setGroup = (group, granted) => {
    setPermissions((current) =>
      current.map((permission) =>
        (String(permission.key || "").split(".")[0] || "general") === group
          ? { ...permission, effective_granted: granted }
          : permission
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const payload = permissions.map((permission) => ({
        key: permission.key,
        granted: Boolean(permission.effective_granted),
      }));

      await updateUserPermissions(user.id, payload);

      toast.success("User permissions updated successfully.");
      onClose();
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
        if (event.target === event.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="users-permissions-title"
        className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div className="min-w-0">
            <h2
              id="users-permissions-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Individual permissions
            </h2>

            <p className="mt-2 truncate text-[13px] text-[#7d8491]">
              {user.name}, {formatRole(getUserRole(user))}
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

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
          {loading ? (
            <div className="space-y-4" aria-busy="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-2xl bg-[#f1f2f5]"
                />
              ))}
            </div>
          ) : permissions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d9dce2] px-4 py-10 text-center text-[13.5px] text-[#8a909b]">
              No permission definitions were returned.
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              <div className="flex items-start gap-3 rounded-2xl bg-[#fff7e9] px-5 py-4 text-[13px] leading-relaxed text-[#98702f] ring-1 ring-[#f4e3c4]">
                <TriangleAlert size={17} className="mt-0.5 shrink-0" />

                <span>
                  <strong className="block font-bold">Important</strong>
                  Saving writes an explicit allow or deny override for each
                  listed permission. These settings take precedence over the
                  user’s role permissions.
                </span>
              </div>

              {groupedPermissions.map(([group, items]) => (
                <div key={group}>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-3">
                      <h3
                        className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                      >
                        {formatRole(group)}
                      </h3>

                      <span className="text-[12.5px] text-[#8a909b]">
                        {items.length} permissions
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGroup(group, true)}
                        className="h-8 rounded-full bg-[#eaf8f0] px-3.5 text-[12px] font-bold text-[#1b7f50] transition-colors hover:bg-[#d9f1e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                      >
                        Allow all
                      </button>

                      <button
                        type="button"
                        onClick={() => setGroup(group, false)}
                        className="h-8 rounded-full bg-[#f1f2f5] px-3.5 text-[12px] font-bold text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                      >
                        Deny all
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#eef0f2] overflow-hidden rounded-2xl ring-1 ring-[#e6e8ec]">
                    {items.map((permission) => (
                      <div key={permission.key} className="bg-white px-5 py-4">
                        <SwitchRow
                          label={permission.label || permission.key}
                          checked={Boolean(permission.effective_granted)}
                          onChange={(event) =>
                            updatePermission(permission.key, event.target.checked)
                          }
                          description={
                            <>
                              <code className="block break-all font-[family-name:var(--admin-font)] text-[11.5px] text-[#a3a9b4]">
                                {permission.key}
                              </code>

                              <span className="mt-0.5 block">
                                {permission.user_override === null
                                  ? `Role default: ${
                                      permission.role_granted
                                        ? "Granted"
                                        : "Not granted"
                                    }`
                                  : "Individual override"}
                              </span>
                            </>
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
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
            type="button"
            onClick={handleSave}
            disabled={loading || saving || permissions.length === 0}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(206,38,56,0.28)] transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <LoaderCircle size={16} className="animate-spin" />}
            {saving ? "Saving…" : "Save permissions"}
          </button>
        </footer>
      </section>
    </div>
  );
}