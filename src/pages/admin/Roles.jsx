import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

import {
    getRoles,
    getRolePermissions,
    updateRolePermissions,
} from "../../services/roleService";

import "./Roles.css";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatLabel = (value) =>
    String(value || "")
        .split(/[._]/)
        .filter(Boolean)
        .map((word) =>
            word.charAt(0).toUpperCase() + word.slice(1)
        )
        .join(" ");

const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

const getActorRole = (auth) =>
    auth?.user?.role ||
    auth?.user?.role_name ||
    auth?.currentUser?.role ||
    auth?.role ||
    "";

const groupPermissions = (permissions) => {
    const groups = {};

    permissions.forEach((permission) => {
        const keyParts = String(permission.key || "").split(".");
        const groupKey = keyParts[0] || "general";

        if (!groups[groupKey]) {
            groups[groupKey] = [];
        }

        groups[groupKey].push(permission);
    });

    return Object.entries(groups).sort(([a], [b]) =>
        a.localeCompare(b)
    );
};

/* =========================================================
   MAIN ROLES & PERMISSIONS PAGE
========================================================= */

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

    // Load roles
    useEffect(() => {
        let active = true;

        const loadRoles = async () => {
            setRolesLoading(true);

            try {
                const response = await getRoles();

                if (!active) return;

                const roleList = Array.isArray(response.roles)
                    ? response.roles
                    : [];

                setRoles(roleList);

                setSelectedRole((current) => {
                    if (current) {
                        const updated = roleList.find(
                            (role) => role.id === current.id
                        );

                        if (updated) return updated;
                    }

                    return roleList.find(
                        (role) => role.name !== "super_admin"
                    ) || roleList[0] || null;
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
                const response = await getRolePermissions(
                    selectedRole.id
                );

                if (!active) return;

                setPermissions(
                    Array.isArray(response.permissions)
                        ? response.permissions.map((permission) => ({
                            ...permission,
                            granted:
                                permission.granted === true ||
                                permission.granted === 1,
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

    // Group permissions
    const groupedPermissions = useMemo(
        () => groupPermissions(permissions),
        [permissions]
    );

    // Search permissions
    const filteredGroups = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (!term) return groupedPermissions;

        return groupedPermissions
            .map(([group, items]) => {
                const filtered = items.filter((permission) =>
                    [
                        permission.key,
                        permission.label,
                        group,
                    ]
                        .join(" ")
                        .toLowerCase()
                        .includes(term)
                );

                return [group, filtered];
            })
            .filter(([, items]) => items.length > 0);
    }, [groupedPermissions, search]);

    const grantedCount = permissions.filter(
        (permission) => permission.granted
    ).length;

    const totalCount = permissions.length;
    const isProtectedRole = selectedRole?.name === "super_admin";

    const canEdit = isSuperAdmin && !isProtectedRole;

    const selectedUsers = Number(selectedRole?.user_count || 0);

    // Select a role
    const handleRoleSelect = (role) => {
        if (saving) return;

        if (hasChanges) {
            const confirmed = window.confirm(
                "You have unsaved permission changes. Discard them and switch roles?"
            );

            if (!confirmed) return;
        }

        setSearch("");
        setSelectedRole(role);
    };

    // Toggle an individual permission
    const handlePermissionToggle = (permissionKey, granted) => {
        if (!canEdit) return;

        setPermissions((current) =>
            current.map((permission) =>
                permission.key === permissionKey
                    ? { ...permission, granted }
                    : permission
            )
        );

        setHasChanges(true);
    };

    // Toggle all permissions inside a group
    const handleGroupToggle = (groupPermissionsList, granted) => {
        if (!canEdit) return;

        const keys = new Set(
            groupPermissionsList.map((permission) => permission.key)
        );

        setPermissions((current) =>
            current.map((permission) =>
                keys.has(permission.key)
                    ? { ...permission, granted }
                    : permission
            )
        );

        setHasChanges(true);
    };

    // Enable all permissions
    const handleEnableAll = () => {
        if (!canEdit) return;

        setPermissions((current) =>
            current.map((permission) => ({
                ...permission,
                granted: true,
            }))
        );

        setHasChanges(true);
    };

    // Disable all permissions
    const handleDisableAll = () => {
        if (!canEdit) return;

        setPermissions((current) =>
            current.map((permission) => ({
                ...permission,
                granted: false,
            }))
        );

        setHasChanges(true);
    };

    // Reset local modifications
    const handleDiscardChanges = async () => {
        if (!selectedRole?.id || saving) return;

        const confirmed = window.confirm(
            "Discard all unsaved changes and reload the original permissions?"
        );

        if (!confirmed) return;

        setRefreshKey((value) => value + 1);
    };

    // Save role permissions
    const handleSave = async () => {
        if (!selectedRole?.id || !canEdit || saving) return;

        const confirmed = window.confirm(
            `Save permission changes for ${selectedRole.label || formatLabel(selectedRole.name)}?`
        );

        if (!confirmed) return;

        setSaving(true);

        try {
            const grantedKeys = permissions
                .filter((permission) => permission.granted)
                .map((permission) => permission.key);

            const response = await updateRolePermissions(
                selectedRole.id,
                grantedKeys
            );

            toast.success(
                response.message ||
                "Role permissions updated successfully."
            );

            setHasChanges(false);
            setRefreshKey((value) => value + 1);
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const handleRefresh = () => {
        if (hasChanges) {
            const confirmed = window.confirm(
                "Refresh and discard your unsaved changes?"
            );

            if (!confirmed) return;
        }

        setSearch("");
        setHasChanges(false);
        setRefreshKey((value) => value + 1);
    };

    return (
        <div className="roles-page">

            {/* PAGE HEADER */}
            <div className="roles-page-header">
                <div>
                    <span className="roles-eyebrow">
                        ACCESS CONTROL
                    </span>

                    <h1>Roles & Permissions</h1>

                    <p>
                        Configure the permissions available to each
                        newsroom role.
                    </p>
                </div>

                <button
                    type="button"
                    className="roles-refresh-button"
                    onClick={handleRefresh}
                    disabled={rolesLoading || permissionsLoading || saving}
                >
                    <span>↻</span>
                    Refresh
                </button>
            </div>

            {/* STATISTICS */}
            <div className="roles-stats-grid">

                <div className="roles-stat-card">
                    <div className="roles-stat-icon roles-stat-total">
                        ◉
                    </div>

                    <div>
                        <span>Available Roles</span>
                        <strong>{formatNumber(roles.length)}</strong>
                    </div>
                </div>

                <div className="roles-stat-card">
                    <div className="roles-stat-icon roles-stat-users">
                        ◎
                    </div>

                    <div>
                        <span>Users in Selected Role</span>
                        <strong>{formatNumber(selectedUsers)}</strong>
                    </div>
                </div>

                <div className="roles-stat-card">
                    <div className="roles-stat-icon roles-stat-granted">
                        ✓
                    </div>

                    <div>
                        <span>Granted Permissions</span>
                        <strong>
                            {formatNumber(grantedCount)}
                        </strong>
                    </div>
                </div>

                <div className="roles-stat-card">
                    <div className="roles-stat-icon roles-stat-total-permissions">
                        ▤
                    </div>

                    <div>
                        <span>Total Permissions</span>
                        <strong>
                            {formatNumber(totalCount)}
                        </strong>
                    </div>
                </div>

            </div>

            {/* MAIN MANAGEMENT LAYOUT */}
            <div className="roles-management-layout">

                {/* ROLE SIDEBAR */}
                <aside className="roles-sidebar">

                    <div className="roles-sidebar-heading">
                        <div>
                            <h2>Roles</h2>
                            <p>Select a role to manage access.</p>
                        </div>

                        <span>{roles.length}</span>
                    </div>

                    <div className="roles-list">

                        {rolesLoading ? (
                            <div className="roles-sidebar-loading">
                                <span className="roles-spinner" />
                                <p>Loading roles...</p>
                            </div>
                        ) : roles.length === 0 ? (
                            <div className="roles-sidebar-empty">
                                No roles found.
                            </div>
                        ) : (
                            roles.map((role) => {
                                const selected =
                                    selectedRole?.id === role.id;

                                return (
                                    <button
                                        type="button"
                                        key={role.id}
                                        className={`roles-list-item ${
                                            selected ? "active" : ""
                                        }`}
                                        onClick={() =>
                                            handleRoleSelect(role)
                                        }
                                        disabled={saving}
                                    >
                                        <div className="roles-list-item-icon">
                                            {role.name === "super_admin"
                                                ? "★"
                                                : role.name === "admin"
                                                    ? "◆"
                                                    : role.name === "editor"
                                                        ? "✎"
                                                        : "◉"}
                                        </div>

                                        <div className="roles-list-item-info">
                                            <strong>
                                                {role.label || formatLabel(role.name)}
                                            </strong>

                                            <span>
                                                {formatNumber(role.user_count)}{" "}
                                                {Number(role.user_count) === 1
                                                    ? "user"
                                                    : "users"}
                                            </span>
                                        </div>

                                        {selected && (
                                            <span className="roles-list-selected">
                                                ✓
                                            </span>
                                        )}
                                    </button>
                                );
                            })
                        )}

                    </div>

                    <div className="roles-sidebar-note">
                        <strong>Role information</strong>
                        <p>
                            Role permissions determine the default access
                            available to users assigned to that role.
                        </p>
                    </div>

                </aside>

                {/* PERMISSIONS PANEL */}
                <section className="roles-permissions-panel">

                    {!selectedRole ? (
                        <div className="roles-panel-empty">
                            <div className="roles-empty-icon">◉</div>
                            <h3>Select a role</h3>
                            <p>
                                Choose a role from the left panel to
                                view its permissions.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* PANEL HEADER */}
                            <div className="roles-panel-header">
                                <div>
                                    <span className="roles-eyebrow">
                                        PERMISSION CONFIGURATION
                                    </span>

                                    <h2>
                                        {selectedRole.label ||
                                            formatLabel(selectedRole.name)}
                                    </h2>

                                    <p>
                                        Configure which actions this role
                                        can perform.
                                    </p>
                                </div>

                                <span
                                    className={`roles-role-badge roles-badge-${selectedRole.name}`}
                                >
                                    {formatLabel(selectedRole.name)}
                                </span>
                            </div>

                            {/* PROTECTED ROLE NOTICE */}
                            {isProtectedRole && (
                                <div className="roles-protected-notice">
                                    <strong>Protected role</strong>
                                    <p>
                                        Super Administrator has unconditional
                                        permission access. Its permission
                                        matrix cannot be modified.
                                    </p>
                                </div>
                            )}

                            {!isSuperAdmin && (
                                <div className="roles-protected-notice">
                                    <strong>View-only access</strong>
                                    <p>
                                        Only Super Administrators can modify
                                        role permission configurations.
                                    </p>
                                </div>
                            )}

                            {/* PERMISSION TOOLBAR */}
                            <div className="roles-permissions-toolbar">

                                <div className="roles-permission-counter">
                                    <strong>{grantedCount}</strong>
                                    <span>of {totalCount} granted</span>
                                </div>

                                <div className="roles-toolbar-actions">

                                    <div className="roles-permission-search">
                                        <span>⌕</span>

                                        <input
                                            type="search"
                                            value={search}
                                            onChange={(event) =>
                                                setSearch(event.target.value)
                                            }
                                            placeholder="Search permissions..."
                                            aria-label="Search permissions"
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

                                    {canEdit && (
                                        <>
                                            <button
                                                type="button"
                                                className="roles-text-action"
                                                onClick={handleEnableAll}
                                                disabled={permissionsLoading || !permissions.length}
                                            >
                                                Enable All
                                            </button>

                                            <button
                                                type="button"
                                                className="roles-text-action roles-text-danger"
                                                onClick={handleDisableAll}
                                                disabled={permissionsLoading || !permissions.length}
                                            >
                                                Disable All
                                            </button>
                                        </>
                                    )}

                                </div>
                            </div>

                            {/* PERMISSION GROUPS */}
                            <div className="roles-permissions-body">

                                {permissionsLoading ? (
                                    <div className="roles-loading">
                                        <span className="roles-spinner" />
                                        <p>Loading permissions...</p>
                                    </div>
                                ) : permissions.length === 0 ? (
                                    <div className="roles-panel-empty">
                                        <div className="roles-empty-icon">▤</div>
                                        <h3>No permissions available</h3>
                                        <p>
                                            The permission definitions could
                                            not be loaded.
                                        </p>
                                    </div>
                                ) : filteredGroups.length === 0 ? (
                                    <div className="roles-panel-empty">
                                        <h3>No matching permissions</h3>
                                        <p>
                                            Try another permission search.
                                        </p>
                                    </div>
                                ) : (
                                    filteredGroups.map(([group, items]) => {
                                        const grantedInGroup = items.filter(
                                            (permission) => permission.granted
                                        ).length;

                                        const allEnabled =
                                            grantedInGroup === items.length;

                                        const allDisabled =
                                            grantedInGroup === 0;

                                        return (
                                            <section
                                                className="roles-permission-group"
                                                key={group}
                                            >
                                                <div className="roles-group-header">
                                                    <div>
                                                        <h3>
                                                            {formatLabel(group)}
                                                        </h3>

                                                        <span>
                                                            {grantedInGroup} of{" "}
                                                            {items.length} enabled
                                                        </span>
                                                    </div>

                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            className="roles-group-toggle"
                                                            onClick={() =>
                                                                handleGroupToggle(
                                                                    items,
                                                                    !allEnabled
                                                                )
                                                            }
                                                        >
                                                            {allEnabled
                                                                ? "Disable all"
                                                                : "Enable all"}
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="roles-permission-items">
                                                    {items.map((permission) => (
                                                        <label
                                                            className={`roles-permission-item ${
                                                                permission.granted
                                                                    ? "granted"
                                                                    : ""
                                                            } ${
                                                                !canEdit
                                                                    ? "readonly"
                                                                    : ""
                                                            }`}
                                                            key={permission.id || permission.key}
                                                        >
                                                            <div className="roles-permission-item-info">
                                                                <strong>
                                                                    {permission.label ||
                                                                        formatLabel(
                                                                            permission.key
                                                                        )}
                                                                </strong>

                                                                <span>
                                                                    {permission.key}
                                                                </span>
                                                            </div>

                                                            <div className="roles-permission-control">
                                                                <span
                                                                    className={
                                                                        permission.granted
                                                                            ? "roles-granted-label"
                                                                            : "roles-denied-label"
                                                                    }
                                                                >
                                                                    {permission.granted
                                                                        ? "Enabled"
                                                                        : "Disabled"}
                                                                </span>

                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(
                                                                        permission.granted
                                                                    )}
                                                                    onChange={(event) =>
                                                                        handlePermissionToggle(
                                                                            permission.key,
                                                                            event.target.checked
                                                                        )
                                                                    }
                                                                    disabled={!canEdit}
                                                                />
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            </section>
                                        );
                                    })
                                )}

                            </div>

                            {/* SAVE FOOTER */}
                            <footer className="roles-permissions-footer">
                                <div>
                                    {hasChanges ? (
                                        <span className="roles-unsaved-label">
                                            Unsaved changes
                                        </span>
                                    ) : (
                                        <span className="roles-saved-label">
                                            Permissions up to date
                                        </span>
                                    )}
                                </div>

                                <div className="roles-footer-actions">

                                    {canEdit && hasChanges && (
                                        <button
                                            type="button"
                                            className="roles-discard-button"
                                            onClick={handleDiscardChanges}
                                            disabled={saving}
                                        >
                                            Discard
                                        </button>
                                    )}

                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="roles-save-button"
                                            onClick={handleSave}
                                            disabled={
                                                saving ||
                                                permissionsLoading ||
                                                !hasChanges
                                            }
                                        >
                                            {saving
                                                ? "Saving..."
                                                : "Save Permissions"}
                                        </button>
                                    )}

                                </div>
                            </footer>
                        </>
                    )}

                </section>

            </div>

        </div>
    );
}