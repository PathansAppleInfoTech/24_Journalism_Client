import axiosInstance from "../../api/axiosInstance";

// Categories
export const getAdminCategories = async (config = {}) => {
  const response = await axiosInstance.get("/admin/categories", config);
  return response.data;
};

export const createAdminCategory = async (payload) => {
  const response = await axiosInstance.post("/admin/categories", payload);
  return response.data;
};

export const updateAdminCategory = async (id, payload) => {
  const response = await axiosInstance.patch(
    `/admin/categories/${id}`,
    payload
  );
  return response.data;
};

export const deleteAdminCategory = async (id) => {
  const response = await axiosInstance.delete(`/admin/categories/${id}`);
  return response.data;
};

// Tags
export const getAdminTags = async (config = {}) => {
  const response = await axiosInstance.get("/admin/tags", config);
  return response.data;
};

export const createAdminTag = async (payload) => {
  const response = await axiosInstance.post("/admin/tags", payload);
  return response.data;
};

export const updateAdminTag = async (id, payload) => {
  const response = await axiosInstance.patch(`/admin/tags/${id}`, payload);
  return response.data;
};

export const deleteAdminTag = async (id) => {
  const response = await axiosInstance.delete(`/admin/tags/${id}`);
  return response.data;
};

// Category image selection
export const getAdminImages = async (config = {}) => {
  const response = await axiosInstance.get("/admin/media", {
    ...config,
    params: {
      type: "image",
      page: 1,
      limit: 100,
      ...config.params,
    },
  });

  return response.data;
};