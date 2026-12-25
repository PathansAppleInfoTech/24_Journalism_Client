import api from '../../api/axiosInstance';

const unwrapResponse = (response) => {
  return response?.data?.data ?? response?.data ?? {};
};

export const getActivityLogStats = async () => {
  const response = await api.get('/admin/activity-logs/stats');
  return unwrapResponse(response);
};

export const getActivityLogs = async (params = {}) => {
  const response = await api.get('/admin/activity-logs', {
    params
  });

  return unwrapResponse(response);
};

export const getActivityLogById = async (id) => {
  const response = await api.get(`/admin/activity-logs/${id}`);
  return unwrapResponse(response);
};