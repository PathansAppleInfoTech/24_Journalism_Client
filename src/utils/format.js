export const formatLongDate = (d = new Date()) =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatDate = (d) =>
  new Date(d || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (d) => new Date(d || Date.now()).toLocaleString('en-IN');

export function timeAgo(d) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d || Date.now())) / 1000));
  for (const [label, size] of [['d', 86400], ['h', 3600], ['m', 60]]) {
    if (s >= size) return `${Math.floor(s / size)}${label} ago`;
  }
  return 'Just now';
}
