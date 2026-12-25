import { useEffect, useState } from 'react';
import { getPublicArticles } from '../services/user/publicContentService';

function normalizeArticle(article) {
  return {
    ...article,

    id: article.id,
    slug: article.slug,
    title: article.title,

    category: article.category || 'News',
    category_slug: article.category_slug || '',

    author: article.author || '24 Journalism',

    featured_image:
      article.featured_image ||
      article.featured_image_thumb ||
      '',

    published_at:
      article.published_at ||
      article.created_at ||
      null,

    views: Number(
      article.views_count ??
      article.views ??
      0
    ),

    is_featured: Boolean(article.is_featured),
    is_breaking: Boolean(article.is_breaking),
    is_trending: Boolean(article.is_trending),
  };
}

function extractArticles(response) {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data?.items)) return data.data.items;

  return [];
}

export default function useArticles({
  q = '',
  category = '',
  limit = 50,
  sort = 'recent',
} = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchArticles = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await getPublicArticles(
          {
            page: 1,
            limit: Math.min(Number(limit) || 50, 50),
            sort,
            ...(q.trim() ? { q: q.trim() } : {}),
            ...(category ? { category } : {}),
          },
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) return;

        const articles = extractArticles(response);

        setItems(articles.map(normalizeArticle));
      } catch (err) {
        if (
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }

        console.error('Failed to fetch public articles:', err);

        setItems([]);
        setError(
          err?.response?.data?.message ||
          'Unable to load the latest news.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchArticles();

    return () => controller.abort();
  }, [q, category, limit, sort]);

  return {
    items,
    loading,
    error,
  };
}