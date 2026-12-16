
import { useEffect, useState } from 'react';

import axiosInstance from '../api/axiosInstance';
import { SAMPLE_ARTICLES } from '../data/sample';

const sampleFor = (q, category) => {
  return SAMPLE_ARTICLES.filter((article) => {
    const matchesCategory =
      !category ||
      (article.category || '').toLowerCase() === category.toLowerCase();

    const matchesQuery =
      !q ||
      (article.title || '').toLowerCase().includes(q.toLowerCase());

    return matchesCategory && matchesQuery;
  });
};

export default function useArticles({ q = '', category = '' } = {}) {
  const [items, setItems] = useState(() => sampleFor(q, category));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const fetchArticles = async () => {
      setLoading(true);

      try {
        const params = {
          limit: 30,
          ...(q ? { q } : {}),
          ...(category ? { category } : {}),
        };

        const response = await axiosInstance.get('/articles', {
          params,
          signal: controller.signal,
        });

        const data = response.data;

        if (Array.isArray(data)) {
          setItems(
            data.length || q || category
              ? data
              : SAMPLE_ARTICLES
          );
        } else {
          setItems(sampleFor(q, category));
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error('Failed to fetch articles:', error);

        setItems(sampleFor(q, category));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchArticles();

    return () => controller.abort();
  }, [q, category]);

  return {
    items,
    loading,
  };
}
