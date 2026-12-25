import axiosInstance from "../../api/axiosInstance";

const unwrap = (response) => response?.data ?? response;

// Get advertisement list
export const getAdvertisements = async (params = {}, config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/advertisements", {
            ...config,
            params,
        })
    );

// Get single advertisement
export const getAdvertisement = async (id, config = {}) =>
    unwrap(
        await axiosInstance.get(
            `/admin/advertisements/${id}`,
            config
        )
    );

// Create advertisement
export const createAdvertisement = async (payload) =>
    unwrap(
        await axiosInstance.post(
            "/admin/advertisements",
            payload
        )
    );

// Update advertisement
export const updateAdvertisement = async (id, payload) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/advertisements/${id}`,
            payload
        )
    );

// Activate / Deactivate advertisement
export const updateAdvertisementStatus = async (id, isActive) =>
    unwrap(
        await axiosInstance.patch(
            `/admin/advertisements/${id}/status`,
            {
                is_active: Boolean(isActive),
            }
        )
    );

// Delete advertisement
export const deleteAdvertisement = async (id) =>
    unwrap(
        await axiosInstance.delete(
            `/admin/advertisements/${id}`
        )
    );

// Get overall advertisement analytics
export const getAdvertisementAnalytics = async (
    params = {},
    config = {}
) =>
    unwrap(
        await axiosInstance.get(
            "/admin/advertisements/analytics/overview",
            {
                ...config,
                params,
            }
        )
    );

// Get individual advertisement analytics
export const getSingleAdvertisementAnalytics = async (
    id,
    params = {},
    config = {}
) =>
    unwrap(
        await axiosInstance.get(
            `/admin/advertisements/${id}/analytics`,
            {
                ...config,
                params,
            }
        )
    );

// Get images from Media Library
export const getAdvertisementMedia = async (config = {}) =>
    unwrap(
        await axiosInstance.get("/admin/media", {
            ...config,
            params: {
                type: "image",
                page: 1,
                limit: 100,
            },
        })
    );