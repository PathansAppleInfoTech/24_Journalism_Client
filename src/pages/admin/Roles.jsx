import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { RefreshCw } from "lucide-react";

import RoleList from "../../components/admin/roles/RoleList";
import RolePermissionsPanel from "../../components/admin/roles/RolePermissionsPanel";
import PermissionsSaveBar from "../../components/admin/roles/PermissionsSaveBar";
import ConfirmDialog from "../../components/admin/shared/ConfirmDialog";

import {
  formatLabel,
  getActorRole,
  getErrorMessage,
} from "../../components/admin/roles/roleHelpers";

import { headingFont } from "../../components/admin/articles/articleEditorStyles";

import { useAuth } from "../../context/AuthContext";

import {
  getRoles,
  getRolePermissions,
  updateRolePermissions,
} from "../../services/admin/roleService";

export default function Roles() {
  const auth = useAuth();
  const isSuperAdmin = getActorRole(auth) === "super_admin";

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);

  const [permissions, setPermissions] = useState([]);

  const [rolesLoading, setRolesLoading] = useState(true);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [hasChanges, setHasChanges] = useState(false);
  const [dialog, setDialog] = useState(null);

  // Load roles
  useEffect(() => {
    let active = true;

    const loadRoles = async () => {
      setRolesLoading(true);

      try {
        const response = await getRoles();

        if (!active) return;

        const roleList = Array.isArray(response.roles) ? response.roles : [];

        setRoles(roleList);

        setSelectedRole((current) => {
          if (current) {
            const updated = roleList.find((role) => role.id === current.id);

            if (updated) return updated;
          }

          return (
            roleList.find((role) => role.name !== "super_admin") ||
            roleList[0] ||
            null
          );
        });
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setRoles([]);
      } finally {
        if (active) setRolesLoading(false);
      }
    };

    loadRoles();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Load selected role's permissions
  useEffect(() => {
    if (!selectedRole?.id) {
      setPermissions([]);
      return undefined;
    }

    let active = true;

    const loadRolePermissions = async () => {
      setPermissionsLoading(true);
      setPermissions([]);
      setHasChanges(false);

      try {
        const response = await getRolePermissions(selectedRole.id);

        if (!active) return;

        setPermissions(
          Array.isArray(response.permissions)
            ? response.permissions.map((permission) => ({
                ...permission,
                granted: permission.granted === true || permission.granted === 1,
              }))
            : []
        );
      } catch (error) {
        if (!active) return;

        toast.error(getErrorMessage(error));
        setPermissions([]);
      } finally {
        if (active) setPermissionsLoading(false);
      }
    };

    loadRolePermissions();

    return () => {
      active = false;
    };
  }, [selectedRole?.id, refreshKey]);

  const isProtectedRole = selectedRole?.name === "super_admin";
  const canEdit = isSuperAdmin && !isProtectedRole;

  const roleName = selectedRole
    ? selectedRole.label || formatLabel(selectedRole.name)
    : "";

  const grantedCount = permissions.filter((permission) => permission.granted).length;

  /* ==========================================
     ROLE SELECTION
  ========================================== */

  const selectRole = (role) => {
    setSearch("");
    setSelectedRole(role);
  };

  const handleRoleSelect = (role) => {
    if (saving || role.id === selectedRole?.id) return;

    if (hasChanges) {
      setDialog({
        title: "Discard unsaved changes?",
        message: "You have unsaved permission changes. Switching roles will discard them.",
        confirmLabel: "Discard and switch",
        tone: "ink",
        onConfirm: () => {
          setDialog(null);
          selectRole(role);
        },
      });

      return;
    }

    selectRole(role);
  };

  /* ==========================================
     EDITING
  ========================================== */

  const handlePermissionToggle = (permissionKey, granted) => {
    if (!canEdit) return;

    setPermissions((current) =>
      current.map((permission) =>
        permission.key === permissionKey ? { ...permission, granted } : permission
      )
    );

    setHasChanges(true);
  };

  const handleGroupToggle = (groupPermissionsList, granted) => {
    if (!canEdit) return;

    const keys = new Set(groupPermissionsList.map((permission) => permission.key));

    setPermissions((current) =>
      current.map((permission) =>
        keys.has(permission.key) ? { ...permission, granted } : permission
      )
    );

    setHasChanges(true);
  };

  const handleEnableAll = () => {
    if (!canEdit) return;

    setPermissions((current) =>
      current.map((permission) => ({ ...permission, granted: true }))
    );

    setHasChanges(true);
  };

  const handleDisableAll = () => {
    if (!canEdit) return;

    setPermissions((current) =>
      current.map((permission) => ({ ...permission, granted: false }))
    );

    setHasChanges(true);
  };

  /* ==========================================
     DISCARD / SAVE / REFRESH
  ========================================== */

  const handleDiscardChanges = () => {
    if (!selectedRole?.id || saving) return;

    setDialog({
      title: "Discard all changes?",
      message: "Unsaved changes will be lost and the original permissions will be reloaded.",
      confirmLabel: "Discard changes",
      tone: "ink",
      onConfirm: () => {
        setDialog(null);
        setRefreshKey((value) => value + 1);
      },
    });
  };

  const runSave = async () => {
    setDialog(null);
    setSaving(true);

    try {
      const grantedKeys = permissions
        .filter((permission) => permission.granted)
        .map((permission) => permission.key);

      const response = await updateRolePermissions(selectedRole.id, grantedKeys);

      toast.success(response.message || "Role permissions updated successfully.");

      setHasChanges(false);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (!selectedRole?.id || !canEdit || saving) return;

    setDialog({
      title: `Save changes for ${roleName}?`,
      message: `${grantedCount} of ${permissions.length} permissions will be granted to every user in this role.`,
      confirmLabel: "Save permissions",
      tone: "brand",
      onConfirm: runSave,
    });
  };

  const runRefresh = () => {
    setDialog(null);
    setSearch("");
    setHasChanges(false);
    setRefreshKey((value) => value + 1);
  };

  const handleRefresh = () => {
    if (hasChanges) {
      setDialog({
        title: "Refresh and discard changes?",
        message: "Refreshing will discard your unsaved permission changes.",
        confirmLabel: "Refresh",
        tone: "ink",
        onConfirm: runRefresh,
      });

      return;
    }

    runRefresh();
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      {/* PAGE HEAD */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className={`${headingFont} text-[46px] font-bold leading-none tracking-[0.2px] text-[#16181d]`}
          >
            Roles &amp; Permissions
          </h1>

          <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-[#7d8491]">
            Configure the permissions available to each newsroom role.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={rolesLoading || permissionsLoading || saving}
          aria-label="Refresh roles"
          title="Refresh roles"
          className="grid h-12 w-12 shrink-0 place-items-center self-start rounded-full bg-white text-[#626a76] ring-1 ring-[#e6e8ec] transition-colors hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={17}
            className={rolesLoading || permissionsLoading ? "animate-spin" : ""}
          />
        </button>
      </div>

      {/* ROLES AND PERMISSIONS */}

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <RoleList
          roles={roles}
          selectedRole={selectedRole}
          loading={rolesLoading}
          saving={saving}
          onSelect={handleRoleSelect}
        />

        <RolePermissionsPanel
          role={rolesLoading ? null : selectedRole}
          permissions={permissions}
          loading={permissionsLoading}
          search={search}
          onSearchChange={setSearch}
          canEdit={canEdit}
          isSuperAdmin={isSuperAdmin}
          isProtectedRole={isProtectedRole}
          onEnableAll={handleEnableAll}
          onDisableAll={handleDisableAll}
          onToggle={handlePermissionToggle}
          onGroupToggle={handleGroupToggle}
        />
      </div>

      {canEdit && hasChanges && (
        <PermissionsSaveBar
          roleName={roleName}
          saving={saving}
          loading={permissionsLoading}
          onSave={handleSave}
          onDiscard={handleDiscardChanges}
        />
      )}

      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}