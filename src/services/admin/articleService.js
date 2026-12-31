import axiosInstance from "../../api/axiosInstance";

// ==========================================
// ARTICLE LIST
// ==========================================

export const getAdminArticles = async (params = {}, options = {}) => {
  const response = await axiosInstance.get("/admin/articles", {
    params,
    signal: options.signal,
  });

  return response.data;
};

// ==========================================
// CATEGORIES
// ==========================================

export const getAdminCategories = async (options = {}) => {
  const response = await axiosInstance.get(
    "/admin/categories",
    {
      params: {
        all: 1,
      },
      signal: options.signal,
    }
  );

  return response.data;
};


// ==========================================
// TAGS
// ==========================================

export const getAdminTags = async (options = {}) => {
  const response = await axiosInstance.get(
    "/admin/tags",
    {
      params: {
        all: 1,
      },
      signal: options.signal,
    }
  );

  return response.data;
};

// ==========================================
// MEDIA
// ==========================================

export const getAdminMedia = async (params = {}, options = {}) => {
  const response = await axiosInstance.get("/admin/media", {
    params,
    signal: options.signal,
  });

  return response.data;
};

// ==========================================
// SINGLE ARTICLE
// ==========================================

export const getAdminArticleById = async (id, options = {}) => {
  const response = await axiosInstance.get(
    `/admin/articles/${id}`,
    {
      signal: options.signal,
    }
  );

  return response.data;
};

// ==========================================
// CREATE ARTICLE
// Creates a draft.
// ==========================================

export const createAdminArticle = async (payload) => {
  const response = await axiosInstance.post(
    "/admin/articles",
    payload
  );

  return response.data;
};

// ==========================================
// UPDATE ARTICLE
// ==========================================

export const updateAdminArticle = async (id, payload) => {
  const response = await axiosInstance.patch(
    `/admin/articles/${id}`,
    payload
  );

  return response.data;
};

// ==========================================
// ARTICLE TAG ASSOCIATIONS
// ==========================================

// ==========================================
// ARTICLE TAG ASSOCIATIONS
// ==========================================

export const getArticleTags = async (articleId, options = {}) => {
  const response = await axiosInstance.get(
    `/admin/article-tags/${articleId}/tags`,
    {
      signal: options.signal,
    }
  );

  return response.data;
};

export const replaceArticleTags = async (articleId, tagIds) => {
  const response = await axiosInstance.put(
    `/admin/article-tags/${articleId}/tags`,
    {
      tag_ids: tagIds,
    }
  );

  return response.data;
};
// ==========================================
// EDITORIAL WORKFLOW
// ==========================================

export const submitArticleForReview = async (id) => {
  const response = await axiosInstance.post(
    `/admin/articles/${id}/submit`
  );

  return response.data;
};

export const reviewArticle = async (id, payload) => {
  const response = await axiosInstance.post(
    `/admin/articles/${id}/review`,
    payload
  );

  return response.data;
};

export const publishAdminArticle = async (id) => {
  const response = await axiosInstance.post(
    `/admin/articles/${id}/publish`
  );

  return response.data;
};

export const scheduleAdminArticle = async (id, scheduledAt) => {
  const response = await axiosInstance.post(
    `/admin/articles/${id}/schedule`,
    {
      scheduled_at: scheduledAt,
    }
  );

  return response.data;
};

export const archiveAdminArticle = async (id) => {
  const response = await axiosInstance.delete(
    `/admin/articles/${id}`
  );

  return response.data;
};