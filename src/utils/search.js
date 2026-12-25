
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for',
  'from', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'as', 'it',
  'its', 'this', 'that', 'news', 'latest', 'today', 'about', 'after',
  'over', 'into', 'their', 'they', 'them', 'has', 'have', 'had',
  'will', 'would', 'could', 'should',
]);

// ---------------------------------------------------------------
// MULTILINGUAL SEARCH FIELDS
//
// Each group accepts multiple field names.
// This supports existing articles and future translations.
// ---------------------------------------------------------------

const FIELDS = [
  {
    id: 'title',
    paths: [
      'title',
      'title_ml',
      'title_malayalam',
      'title_manglish',
      'manglish_title',
      'title_en',
      'title_english',
      'english_title',

      'search_variants.title',
      'search_variants.title_ml',
      'search_variants.title_manglish',
      'search_variants.title_en',
      'search_variants.title_english',
    ],
    weight: 6,
    label: 'In the headline',
    fuzzy: true,
  },
  {
    id: 'slug',
    paths: [
      'slug',
    ],
    weight: 4,
    label: 'In the article URL',
    fuzzy: true,
  },
  {
    id: 'category',
    paths: [
      'category',
      'category_name',
      'category_manglish',
      'category_en',
      'category_english',

      'search_variants.category',
      'search_variants.category_manglish',
      'search_variants.category_en',
    ],
    weight: 4,
    label: 'Same topic',
    fuzzy: true,
  },
  {
    id: 'excerpt',
    paths: [
      'excerpt',
      'excerpt_manglish',
      'manglish_excerpt',
      'excerpt_en',
      'excerpt_english',
      'english_excerpt',

      'search_variants.excerpt',
      'search_variants.excerpt_manglish',
      'search_variants.excerpt_en',
      'search_variants.excerpt_english',
    ],
    weight: 3,
    label: 'In the summary',
    fuzzy: true,
  },
  {
    id: 'author',
    paths: [
      'author',
      'author_name',
      'author_manglish',
      'author_en',
    ],
    weight: 2,
    label: 'By this author',
    fuzzy: true,
  },
  {
    id: 'tags',
    paths: [
      'tags',
      'tag_names',
      'tag_slugs',
      'tags_text',
      'search_variants.tags',
    ],
    weight: 5,
    label: 'Related topic',
    fuzzy: true,
  },
  {
    id: 'keywords',
    paths: [
      'keywords',
      'search_keywords',
      'search_variants.keywords',
      'search_variants.search_keywords',
    ],
    weight: 3,
    label: 'Related keywords',
    fuzzy: true,
  },
  {
    id: 'content',
    paths: [
      'content',
      'content_blocks',
      'content_manglish',
      'manglish_content',
      'content_en',
      'content_english',
      'english_content',

      'search_variants.content',
      'search_variants.content_manglish',
      'search_variants.content_en',
      'search_variants.content_english',
    ],
    weight: 1,
    label: 'Mentioned in the story',
    fuzzy: false,
  },
];

// Searchable properties inside content blocks and translation objects.
const SEARCHABLE_OBJECT_KEYS = [
  'text',
  'title',
  'heading',
  'subtitle',
  'content',
  'description',
  'caption',
  'label',
  'name',
  'slug',
  'alt',
  'alt_text',
  'items',
  'keywords',
  'value',

  // Nested translation objects
  'ml',
  'malayalam',
  'manglish',
  'en',
  'english',
  'transliteration',
  'translation',
  'variants',
];

// ---------------------------------------------------------------
// BASIC HELPERS
// ---------------------------------------------------------------

export const keyOf = (article) =>
  article?.id ??
  article?.slug ??
  article?.title ??
  '';

export const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    // Remove Latin combining accents without removing Malayalam marks.
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// Malayalam vowel signs and combining marks remain inside words.
export const tokenize = (value) =>
  normalize(value).match(/[\p{L}\p{M}\p{N}]+/gu) || [];

// ---------------------------------------------------------------
// LIGHT ENGLISH STEMMING
//
// Do not apply English stemming rules to Malayalam or Manglish-free
// Unicode text. Manglish is Latin-script text and can be stemmed.
// ---------------------------------------------------------------

const stem = (word) => {
  if (!/^[a-z]+$/i.test(word) || word.length <= 4) {
    return word;
  }

  const value = word.toLowerCase();

  if (value.endsWith('ies') && value.length > 5) {
    return value.slice(0, -3) + 'y';
  }

  if (value.endsWith('ing') && value.length > 5) {
    let base = value.slice(0, -3);

    // running -> run
    if (
      base.length > 2 &&
      base.at(-1) === base.at(-2) &&
      !/[aeiou]/.test(base.at(-1))
    ) {
      base = base.slice(0, -1);
    }

    return base;
  }

  if (value.endsWith('ed') && value.length > 5) {
    let base = value.slice(0, -2);

    // flooded -> flood
    if (
      base.length > 2 &&
      base.at(-1) === base.at(-2) &&
      !/[aeiou]/.test(base.at(-1))
    ) {
      base = base.slice(0, -1);
    }

    return base;
  }

  if (/(ches|shes|xes|zes|sses|oes)$/.test(value)) {
    return value.slice(0, -2);
  }

  if (value.endsWith('s') && !value.endsWith('ss')) {
    return value.slice(0, -1);
  }

  return value;
};

const allowedEdits = (length) =>
  length >= 8 ? 2 : length >= 5 ? 1 : 0;

// ---------------------------------------------------------------
// LEVENSHTEIN DISTANCE
// ---------------------------------------------------------------

function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) {
    return max + 1;
  }

  let previous = Array.from(
    { length: b.length + 1 },
    (_, index) => index
  );

  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;

    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (
          a[i - 1] === b[j - 1] ? 0 : 1
        )
      );

      rowMin = Math.min(rowMin, current[j]);
    }

    if (rowMin > max) {
      return max + 1;
    }

    previous = current;
  }

  return previous[b.length];
}

// ---------------------------------------------------------------
// TOKEN MATCHING
//
// Exact match       = 1.0
// Starts with       = 0.8
// Contains          = 0.6
// Typo close        = 0.5
//
// Fuzzy edit distance is applied to Latin words only.
// ---------------------------------------------------------------

function tokenStrength(token, words, fuzzy) {
  const edits = allowedEdits(token.length);

  let best = 0;

  for (const word of words) {
    if (word === token) {
      return 1;
    }

    if (
      token.length >= 3 &&
      word.startsWith(token)
    ) {
      best = Math.max(best, 0.8);
      continue;
    }

    if (
      token.length >= 4 &&
      word.includes(token)
    ) {
      best = Math.max(best, 0.6);
      continue;
    }

    // Avoid Levenshtein mistakes with Malayalam graphemes.
    const latinWords =
      /^[a-z0-9]+$/i.test(token) &&
      /^[a-z0-9]+$/i.test(word);

    if (
      fuzzy &&
      latinWords &&
      edits > 0 &&
      distance(token, word, edits) <= edits
    ) {
      best = Math.max(best, 0.5);
    }
  }

  return best;
}

// ---------------------------------------------------------------
// EXTRACT SEARCHABLE TEXT
//
// Supports:
// - Normal strings
// - Arrays
// - Tags
// - JSON content blocks
// - Nested translation objects
// ---------------------------------------------------------------

function collectSearchText(value, depth = 0) {
  if (value == null || depth > 7) {
    return [];
  }

  if (typeof value === 'string') {
    const text = value.trim();

    if (!text) {
      return [];
    }

    // Some article content arrives as a JSON string.
    if (
      (text.startsWith('[') || text.startsWith('{')) &&
      text.length > 1
    ) {
      try {
        const parsed = JSON.parse(text);

        if (parsed && typeof parsed === 'object') {
          return collectSearchText(parsed, depth + 1);
        }
      } catch {
        // Treat it as ordinary text if it is not valid JSON.
      }
    }

    return [
      text.replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' '),
    ];
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry) =>
      collectSearchText(entry, depth + 1)
    );
  }

  if (typeof value === 'object') {
    return SEARCHABLE_OBJECT_KEYS.flatMap((key) => {
      if (!(key in value)) {
        return [];
      }

      return collectSearchText(value[key], depth + 1);
    });
  }

  return [];
}

// ---------------------------------------------------------------
// READ NESTED ARTICLE FIELDS
// ---------------------------------------------------------------

function readPath(object, path) {
  return path.split('.').reduce(
    (current, key) => current?.[key],
    object
  );
}

function getFieldTexts(item, paths) {
  return [
    ...new Set(
      paths
        .flatMap((path) =>
          collectSearchText(readPath(item, path))
        )
        .map((text) => normalize(text))
        .filter(Boolean)
    ),
  ];
}

// ---------------------------------------------------------------
// CATEGORY HELPER
// ---------------------------------------------------------------

const getArticleCategory = (article) => {
  const category =
    article?.category_name ??
    article?.category ??
    '';

  if (typeof category === 'string') {
    return category;
  }

  return category?.name || '';
};

// ---------------------------------------------------------------
// FRESHNESS + POPULARITY
// ---------------------------------------------------------------

const freshness = (item) => {
  const time = Date.parse(
    item.published_at || item.created_at || ''
  );

  if (!Number.isFinite(time)) {
    return 0;
  }

  const days = Math.max(
    0,
    (Date.now() - time) / 86400000
  );

  return Math.max(0, 1 - days / 30);
};

const popularity = (item) => {
  const views = Number(
    item.views ?? item.views_count ?? 0
  ) || 0;

  return Math.log10(1 + views) * 0.3 + freshness(item);
};

// ---------------------------------------------------------------
// BUILD SEARCH INDEX
//
// Build once per article list.
// Reuse for every search keystroke.
// ---------------------------------------------------------------

export function buildIndex(items = []) {
  return items.map((item) => {
    const fields = {};
    const phrases = {};

    FIELDS.forEach((field) => {
      const texts = getFieldTexts(item, field.paths);

      phrases[field.id] = texts;

      fields[field.id] = [
        ...new Set(
          texts.flatMap(tokenize).map(stem)
        ),
      ];
    });

    return {
      item,
      fields,
      phrases,
    };
  });
}

// ---------------------------------------------------------------
// SCORE ARTICLE
// ---------------------------------------------------------------

function scoreEntry(entry, tokens, phrase) {
  let score = 0;
  let matched = 0;
  let reason = '';
  let strongest = 0;

  for (const token of tokens) {
    let best = 0;

    for (const field of FIELDS) {
      const value =
        tokenStrength(
          token,
          entry.fields[field.id] || [],
          field.fuzzy
        ) * field.weight;

      if (value > best) {
        best = value;
      }

      if (value > strongest) {
        strongest = value;
        reason = field.label;
      }
    }

    if (best > 0) {
      matched += 1;
    }

    score += best;
  }

  // Exact full-phrase matches get an additional ranking boost.
  if (phrase.length > 3 && tokens.length > 1) {
    const titleMatch = (
      entry.phrases.title || []
    ).some((text) => text.includes(phrase));

    const bodyMatch = [
      ...(entry.phrases.excerpt || []),
      ...(entry.phrases.content || []),
      ...(entry.phrases.keywords || []),
    ].some((text) => text.includes(phrase));

    if (titleMatch) {
      score += 8;
    } else if (bodyMatch) {
      score += 3;
    }
  }

  return {
    score,
    matched,
    reason,
  };
}

// ---------------------------------------------------------------
// TRENDING ARTICLES
// ---------------------------------------------------------------

export function trending(
  items = [],
  count = 6,
  skip = new Set()
) {
  return items
    .filter((article) => !skip.has(keyOf(article)))
    .sort((a, b) => popularity(b) - popularity(a))
    .slice(0, count)
    .map((item) => ({
      item,
      score: 0,
      matched: 0,
      reason: 'Popular right now',
    }));
}

// ---------------------------------------------------------------
// MULTILINGUAL SEARCH
//
// Supported when article objects contain their corresponding
// Malayalam, Manglish and English fields.
//
// Also supports mixed-language queries because each query token
// is checked against every language version.
// ---------------------------------------------------------------

export function searchArticles(
  items = [],
  query = '',
  index = buildIndex(items)
) {
  const raw = tokenize(query).filter(
    (token) => token.length > 1
  );

  const meaningful = raw.filter(
    (token) => !STOP_WORDS.has(token)
  );

  const tokens = [
    ...new Set(
      (meaningful.length ? meaningful : raw)
        .map(stem)
    ),
  ];

  const phrase = normalize(query);

  const scored = tokens.length
    ? index
      .map((entry) => ({
        item: entry.item,
        ...scoreEntry(entry, tokens, phrase),
      }))
      .filter((result) => result.score > 0)
      .map((result) => ({
        ...result,
        score:
          result.score + popularity(result.item),
      }))
      .sort((a, b) => b.score - a.score)
    : [];

  // Every query token must match somewhere for an exact match.
  const matches = scored.filter(
    (result) => result.matched === tokens.length
  );

  const partial = scored.filter(
    (result) => result.matched < tokens.length
  );

  const taken = new Set(
    scored.map((result) => keyOf(result.item))
  );

  const topCategories = new Set(
    matches
      .slice(0, 3)
      .map((result) =>
        normalize(getArticleCategory(result.item))
      )
      .filter(Boolean)
  );

  // Additional articles from the same topic.
  const sameTopic = items
    .filter((article) => {
      if (taken.has(keyOf(article))) {
        return false;
      }

      const category = normalize(
        getArticleCategory(article)
      );

      return category && topCategories.has(category);
    })
    .sort((a, b) => popularity(b) - popularity(a))
    .slice(0, 8)
    .map((item) => ({
      item,
      score: 0,
      matched: 0,
      reason: `More from ${getArticleCategory(item)}`,
    }));

  let related = [...partial, ...sameTopic];

  const fallback =
    matches.length + related.length === 0;

  // Keep the search results page useful when there are few matches.
  const minimum = 6;
  const have = matches.length + related.length;

  if (have < minimum) {
    const seen = new Set([
      ...matches,
      ...related,
    ].map((result) => keyOf(result.item)));

    related = [
      ...related,
      ...trending(
        items,
        minimum - have,
        seen
      ),
    ];
  }

  return {
    terms: raw,
    matches,
    related,
    fallback,
  };
}

// ---------------------------------------------------------------
// CATEGORY PAGE
// ---------------------------------------------------------------

export function categoryFeed(
  items = [],
  category = ''
) {
  const wanted = stem(normalize(category));

  const names = [
    ...new Set(
      items
        .map(getArticleCategory)
        .filter(Boolean)
    ),
  ];

  const closest =
    names.find(
      (name) => stem(normalize(name)) === wanted
    ) ||
    names.find((name) => {
      const candidate = stem(normalize(name));
      const edits = allowedEdits(candidate.length);

      return (
        edits > 0 &&
        distance(candidate, wanted, edits) <= edits
      );
    });

  const own = closest
    ? items.filter(
      (article) =>
        normalize(getArticleCategory(article)) ===
        normalize(closest)
    )
    : [];

  const ownKeys = new Set(own.map(keyOf));

  const found = searchArticles(
    items.filter(
      (article) => !ownKeys.has(keyOf(article))
    ),
    category
  );

  return {
    exact: own.map((item) => ({
      item,
      score: 0,
      matched: 0,
      reason: '',
    })),

    related: [
      ...found.matches,
      ...found.related,
    ],

    label: closest || category,
  };
}
