import axiosInstance from "../../api/axiosInstance";

export const getDashboardOverview = async ({ signal } = {}) => {
  const response = await axiosInstance.get("/admin/dashboard", {
    signal,
  });

  return response.data;
};