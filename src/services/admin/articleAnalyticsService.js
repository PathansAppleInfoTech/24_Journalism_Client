import api from '../../api/axiosInstance';

const unwrapResponse = (response) => {
  return response?.data?.data ?? response?.data ?? {};
};

export const getArticleAnalyticsOverview = async (params = {}) => {
  const response = await api.get('/admin/article-analytics/overview', { params });
  return unwrapResponse(response);
};

export const getDailyArticleViews = async (params = {}) => {
  const response = await api.get('/admin/article-analytics/daily', { params });
  return unwrapResponse(response);
};

export const getTopViewedArticles = async (params = {}) => {
  const response = await api.get('/admin/article-analytics/top-articles', { params });
  return unwrapResponse(response);
};

export const getArticleAnalyticsById = async (articleId, params = {}) => {
  const response = await api.get(`/admin/article-analytics/${articleId}`, { params });
  return unwrapResponse(response);
};