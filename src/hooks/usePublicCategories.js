import { useEffect, useState } from 'react';

import {
  getPublicCategories,
  getPublicNavigationCategories,
} from '../services/user/publicContentService';

export default function usePublicCategories({
  navigationOnly = false,
} = {}) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      setLoading(true);
      setError('');

      try {
        const request = navigationOnly
          ? getPublicNavigationCategories
          : getPublicCategories;

        const response = await request({
          signal: controller.signal,
        });

        const data = response?.data;

        const rows =
          data?.data?.categories ||
          data?.categories ||
          [];

        if (!controller.signal.aborted) {
          setCategories(
            rows.map((category) => ({
              ...category,
              id: category.id,
              name: category.name,
              slug: category.slug,
              article_count: Number(category.article_count || 0),
            }))
          );
        }
      } catch (err) {
        if (
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED'
        ) {
          return;
        }

        console.error('Failed to fetch categories:', err);

        setCategories([]);
        setError(
          err?.response?.data?.message ||
          'Unable to load categories.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCategories();

    return () => controller.abort();
  }, [navigationOnly]);

  return {
    categories,
    loading,
    error,
  };
}