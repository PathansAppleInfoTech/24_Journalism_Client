
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Link, useParams } from 'react-router-dom';

import Layout from '../components/layout/Layout';
import Sidebar from '../components/home/Sidebar';
import Ad from '../components/common/Ad';
import { Tag } from '../components/common/NewsCard';

import ReadingProgress from '../components/article/ReadingProgress';
import ArticleTools from '../components/article/ArticleTools';
import RelatedStories from '../components/article/RelatedStories';

import useArticles from '../hooks/useArticles';

import {
  getPublicArticle,
  recordArticleView,
} from '../services/publicContentService';

import { FALLBACK_IMAGE } from '../data/sample';
import { formatDateTime } from '../utils/format';

// --------------------------------------------------
// API IMAGE CONFIGURATION
// Uses VITE_API only. No /api suffix.
// --------------------------------------------------

const API_ORIGIN = String(
  import.meta.env.VITE_API || ''
).replace(/\/+$/, '');

const getImageUrl = (imageUrl) => {
  if (!imageUrl) return FALLBACK_IMAGE;

  // Preserve external, data and blob URLs.
  if (
    /^(https?:)?\/\//i.test(imageUrl) ||
    /^(data:|blob:)/i.test(imageUrl)
  ) {
    return imageUrl;
  }

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

// --------------------------------------------------
// TEXT SETTINGS
// --------------------------------------------------

const TEXT_SIZES = [
  'text-[1.1rem]',
  'text-[1.25rem]',
  'text-[1.4rem]',
];

// --------------------------------------------------
// PARSE DATABASE CONTENT BLOCKS
// --------------------------------------------------

const parseContentBlocks = (article) => {
  if (!article) return [];

  let blocks = article.content_blocks;

  // Sometimes content_blocks may arrive as JSON string.
  if (typeof blocks === 'string') {
    try {
      blocks = JSON.parse(blocks);
    } catch {
      blocks = [];
    }
  }

  // Prefer the dedicated content_blocks field.
  if (Array.isArray(blocks) && blocks.length > 0) {
    return blocks
      .filter((block) => block && typeof block === 'object')
      .map((block) => ({
        ...block,
        type: String(block.type || 'paragraph').toLowerCase(),
        text: String(block.text ?? block.content ?? ''),
      }))
      .filter((block) => block.text.trim() || Array.isArray(block.items));
  }

  // Fall back to the content column.
  let content = article.content;

  // Already parsed as an array.
  if (Array.isArray(content)) {
    blocks = content;
  } else if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);

      if (Array.isArray(parsed)) {
        blocks = parsed;
      } else {
        blocks = null;
      }
    } catch {
      blocks = null;
    }
  }

  // JSON content blocks fallback.
  if (Array.isArray(blocks)) {
    return blocks
      .filter((block) => block && typeof block === 'object')
      .map((block) => ({
        ...block,
        type: String(block.type || 'paragraph').toLowerCase(),
        text: String(block.text ?? block.content ?? ''),
      }))
      .filter((block) => block.text.trim() || Array.isArray(block.items));
  }

  // If content is plain text, convert each line into paragraphs.
  if (typeof content === 'string' && content.trim()) {
    return content
      .split(/\n+/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => ({
        type: 'paragraph',
        text,
      }));
  }

  return [];
};

// --------------------------------------------------
// NORMALIZE ARTICLE DATABASE FIELDS
// --------------------------------------------------

const normalizeArticle = (article) => {
  if (!article) return null;

  return {
    ...article,

    // Category
    category:
      article.category_name ||
      article.category ||
      'News',

    category_slug:
      article.category_slug || '',

    // Author
    author:
      article.author_name ||
      article.author ||
      '24 Journalism Desk',

    // Images
    featured_image: getImageUrl(
      article.featured_image_url ||
      article.featured_image
    ),

    featured_image_thumb: getImageUrl(
      article.featured_image_thumb_url ||
      article.featured_image_thumb
    ),

    // Views
    views: Number(
      article.views_count ??
      article.views ??
      0
    ),

    // Content
    content_blocks: parseContentBlocks(article),
  };
};

// --------------------------------------------------
// RENDER CONTENT BLOCKS
// --------------------------------------------------

function ArticleContent({
  blocks = [],
  readAlso,
  textSize,
}) {
  if (!blocks.length) {
    return (
      <p className="py-8 text-sm text-steel">
        Article content is currently unavailable.
      </p>
    );
  }

  const readAlsoIndex = Math.min(2, blocks.length - 1);

  return (
    <div
      className={`max-w-[68ch] font-serif leading-[1.75] text-ink transition-[font-size] duration-200 ${textSize}`}
    >
      {blocks.map((block, index) => {
        const type = String(
          block.type || 'paragraph'
        ).toLowerCase();

        const text = block.text || '';

        let contentElement;

        // PARAGRAPH
        if (type === 'paragraph') {
          contentElement = (
            <p className="mb-6 whitespace-pre-line">
              {text}
            </p>
          );
        }

        // MAIN HEADING
        else if (
          type === 'heading' ||
          type === 'h2'
        ) {
          contentElement = (
            <h2 className="mb-5 mt-10 font-serif text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
              {text}
            </h2>
          );
        }

        // SUBHEADING
        else if (
          type === 'subheading' ||
          type === 'h3'
        ) {
          contentElement = (
            <h3 className="mb-4 mt-8 font-serif text-xl font-bold leading-snug text-ink sm:text-2xl">
              {text}
            </h3>
          );
        }

        // QUOTE
        else if (
          type === 'quote' ||
          type === 'blockquote'
        ) {
          contentElement = (
            <blockquote className="my-8 border-l-4 border-signal bg-fog px-6 py-5 font-serif text-xl italic leading-relaxed text-ink-2">
              {text}
            </blockquote>
          );
        }

        // LIST BLOCKS (when the block contains items)
        else if (
          (type === 'bullet_list' ||
            type === 'unordered_list' ||
            type === 'ordered_list' ||
            type === 'list') &&
          Array.isArray(block.items)
        ) {
          const ListTag =
            type === 'ordered_list' ? 'ol' : 'ul';

          contentElement = (
            <ListTag
              className={`mb-7 ml-6 space-y-2 ${
                ListTag === 'ol'
                  ? 'list-decimal'
                  : 'list-disc'
              }`}
            >
              {block.items.map((entry, itemIndex) => (
                <li key={itemIndex} className="pl-1">
                  {typeof entry === 'string'
                    ? entry
                    : entry.text || ''}
                </li>
              ))}
            </ListTag>
          );
        }

        // Unknown text-based block: display safely as a paragraph.
        else if (text.trim()) {
          contentElement = (
            <p className="mb-6 whitespace-pre-line">
              {text}
            </p>
          );
        }

        else {
          contentElement = null;
        }

        return (
          <Fragment key={block.id || index}>
            {contentElement}

            {/* READ ALSO */}
            {readAlso &&
              index === readAlsoIndex && (
                <aside className="my-9 border-l-4 border-signal pl-5 font-sans">
                  <p className="text-sm font-bold text-signal">
                    Read also
                  </p>

                  <Link
                    to={'/news/' + readAlso.slug}
                    className="mt-1 block font-serif text-xl font-bold leading-snug text-ink decoration-1 underline-offset-4 hover:underline"
                  >
                    {readAlso.title}
                  </Link>
                </aside>
              )}
          </Fragment>
        );
      })}
    </div>
  );
}

// --------------------------------------------------
// MAIN ARTICLE PAGE
// --------------------------------------------------

export default function Article() {
  const { slug } = useParams();

  const [item, setItem] = useState(null);
  const [articleLoading, setArticleLoading] = useState(true);
  const [articleError, setArticleError] = useState('');
  const [textStep, setTextStep] = useState(1);

  const articleRef = useRef(null);
  const viewedIds = useRef(new Set());

  // Live articles for related content.
  const {
    items = [],
  } = useArticles();

  // --------------------------------------------------
  // FETCH ARTICLE
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const fetchArticle = async () => {
      setItem(null);
      setArticleError('');
      setArticleLoading(true);
      setTextStep(1);

      window.scrollTo({
        top: 0,
        behavior: 'auto',
      });

      try {
        const response = await getPublicArticle(slug, {
          signal: controller.signal,
        });

        const article =
          response?.data?.article ||
          response?.data?.data?.article ||
          null;

        if (!article) {
          throw new Error('Article not found.');
        }

        if (!active) return;

        setItem(article);
        setArticleLoading(false);

        // Record article view.
        const articleId = Number(article.id);

        if (
          articleId &&
          !viewedIds.current.has(articleId)
        ) {
          viewedIds.current.add(articleId);

          recordArticleView(articleId).catch((error) => {
            console.error(
              'Failed to record article view:',
              error
            );
          });
        }
      } catch (error) {
        if (
          !active ||
          error?.name === 'CanceledError' ||
          error?.code === 'ERR_CANCELED'
        ) {
          return;
        }

        console.error(
          'Article loading failed:',
          error
        );

        const message =
          error?.response?.status === 404
            ? 'This article could not be found.'
            : error?.response?.data?.message ||
              error?.message ||
              'Unable to load this article. Please try again.';

        setArticleError(message);
        setArticleLoading(false);
      }
    };

    if (slug) {
      fetchArticle();
    } else {
      setArticleError('Invalid article URL.');
      setArticleLoading(false);
    }

    return () => {
      active = false;
      controller.abort();
    };
  }, [slug]);

  // --------------------------------------------------
  // NORMALIZE CURRENT ARTICLE
  // --------------------------------------------------

  const displayItem = useMemo(
    () => normalizeArticle(item),
    [item]
  );

  // --------------------------------------------------
  // NORMALIZE ARTICLE LIST
  // --------------------------------------------------

  const articlePool = useMemo(() => {
    const resolved = items.map(normalizeArticle);

    if (
      displayItem &&
      !resolved.some(
        (article) =>
          article.id === displayItem.id ||
          article.slug === displayItem.slug
      )
    ) {
      resolved.unshift(displayItem);
    }

    return resolved.filter(Boolean);
  }, [items, displayItem]);

  // --------------------------------------------------
  // RELATED ARTICLES
  // --------------------------------------------------

  const others = useMemo(
    () =>
      articlePool.filter(
        (article) => article.slug !== slug
      ),
    [articlePool, slug]
  );

  const category = (
    displayItem?.category || ''
  ).toLowerCase();

  const readAlso =
    others.find(
      (article) =>
        category &&
        (article.category || '').toLowerCase() === category
    ) || others[0];

  // --------------------------------------------------
  // READING TIME
  // --------------------------------------------------

  const contentText = (
    displayItem?.content_blocks || []
  )
    .map((block) => block.text || '')
    .join(' ');

  const words = contentText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const readMinutes = Math.max(
    1,
    Math.ceil(words / 200)
  );

  const author =
    displayItem?.author || '24 Journalism Desk';

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (articleLoading) {
    return (
      <Layout tickerItems={articlePool}>
        <div className="wrap py-14">
          <div
            className="max-w-3xl animate-pulse space-y-4"
            aria-label="Loading story"
          >
            <div className="h-4 w-24 rounded bg-fog" />
            <div className="h-12 w-full rounded bg-fog" />
            <div className="h-12 w-4/5 rounded bg-fog" />

            <div className="mt-8 aspect-video w-full rounded bg-fog" />

            <div className="h-4 w-full rounded bg-fog" />
            <div className="h-4 w-5/6 rounded bg-fog" />
            <div className="h-4 w-4/5 rounded bg-fog" />
          </div>
        </div>
      </Layout>
    );
  }

  // --------------------------------------------------
  // ERROR STATE
  // --------------------------------------------------

  if (articleError || !displayItem) {
    return (
      <Layout tickerItems={articlePool}>
        <div className="wrap py-20">
          <div className="mx-auto max-w-xl rounded-xl border border-line bg-white px-6 py-14 text-center">
            <h1 className="font-serif text-3xl font-bold text-ink">
              Story unavailable
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-steel">
              {articleError ||
                'The requested article is not available.'}
            </p>

            <Link
              to="/"
              className="mt-7 inline-flex rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-signal"
            >
              Back to homepage
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  // --------------------------------------------------
  // ARTICLE PAGE
  // --------------------------------------------------

  return (
    <Layout tickerItems={articlePool}>
      <ReadingProgress targetRef={articleRef} />

      <div className="wrap grid items-start gap-12 py-8 lg:py-10 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-14">

        {/* MAIN ARTICLE */}
        <article ref={articleRef} className="min-w-0">

          {/* CATEGORY */}
          <Tag>
            {displayItem.category}
          </Tag>

          {/* TITLE */}
          <h1 className="mb-5 mt-3 max-w-[22ch] font-serif text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
            {displayItem.title}
          </h1>

          {/* SUBTITLE */}
          {displayItem.subtitle && (
            <p className="mb-6 max-w-[65ch] text-lg leading-relaxed text-steel">
              {displayItem.subtitle}
            </p>
          )}

          {/* FEATURED IMAGE */}
          <figure className="mb-9">
            <img
              src={displayItem.featured_image}
              alt={
                displayItem.image_alt_text ||
                displayItem.title ||
                ''
              }
              fetchPriority="high"
              onError={(event) => {
                event.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="aspect-video w-full rounded-sm object-contain"
            />

            {displayItem.image_caption && (
              <figcaption className="mt-2.5 text-sm text-steel">
                {displayItem.image_caption}
              </figcaption>
            )}

            {displayItem.image_credit && (
              <p className="mt-1 text-xs text-slate-400">
                Image credit: {displayItem.image_credit}
              </p>
            )}
          </figure>

          {/* EXCERPT */}
          {displayItem.excerpt && (
            <p className="mb-7 max-w-[56ch] font-serif text-xl leading-relaxed text-ink-2 lg:text-2xl">
              {displayItem.excerpt}
            </p>
          )}

          {/* AUTHOR + DATE + TOOLS */}
          <div className="my-7 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">

            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">
                {author.trim()[0]?.toUpperCase() || 'J'}
              </span>

              <p className="text-sm leading-snug text-steel">
                <span className="block font-bold text-ink">
                  {author}
                </span>

                <time dateTime={displayItem.published_at || ''}>
                  {formatDateTime(displayItem.published_at)}
                </time>

                <span className="mx-2 inline-block size-1 rounded-full bg-current align-middle opacity-50" />

                {readMinutes} min read
              </p>
            </div>

            <ArticleTools
              item={displayItem}
              textStep={textStep}
              onTextStep={() =>
                setTextStep(
                  (step) => (step + 1) % TEXT_SIZES.length
                )
              }
            />
          </div>

          {/* STRUCTURED DATABASE CONTENT */}
          <ArticleContent
            blocks={displayItem.content_blocks}
            readAlso={readAlso}
            textSize={TEXT_SIZES[textStep]}
          />

          {/* ARTICLE INLINE AD */}
          <Ad
            placement="article_inline"
            className="mt-10"
          />

        </article>

        {/* SIDEBAR */}
        <Sidebar
          items={others}
          mostRead={[...others]
            .sort(
              (a, b) =>
                Number(b.views || 0) -
                Number(a.views || 0)
            )
            .slice(0, 5)}
        />

      </div>

      {/* RELATED STORIES */}
      <div className="wrap pb-16">
        <RelatedStories
          current={displayItem}
          items={articlePool}
          exclude={readAlso?.slug}
        />
      </div>

    </Layout>
  );
}
