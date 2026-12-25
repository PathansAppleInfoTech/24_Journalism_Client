import axiosInstance from "../../api/axiosInstance";

// Stories
export const getAdminStories = async (params = {}, config = {}) => {
    const response = await axiosInstance.get("/admin/stories", {
        ...config,
        params,
    });

    return response.data;
};

export const getAdminStoryById = async (id, config = {}) => {
    const response = await axiosInstance.get(`/admin/stories/${id}`, config);
    return response.data;
};

export const createAdminStory = async (payload) => {
    const response = await axiosInstance.post("/admin/stories", payload);
    return response.data;
};

export const updateAdminStory = async (id, payload) => {
    const response = await axiosInstance.patch(
        `/admin/stories/${id}`,
        payload
    );

    return response.data;
};

export const deleteAdminStory = async (id) => {
    const response = await axiosInstance.delete(`/admin/stories/${id}`);
    return response.data;
};

// Story status actions
export const publishAdminStory = async (id) => {
    const response = await axiosInstance.post(`/admin/stories/${id}/publish`);
    return response.data;
};

export const scheduleAdminStory = async (id, payload) => {
    const response = await axiosInstance.post(
        `/admin/stories/${id}/schedule`,
        payload
    );

    return response.data;
};

export const unpublishAdminStory = async (id) => {
    const response = await axiosInstance.post(
        `/admin/stories/${id}/unpublish`
    );

    return response.data;
};

// Replace the complete slide sequence in one request
export const updateAdminStorySlides = async (storyId, slides) => {
    const response = await axiosInstance.put(
        `/admin/stories/${storyId}/slides`,
        { slides }
    );

    return response.data;
};

// Supporting data
export const getStoryMedia = async (config = {}) => {
    const response = await axiosInstance.get("/admin/media", {
        ...config,
        params: {
            type: "image",
            page: 1,
            limit: 100,
        },
    });

    return response.data;
};

export const getStoryArticles = async (config = {}) => {
    const response = await axiosInstance.get("/admin/articles", {
        ...config,
        params: {
            page: 1,
            limit: 100,
            status: "published",
        },
    });

    return response.data;
};