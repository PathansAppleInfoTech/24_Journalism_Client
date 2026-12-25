import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? {};

// Get users with search, role, status and pagination
export const getUsers = async (params = {}, config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/users", {
            ...config,
            params,
        })
    );

// Get one user
export const getUser = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/users/${encodeURIComponent(id)}`,
            config
        )
    );

// Create user
export const createUser = async (payload) =>
    unwrap(
        await axiosInstance.post("/admin/users", payload)
    );

// Update user profile
export const updateUser = async (id, payload) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/users/${encodeURIComponent(id)}`,
            payload
        )
    );

// Change user role
export const updateUserRole = async (id, role) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/users/${encodeURIComponent(id)}/role`,
            { role }
        )
    );

// Activate / deactivate user
export const updateUserStatus = async (id, isActive) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/users/${encodeURIComponent(id)}/status`,
            { is_active: Boolean(isActive) }
        )
    );

// Reset user password
export const resetUserPassword = async (id, password) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/users/${encodeURIComponent(id)}/password`,
            { password }
        )
    );

// Get individual user permissions
export const getUserPermissions = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/users/${encodeURIComponent(id)}/permissions`,
            config
        )
    );

// Update individual user permissions
export const updateUserPermissions = async (id, permissions) =>
    unwrap(
        await axiosInstance.put(
            `/admin/users/${encodeURIComponent(id)}/permissions`,
            { permissions }
        )
    );