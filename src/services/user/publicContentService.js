import axiosInstance from '../../api/axiosInstance';

// ARTICLES
export const getPublicArticles = (params = {}, config = {}) =>
  axiosInstance.get('/articles', {
    params,
    ...config,
  });

export const getPublicArticle = (slug, config = {}) =>
  axiosInstance.get(`/articles/${encodeURIComponent(slug)}`, config);

// CATEGORIES
export const getPublicCategories = (config = {}) =>
  axiosInstance.get('/categories', config);

export const getPublicNavigationCategories = (config = {}) =>
  axiosInstance.get('/categories/navigation', config);

// STORIES
export const getPublicStories = (config = {}) =>
  axiosInstance.get('/stories', config);

export const getPublicStory = (id, config = {}) =>
  axiosInstance.get(`/stories/${id}`, config);

// ADVERTISEMENTS
export const getPublicAdvertisements = (placement, config = {}) =>
  axiosInstance.get('/advertisements', {
    params: { placement },
    ...config,
  });

export const recordAdvertisementImpression = (id) =>
  axiosInstance.post(`/advertisements/${id}/impression`);

// READER POLL
export const getActiveReaderPoll = (config = {}) =>
  axiosInstance.get('/reader-poll/active', config);

export const submitReaderPollVote = (optionId) =>
  axiosInstance.post('/reader-poll/vote', {
    option_id: optionId,
  });

// ARTICLE COMMENTS
export const getPublicArticleComments = (articleId, params = {}, config = {}) =>
  axiosInstance.get(`/comments/article/${articleId}`, {
    params,
    ...config,
  });

export const submitPublicComment = (payload) =>
  axiosInstance.post('/comments', payload);

// ARTICLE VIEWS
export const recordArticleView = (articleId) =>
  axiosInstance.post('/article-analytics/view', {
    article_id: articleId,
  });