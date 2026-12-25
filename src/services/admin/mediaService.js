import axiosInstance from "../../api/axiosInstance";

export const getAdminMedia = async (params = {}, config = {}) => {
  const response = await axiosInstance.get("/admin/media", {
    ...config,
    params,
  });

  return response.data;
};

export const getAdminMediaFolders = async (config = {}) => {
  const response = await axiosInstance.get("/admin/media/folders", config);
  return response.data;
};

export const uploadAdminMedia = async (files, config = {}) => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await axiosInstance.post(
    "/admin/media/",
    formData,
    {
      timeout: 120000,
      onUploadProgress: config.onUploadProgress,
    }
  );

  return response.data;
};

export const updateAdminMedia = async (id, payload) => {
  const response = await axiosInstance.patch(
    `/admin/media/${id}`,
    payload
  );

  return response.data;
};

export const deleteAdminMedia = async (id) => {
  const response = await axiosInstance.delete(`/admin/media/${id}`);
  return response.data;
};