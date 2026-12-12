const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'from',
  'with', 'by', 'is', 'are', 'was', 'were', 'be', 'as', 'it', 'its', 'this',
  'that', 'news', 'latest', 'today', 'about', 'after', 'over',
]);

// field weights: headline matters most, full text least
const FIELDS = [
  { key: 'title', weight: 6, label: 'In the headline', fuzzy: true },
  { key: 'category', weight: 4, label: 'Same topic', fuzzy: true },
  { key: 'excerpt', weight: 3, label: 'In the summary', fuzzy: true },
  { key: 'author', weight: 2, label: 'By this author', fuzzy: true },
  { key: 'content', weight: 1, label: 'Mentioned in the story', fuzzy: false },
];

export const keyOf = (article) => article.id || article.slug;

export const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

// \p{M} keeps Malayalam vowel signs inside words
export const tokenize = (value) =>
  normalize(value).match(/[\p{L}\p{M}\p{N}]+/gu) || [];

// light stemming: sports -> sport, floods -> flood, flooded -> flood
const stem = (word) => (word.length > 4 ? word.replace(/(ing|ed|es|s)$/, '') : word);

const allowedEdits = (length) => (length >= 7 ? 2 : length >= 4 ? 1 : 0);

// Levenshtein distance that gives up early once it passes `max`
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;

    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      rowMin = Math.min(rowMin, current[j]);
    }

    if (rowMin > max) return max + 1;
    previous = current;
  }

  return previous[b.length];
}

// 1 = exact word, 0.8 = word starts with it, 0.6 = contains it, 0.5 = typo-close
function tokenStrength(token, words, fuzzy) {
  const edits = allowedEdits(token.length);
  let best = 0;

  for (const word of words) {
    if (word === token) return 1;

    if (token.length >= 3 && word.startsWith(token)) best = Math.max(best, 0.8);
    else if (token.length >= 4 && word.includes(token)) best = Math.max(best, 0.6);
    else if (fuzzy && edits && distance(token, word, edits) <= edits) best = Math.max(best, 0.5);
  }

  return best;
}

const freshness = (item) => {
  const time = Date.parse(item.published_at);
  if (!time) return 0;
  const days = (Date.now() - time) / 86400000;
  return Math.max(0, 1 - days / 30);
};

const popularity = (item) =>
  Math.log10(1 + (Number(item.views) || 0)) * 0.3 + freshness(item);

// ---------------------------------------------------------------
// Build once per article list, reuse for every keystroke
// ---------------------------------------------------------------
export function buildIndex(items = []) {
  return items.map((item) => {
    const fields = {};
    FIELDS.forEach(({ key }) => {
      fields[key] = [...new Set(tokenize(item[key]).map(stem))];
    });

    return {
      item,
      fields,
      title: normalize(item.title),
      body: normalize(`${item.excerpt || ''} ${item.content || ''}`),
    };
  });
}

function scoreEntry(entry, tokens, phrase) {
  let score = 0;
  let matched = 0;
  let reason = '';
  let strongest = 0;

  for (const token of tokens) {
    let best = 0;

    for (const field of FIELDS) {
      const value =
        tokenStrength(token, entry.fields[field.key], field.fuzzy) * field.weight;

      if (value > best) best = value;
      if (value > strongest) {
        strongest = value;
        reason = field.label;
      }
    }

    if (best > 0) matched += 1;
    score += best;
  }

  if (phrase.length > 3 && tokens.length > 1) {
    if (entry.title.includes(phrase)) score += 8;
    else if (entry.body.includes(phrase)) score += 3;
  }

  return { score, matched, reason };
}

export function trending(items = [], count = 6, skip = new Set()) {
  return items
    .filter((article) => !skip.has(keyOf(article)))
    .sort((a, b) => popularity(b) - popularity(a))
    .slice(0, count)
    .map((item) => ({ item, score: 0, matched: 0, reason: 'Popular right now' }));
}

// ---------------------------------------------------------------
// Search: never returns an empty page when there are articles
// ---------------------------------------------------------------
export function searchArticles(items = [], query = '', index = buildIndex(items)) {
  const raw = tokenize(query).filter((token) => token.length > 1);
  const meaningful = raw.filter((token) => !STOP_WORDS.has(token));
  const tokens = (meaningful.length ? meaningful : raw).map(stem);
  const phrase = normalize(query).trim();

  const scored = tokens.length
    ? index
        .map((entry) => ({ item: entry.item, ...scoreEntry(entry, tokens, phrase) }))
        .filter((result) => result.score > 0)
        .map((result) => ({ ...result, score: result.score + popularity(result.item) }))
        .sort((a, b) => b.score - a.score)
    : [];

  // every word matched somewhere = a real match, otherwise related
  const matches = scored.filter((result) => result.matched === tokens.length);
  const partial = scored.filter((result) => result.matched < tokens.length);

  const taken = new Set(scored.map((result) => keyOf(result.item)));
  const topCategories = new Set(
    matches.slice(0, 3).map((result) => normalize(result.item.category)).filter(Boolean),
  );

  // more from the same topic as the best matches
  const sameTopic = items
    .filter((a) => !taken.has(keyOf(a)) && topCategories.has(normalize(a.category)))
    .sort((a, b) => popularity(b) - popularity(a))
    .slice(0, 8)
    .map((item) => ({
      item,
      score: 0,
      matched: 0,
      reason: `More from ${item.category}`,
    }));

  let related = [...partial, ...sameTopic];
  const fallback = matches.length + related.length === 0;

  // pad with popular stories so the page never feels thin
  const minimum = 6;
  const have = matches.length + related.length;
  if (have < minimum) {
    const seen = new Set([...matches, ...related].map((result) => keyOf(result.item)));
    related = [...related, ...trending(items, minimum - have, seen)];
  }

  return { terms: raw, matches, related, fallback };
}

// ---------------------------------------------------------------
// Category page: the category's own stories first, related after
// ---------------------------------------------------------------
export function categoryFeed(items = [], category = '') {
  const wanted = stem(normalize(category).trim());
  const names = [...new Set(items.map((a) => a.category).filter(Boolean))];

  // exact name, or a close spelling / plural of one
  const closest =
    names.find((name) => stem(normalize(name).trim()) === wanted) ||
    names.find((name) => {
      const candidate = stem(normalize(name).trim());
      const edits = allowedEdits(candidate.length);
      return edits > 0 && distance(candidate, wanted, edits) <= edits;
    });

  const own = closest ? items.filter((a) => a.category === closest) : [];
  const ownKeys = new Set(own.map(keyOf));

  const found = searchArticles(
    items.filter((a) => !ownKeys.has(keyOf(a))),
    category,
  );

  return {
    exact: own.map((item) => ({ item, score: 0, matched: 0, reason: '' })),
    related: [...found.matches, ...found.related],
    label: closest || category,
  };
}