import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? {};

// Get all roles with user counts
export const getRoles = async (config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/roles", config)
    );

// Get all permission definitions
export const getPermissions = async (config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/roles/permissions", config)
    );

// Get permissions assigned to a particular role
export const getRolePermissions = async (roleId, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/roles/${encodeURIComponent(roleId)}/permissions`,
            config
        )
    );

// Replace the role's complete permission configuration
// Backend expects an array of permission key strings.
export const updateRolePermissions = async (
    roleId,
    permissions
) =>
    unwrap(
        await axiosInstance.put(
            `/admin/roles/${encodeURIComponent(roleId)}/permissions`,
            {
                permissions,
            }
        )
    );