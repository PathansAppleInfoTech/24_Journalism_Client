import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? {};

// Get all site settings
export const getAdminSettings = async (config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/settings", config)
    );

// Get settings for a particular group
export const getAdminSettingsByGroup = async (group, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/settings/group/${encodeURIComponent(group)}`,
            config
        )
    );

// Update one setting
export const updateSiteSetting = async (key, value, group) =>
    unwrap(
        await axiosInstance.put(
            `/admin/settings/${encodeURIComponent(key)}`,
            { value, group }
        )
    );

// Bulk update settings
export const bulkUpdateSiteSettings = async (settings) =>
    unwrap(
        await axiosInstance.put("/admin/settings/bulk", {
            settings,
        })
    );

// Delete one setting
export const deleteSiteSetting = async (key) =>
    unwrap(
        await axiosInstance.delete(
            `/admin/settings/${encodeURIComponent(key)}`
        )
    );