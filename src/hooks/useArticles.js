import { useEffect, useState } from 'react';
import { api } from '../api';
import { SAMPLE_ARTICLES } from '../data/sample';

const sampleFor = (q, category) =>
  SAMPLE_ARTICLES.filter((a) =>
    (!category || (a.category || '').toLowerCase() === category.toLowerCase()) &&
    (!q || a.title.toLowerCase().includes(q.toLowerCase())));

export default function useArticles({ q = '', category = '' } = {}) {
  const [items, setItems] = useState(sampleFor(q, category));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true);
    const qs = new URLSearchParams({ limit: 30 });
    if (q) qs.set('q', q);
    if (category) qs.set('category', category);
    api('/articles?' + qs)
      .then((d) => { if (live && Array.isArray(d)) setItems(d.length || q || category ? d : SAMPLE_ARTICLES); })
      .catch(() => { if (live) setItems(sampleFor(q, category)); })
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [q, category]);

  return { items, loading };
}
