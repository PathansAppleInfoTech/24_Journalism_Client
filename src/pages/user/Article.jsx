
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Link, useParams } from 'react-router-dom';

import Layout from '../../components/user/layout/Layout';
import Sidebar from '../../components/user/home/Sidebar';
import Ad from '../../components/user/common/Ad';
import { Tag } from '../../components/user/common/NewsCard';

import ReadingProgress from '../../components/user/article/ReadingProgress';
import ArticleTools from '../../components/user/article/ArticleTools';
import RelatedStories from '../../components/user/article/RelatedStories';

import useArticles from '../../hooks/useArticles';

import {
  getPublicArticle,
  recordArticleView,
} from '../../services/user/publicContentService';

import { FALLBACK_IMAGE } from '../../data/sample';
import { formatDateTime } from '../../utils/format';


// --------------------------------------------------
// API IMAGE CONFIGURATION
// Uses VITE_API only. No /api suffix.
// --------------------------------------------------

const API_ORIGIN = String(
  import.meta.env.VITE_API || ''
).replace(/\/+$/, '');

const getImageUrl = (imageUrl) => {
  if (!imageUrl) return FALLBACK_IMAGE;

  if (/^(https?:)?\/\//i.test(imageUrl)) {
    return imageUrl.startsWith('//') ? `https:${imageUrl}` : imageUrl;
  }

  if (/^(data:|blob:)/i.test(imageUrl)) return imageUrl;

  const imagePath = imageUrl.startsWith('/')
    ? imageUrl
    : `/${imageUrl}`;

  return `${API_ORIGIN}${imagePath}`;
};

// Build absolute URLs for canonical and social-preview metadata.
// Local uploaded media should resolve against the API origin; article links
// should resolve against the public website origin.
const toAbsoluteUrl = (value, baseOrigin) => {
  if (!value || typeof value !== 'string') return '';

  const raw = value.trim();
  if (!raw) return '';

  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  if (/^(data:|blob:)/i.test(raw)) return '';

  try {
    const base = baseOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return base ? new URL(raw, `${base.replace(/\/+$/, '')}/`).toString() : '';
  } catch {
    return '';
  }
};

const upsertMetaTag = (attribute, key, content) => {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);

  if (!content) {
    tag?.remove();
    return;
  }

  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }

  tag.setAttribute('content', String(content));
};

const upsertCanonicalLink = (href) => {
  if (!href) return;

  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }

  link.setAttribute('href', href);
};

// --------------------------------------------------
// TEXT SETTINGS
// --------------------------------------------------

const TEXT_SIZE_STEPS = 3;

// Give shorter stories a slightly more spacious reading size, while keeping
// very long stories comfortable to scan. The toolbar still offers three sizes.
const ARTICLE_TEXT_SIZE_PRESETS = {
  short: [
    'text-[1.28rem]',
    'text-[1.4rem]',
    'text-[1.52rem]',
  ],
  medium: [
    'text-[1.24rem]',
    'text-[1.36rem]',
    'text-[1.48rem]',
  ],
  long: [
    'text-[1.2rem]',
    'text-[1.32rem]',
    'text-[1.44rem]',
  ],
};

const getArticleTextSize = (wordCount, step = 1) => {
  const lengthGroup = wordCount <= 260
    ? 'short'
    : wordCount <= 850
      ? 'medium'
      : 'long';

  return ARTICLE_TEXT_SIZE_PRESETS[lengthGroup][step] ||
    ARTICLE_TEXT_SIZE_PRESETS[lengthGroup][1];
};

// Similar to the responsive headline sizing used on story cards: long
// Malayalam headlines step down gradually instead of wrapping too heavily.
const getArticleTitleFontSize = (title) => {
  const normalized = String(title || '').replace(/\s+/g, ' ').trim();
  const characterCount = Array.from(normalized).length;
  const wordCount = normalized ? normalized.split(' ').length : 0;

  if (characterCount > 105 || wordCount > 15) {
    return 'clamp(1.55rem, 2.2vw, 2.05rem)';
  }

  if (characterCount > 78 || wordCount > 11) {
    return 'clamp(1.7rem, 2.45vw, 2.25rem)';
  }

  if (characterCount > 48 || wordCount > 7) {
    return 'clamp(1.9rem, 2.8vw, 2.45rem)';
  }

  return 'clamp(2.1rem, 3.15vw, 2.75rem)';
};

// --------------------------------------------------
// PARSE DATABASE CONTENT BLOCKS
// Supports paragraph, heading, subheading, image, quote,
// list, video, embed, callout and divider blocks.
// --------------------------------------------------

const normalizeBlockType = (value) => {
  const type = String(value || 'paragraph')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  const aliases = {
    h1: 'heading',
    h2: 'heading',
    title: 'heading',
    h3: 'subheading',
    image_block: 'image',
    images: 'image',
    videos: 'video',
    embeds: 'embed',
    horizontal_rule: 'divider',
    separator: 'divider',
    unordered: 'unordered_list',
    ordered: 'ordered_list',
  };

  return aliases[type] || type;
};

const asText = (value) => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
};

const normalizeBlock = (block) => {
  if (!block || typeof block !== 'object') return null;

  const type = normalizeBlockType(block.type);
  const text = asText(
    block.text ?? block.content ?? block.description ??
    (['heading', 'subheading'].includes(type) ? block.title : '') ?? ''
  );
  const items = Array.isArray(block.items) ? block.items : undefined;

  return {
    ...block,
    type,
    text,
    ...(items ? { items } : {}),
  };
};

const hasBlockPayload = (block) => {
  if (!block) return false;
  if (block.text.trim()) return true;
  if (Array.isArray(block.items) && block.items.length) return true;

  // These blocks can be meaningful even without a text field.
  if (['divider', 'hr'].includes(block.type)) return true;
  if (
    ['image', 'video', 'embed'].includes(block.type) &&
    (block.src || block.url || block.image_url || block.video_url ||
      block.embed_url || block.iframe_url || block.media || block.file ||
      block.image || block.video || block.embed || block.html || block.media_id)
  ) return true;
  if (block.type === 'callout' && block.title) return true;

  return false;
};

const parseContentBlocks = (article) => {
  if (!article) return [];

  let blocks = article.content_blocks;

  // The API may return content_blocks as a JSON string.
  if (typeof blocks === 'string') {
    try {
      blocks = JSON.parse(blocks);
    } catch {
      blocks = [];
    }
  }

  if (Array.isArray(blocks) && blocks.length > 0) {
    return blocks
      .map(normalizeBlock)
      .filter(hasBlockPayload);
  }

  // Fall back to the legacy content column.
  const content = article.content;

  if (Array.isArray(content)) {
    blocks = content;
  } else if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);
      blocks = Array.isArray(parsed) ? parsed : null;
    } catch {
      blocks = null;
    }
  }

  if (Array.isArray(blocks)) {
    return blocks
      .map(normalizeBlock)
      .filter(hasBlockPayload);
  }

  // Plain-text legacy articles become paragraph blocks.
  if (typeof content === 'string' && content.trim()) {
    return content
      .split(/\n\s*\n+/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => ({ type: 'paragraph', text }));
  }

  return [];
};

// Resolve local uploads against the API origin while preserving valid
// absolute, blob and data URLs.
const resolveMediaUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return '';

  const raw = value.trim();

  if (/^(https?:)?\/\//i.test(raw)) {
    return raw.startsWith('//') ? `https:${raw}` : raw;
  }

  if (/^(blob:|data:)/i.test(raw)) return raw;
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return '';

  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${API_ORIGIN}${path}`;
};

const resolveEmbedUrl = (value) => {
  const resolved = resolveMediaUrl(value);
  if (!resolved) return '';

  try {
    const parsed = new URL(resolved, window.location.origin);
    return ['http:', 'https:'].includes(parsed.protocol)
      ? parsed.toString()
      : '';
  } catch {
    return '';
  }
};

const getYouTubeOrVimeoEmbedUrl = (value) => {
  const safeUrl = resolveEmbedUrl(value);
  if (!safeUrl) return '';

  try {
    const url = new URL(safeUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : '';
    }

    if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
      const id = url.searchParams.get('v') ||
        url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : safeUrl;
    }

    if (host.endsWith('vimeo.com')) {
      const id = url.pathname.split('/').filter(Boolean).pop();
      return id && /^\d+$/.test(id)
        ? `https://player.vimeo.com/video/${id}`
        : safeUrl;
    }

    return safeUrl;
  } catch {
    return '';
  }
};

const getBlockImageSource = (block) =>
  resolveMediaUrl(
    block.src ||
    block.url ||
    block.image_url ||
    block.imageUrl ||
    block.media_url ||
    block.media?.url || (typeof block.media === 'string' ? block.media : '') ||
    block.image?.url || (typeof block.image === 'string' ? block.image : '') ||
    block.file?.url ||
    ''
  );

const getBlockVideoSource = (block) => {
  const raw =
    block.video_url ||
    block.src ||
    block.url ||
    block.media_url ||
    block.media?.url || (typeof block.media === 'string' ? block.media : '') ||
    block.video?.url || (typeof block.video === 'string' ? block.video : '') ||
    block.file?.url ||
    block.embed_url ||
    '';

  const source = resolveMediaUrl(raw);
  if (!source) return { kind: 'missing', src: '' };

  const mimeType = String(
    block.mime_type || block.mimeType || block.media?.mime_type || ''
  ).toLowerCase();
  const isVideoFile =
    /\.(mp4|webm|ogg|mov|m4v|m3u8)(?:[?#].*)?$/i.test(source) ||
    /^(blob:|data:)/i.test(source) ||
    mimeType.startsWith('video/') ||
    String(block.media_type || '').toLowerCase() === 'video';

  if (isVideoFile) {
    return { kind: 'file', src: source };
  }

  return {
    kind: 'embed',
    src: getYouTubeOrVimeoEmbedUrl(source),
  };
};

const getEmbedSource = (block) => {
  let raw =
    block.embed_url ||
    block.embedCode ||
    block.embed_code ||
    block.code ||
    block.iframe_url ||
    block.url ||
    block.src ||
    (typeof block.embed === 'string' ? block.embed : block.embed?.url) ||
    '';

  // Some editors store an iframe snippet. Extract only its src; never
  // inject arbitrary HTML into the page.
  if (typeof raw === 'string' && /<iframe/i.test(raw)) {
    raw = raw.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1] || '';
  }

  if (!raw && typeof block.html === 'string') {
    raw = block.html.match(/<iframe[^>]+src=["']([^"']+)["']/i)?.[1] || '';
  }

  return getYouTubeOrVimeoEmbedUrl(raw) || resolveEmbedUrl(raw);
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

function ArticleContent({ blocks = [], textSize }) {
  if (!blocks.length) {
    return (
      <p className="w-full py-8 text-sm text-steel">
        Article content is currently unavailable.
      </p>
    );
  }


  const renderParagraphs = (text, keyPrefix) => {
    const paragraphs = String(text || '')
      .split(/\n\s*\n+/)
      .map((part) => part.trim())
      .filter(Boolean);

    if (!paragraphs.length) return null;

    return paragraphs.map((paragraph, paragraphIndex) => (
      <p
        key={`${keyPrefix}-${paragraphIndex}`}
        className="mb-6 w-full whitespace-pre-line break-words leading-[1.9]"
      >
        {paragraph}
      </p>
    ));
  };

  const renderList = (block, index) => {
    const listStyle = String(block.list_type || block.listType || block.style || '').toLowerCase();
    const isOrdered =
      ['ordered_list', 'numbered_list'].includes(block.type) ||
      block.ordered === true ||
      ['ordered', 'numbered', 'decimal'].includes(listStyle);
    const ListTag = isOrdered ? 'ol' : 'ul';
    const entries = Array.isArray(block.items) && block.items.length
      ? block.items
      : String(block.text || '')
        .split(/\n+/)
        .map((entry) => entry.trim())
        .filter(Boolean);

    if (!entries.length) return null;

    return (
      <ListTag
        className={`mb-7 mt-2 w-full space-y-2 pl-7 leading-[1.9] marker:font-semibold marker:text-signal ${isOrdered ? 'list-decimal' : 'list-disc'
          }`}
      >
        {entries.map((entry, itemIndex) => {
          const value = typeof entry === 'string'
            ? entry
            : asText(entry?.text ?? entry?.content ?? entry?.label);

          return value ? (
            <li key={`${index}-${itemIndex}`} className="pl-1">
              {value}
            </li>
          ) : null;
        })}
      </ListTag>
    );
  };

  const renderBlock = (block, index) => {
    const type = normalizeBlockType(block.type);
    const text = asText(block.text ?? block.content ?? '');
    const key = block.id || `${type}-${index}`;

    switch (type) {
      case 'paragraph':
        return renderParagraphs(text, key);

      case 'heading':
        return text.trim() ? (
          <h2 className="mb-4 mt-9 w-full break-words font-serif text-xl font-bold leading-[1.5] text-ink sm:text-2xl">
            {text}
          </h2>
        ) : null;

      case 'subheading':
        return text.trim() ? (
          <h3 className="mb-3 mt-7 w-full break-words font-serif text-lg font-bold leading-[1.55] text-ink sm:text-xl">
            {text}
          </h3>
        ) : null;

      case 'image': {
        const src = getBlockImageSource(block);
        const alt = asText(block.alt || block.alt_text || block.title || '');
        const caption = asText(block.caption || block.image_caption || '');
        const credit = asText(block.credit || block.image_credit || '');

        return (
          <figure className="my-8 w-full min-w-0" key={key}>
            {src ? (
              <img
                src={src}
                alt={alt}
                loading="lazy"
                className="block h-auto max-h-[760px] w-full rounded-sm object-cover"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="grid min-h-36 w-full place-items-center rounded-md bg-fog px-4 text-sm text-steel">
                Image unavailable
              </div>
            )}
            {caption && (
              <figcaption className="mt-2.5 text-sm leading-relaxed text-steel">
                {caption}
              </figcaption>
            )}
            {credit && (
              <p className="mt-1 text-xs text-slate-400">Image credit: {credit}</p>
            )}
          </figure>
        );
      }

      case 'quote':
      case 'blockquote': {
        const attribution = asText(
          block.attribution || block.author || block.credit || ''
        );

        return text.trim() ? (
          <blockquote className="my-8 w-full border-l-4 border-signal bg-fog px-5 py-5 font-serif leading-[1.85] text-ink-2 sm:px-7">
            <p className="whitespace-pre-line">{text}</p>
            {attribution && (
              <cite className="mt-3 block font-sans text-sm not-italic text-steel">
                — {attribution}
              </cite>
            )}
          </blockquote>
        ) : null;
      }

      case 'list':
      case 'bullet_list':
      case 'unordered_list':
      case 'ordered_list':
      case 'numbered_list':
        return renderList(block, index);

      case 'video': {
        const video = getBlockVideoSource(block);
        const title = asText(block.title || block.caption || 'Article video');
        const poster = resolveMediaUrl(block.poster || block.thumbnail || '');

        if (video.kind === 'file') {
          return (
            <figure className="my-8 w-full min-w-0" key={key}>
              <video
                controls
                playsInline
                preload="metadata"
                poster={poster || undefined}
                className="block aspect-video w-full rounded-md bg-black"
              >
                <source src={video.src} />
                Your browser does not support the video player.
              </video>
              {block.caption && (
                <figcaption className="mt-2.5 text-sm leading-relaxed text-steel">
                  {block.caption}
                </figcaption>
              )}
            </figure>
          );
        }

        if (video.kind === 'embed' && video.src) {
          return (
            <figure className="my-8 w-full min-w-0" key={key}>
              <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
                <iframe
                  src={video.src}
                  title={title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
              {block.caption && (
                <figcaption className="mt-2.5 text-sm leading-relaxed text-steel">
                  {block.caption}
                </figcaption>
              )}
            </figure>
          );
        }

        return (
          <div key={key} className="my-8 rounded-md bg-fog px-5 py-8 text-center text-sm text-steel">
            Video unavailable
          </div>
        );
      }

      case 'embed': {
        const src = getEmbedSource(block);
        const title = asText(block.title || block.caption || 'Embedded content');

        return src ? (
          <figure className="my-8 w-full min-w-0" key={key}>
            <div className="aspect-video w-full overflow-hidden rounded-md bg-fog">
              <iframe
                src={src}
                title={title}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
            {block.caption && (
              <figcaption className="mt-2.5 text-sm leading-relaxed text-steel">
                {block.caption}
              </figcaption>
            )}
          </figure>
        ) : (
          <div key={key} className="my-8 rounded-md bg-fog px-5 py-8 text-center text-sm text-steel">
            Embed unavailable
          </div>
        );
      }

      case 'callout': {
        const title = asText(block.title || '');
        const body = text || asText(block.description || '');
        const tone = String(block.tone || block.variant || 'info').toLowerCase();
        const toneClass = {
          info: 'border-sky-500 bg-sky-50 text-slate-800',
          warning: 'border-amber-500 bg-amber-50 text-amber-950',
          success: 'border-emerald-500 bg-emerald-50 text-emerald-950',
          danger: 'border-rose-500 bg-rose-50 text-rose-950',
        }[tone] || 'border-signal bg-fog text-ink';

        return (
          <aside key={key} className={`my-8 w-full rounded-r-md border-l-4 px-5 py-4 ${toneClass}`}>
            {title && <h3 className="mb-2 font-sans text-base font-bold">{title}</h3>}
            {body && <p className="whitespace-pre-line font-sans text-sm leading-[1.8] sm:text-base">{body}</p>}
          </aside>
        );
      }

      case 'divider':
      case 'hr':
        return <hr key={key} className="my-9 w-full border-0 border-t border-line" />;

      default:
        // Gracefully display unknown text blocks instead of losing content.
        return text.trim() ? renderParagraphs(text, key) : null;
    }
  };

  return (
    <div
      className={`article-content w-full min-w-0 max-w-none font-serif leading-[1.9] text-ink transition-[font-size] duration-200 ${textSize}`}
    >
      {blocks.map((block, index) => (
        <Fragment key={block.id || `${block.type || 'block'}-${index}`}>
          {renderBlock(block, index)}

        </Fragment>
      ))}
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
  const articleTags = useMemo(() => {
    if (!Array.isArray(displayItem?.tags)) return [];

    return displayItem.tags
      .map((tag) => {
        if (typeof tag === 'string') {
          return {
            id: tag,
            name: tag,
            slug: tag,
          };
        }

        return {
          id: tag.id ?? tag.slug ?? tag.name,
          name: tag.name || tag.slug,
          slug: tag.slug || tag.name,
        };
      })
      .filter((tag) => tag.name && tag.slug);
  }, [displayItem?.tags]);
  // --------------------------------------------------
  // DYNAMIC SEO + SOCIAL SHARING METADATA
  // --------------------------------------------------
  // These tags improve browser/search metadata. For WhatsApp/Facebook image
  // previews, the same tags must also be present in the HTML served by the
  // Express server before the React app loads (see integration note).
  useEffect(() => {
    if (!displayItem || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    const articleSlug = displayItem.slug || slug;
    const articleUrl = toAbsoluteUrl(
      displayItem.canonical_url || (articleSlug
        ? `/news/${encodeURIComponent(articleSlug)}`
        : window.location.pathname),
      window.location.origin
    );

    const firstParagraph = displayItem.content_blocks?.find(
      (block) => block.type === 'paragraph' && block.text?.trim()
    )?.text;

    const rawDescription =
      displayItem.meta_description ||
      displayItem.excerpt ||
      displayItem.subtitle ||
      firstParagraph ||
      'Read the latest news and updates on 24 Journalism.';

    const description = String(rawDescription)
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);

    const seoTitle = String(
      displayItem.seo_title || `${displayItem.title || 'Latest News'} | 24 Journalism`
    ).trim();

    // Use the exact featured image supplied by the article record.
    const featuredImage =
      displayItem.featured_image_url ||
      displayItem.featured_image ||
      displayItem.featured_image_thumb_url ||
      displayItem.featured_image_thumb;

    const imageUrl = toAbsoluteUrl(
      featuredImage,
      API_ORIGIN || window.location.origin
    );

    const tagNames = Array.isArray(displayItem.tags)
      ? displayItem.tags.map((tag) => typeof tag === 'string' ? tag : tag?.name).filter(Boolean)
      : [];
    const keywords = [...new Set([displayItem.category, ...tagNames].filter(Boolean))].join(', ');

    document.title = seoTitle;

    // Standard SEO metadata.
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'keywords', keywords);
    upsertMetaTag('name', 'robots', 'index, follow');

    // Open Graph metadata used by WhatsApp, Facebook, LinkedIn and others.
    upsertMetaTag('property', 'og:type', 'article');
    upsertMetaTag('property', 'og:site_name', '24 Journalism');
    upsertMetaTag('property', 'og:locale', 'ml_IN');
    upsertMetaTag('property', 'og:title', seoTitle);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:url', articleUrl);
    upsertMetaTag('property', 'og:image', imageUrl);
    upsertMetaTag('property', 'og:image:alt', displayItem.image_alt_text || displayItem.title || '24 Journalism news image');
    upsertMetaTag('property', 'article:section', displayItem.category || 'News');
    if (displayItem.published_at) {
      upsertMetaTag('property', 'article:published_time', displayItem.published_at);
    }

    // Twitter/X large-image card metadata.
    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', seoTitle);
    upsertMetaTag('name', 'twitter:description', description);
    upsertMetaTag('name', 'twitter:image', imageUrl);

    upsertCanonicalLink(articleUrl);

    // Schema.org structured data gives search engines a clearer article record.
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: displayItem.title || seoTitle,
      description,
      image: imageUrl ? [imageUrl] : undefined,
      datePublished: displayItem.published_at || undefined,
      dateModified: displayItem.updated_at || displayItem.published_at || undefined,
      author: {
        '@type': 'Person',
        name: displayItem.author || '24 Journalism Desk',
      },
      publisher: {
        '@type': 'Organization',
        name: '24 Journalism',
      },
      articleSection: displayItem.category || 'News',
      keywords: keywords || undefined,
      mainEntityOfPage: articleUrl
        ? { '@type': 'WebPage', '@id': articleUrl }
        : undefined,
    };

    let jsonLd = document.getElementById('article-news-jsonld');
    if (!jsonLd) {
      jsonLd = document.createElement('script');
      jsonLd.id = 'article-news-jsonld';
      jsonLd.type = 'application/ld+json';
      document.head.appendChild(jsonLd);
    }
    jsonLd.textContent = JSON.stringify(structuredData).replace(/</g, '\\u003c');
  }, [displayItem, slug]);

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
    .map((block) => [
      block.text || '',
      ...(Array.isArray(block.items)
        ? block.items.map((entry) =>
          typeof entry === 'string' ? entry : entry?.text || entry?.content || ''
        )
        : []),
    ].join(' '))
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
        <article ref={articleRef} className="w-full min-w-0">

          {/* CATEGORY */}
          <Tag>
            {displayItem.category}
          </Tag>

          {/* TITLE */}
          <h1
            className="mb-4 mt-3 w-full break-words font-serif font-bold leading-[1.32] tracking-normal text-ink"
            style={{ fontSize: getArticleTitleFontSize(displayItem.title) }}
          >
            {displayItem.title}
          </h1>

          {/* ARTICLE SUMMARY */}
          {displayItem.subtitle && (
            <p className="mb-3 w-full text-base leading-[1.8] text-steel sm:text-lg">
              {displayItem.subtitle}
            </p>
          )}

          {displayItem.excerpt && (
            <p className="mb-6 w-full font-serif text-lg leading-[1.8] text-ink-2 sm:text-xl">
              {displayItem.excerpt}
            </p>
          )}

          {/* FEATURED IMAGE */}
          <figure className="mb-8 w-full">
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
              className="aspect-video w-full rounded-sm object-cover"
            />

            {displayItem.image_caption && (
              <figcaption className="mt-2.5 text-sm leading-relaxed text-steel">
                {displayItem.image_caption}
              </figcaption>
            )}

            {displayItem.image_credit && (
              <p className="mt-1 text-xs text-slate-400">
                Image credit: {displayItem.image_credit}
              </p>
            )}
          </figure>

          {/* AUTHOR + DATE + TOOLS */}
          <div className="my-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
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
                setTextStep((step) => (step + 1) % TEXT_SIZE_STEPS)
              }
            />
          </div>

          {/* RELATED TOPICS */}
          {articleTags.length > 0 && (
            <section
              aria-label="Related topics"
              className="mb-9 mt-7 border-b border-line pb-6"
            >
              {/* HEADING */}
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-[3px] rounded-full bg-signal" />

                <h2 className="text-[20px] font-bold uppercase tracking-[0.18em] text-steel">
                  Related Topics
                </h2>
              </div>

              {/* CLICKABLE TAGS */}
              <div className="flex flex-wrap items-center gap-2">
                {articleTags.map((tag) => (
                  <Link
                    key={tag.id}
                    to={`/?q=${encodeURIComponent(tag.slug)}`}
                    aria-label={`Find more stories about ${tag.name}`}
                    className="inline-flex max-w-full items-center rounded-sm border border-line bg-white px-3 py-1.5 text-xs font-semibold leading-relaxed text-ink-2 transition-all duration-200 hover:border-signal hover:bg-signal hover:text-white"
                  >
                    {tag.name}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* STRUCTURED DATABASE CONTENT */}
          <ArticleContent
            blocks={displayItem.content_blocks}
            textSize={getArticleTextSize(words, textStep)}
          />



          {/* Keep the related story after the complete article, never between blocks. */}
          {readAlso && (
            <section
              aria-label="Recommended article"
              className="my-10 overflow-hidden rounded-lg border border-line bg-fog/60"
            >
              {/* SECTION LABEL */}
              <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-signal">
                    Continue Reading
                  </p>
                  <p className="mt-0.5 text-xs text-steel">
                    Another story worth your time
                  </p>
                </div>

                {/* <span className="text-lg text-signal" aria-hidden="true">
                  ↗
                </span> */}
              </div>

              {/* ARTICLE CARD */}
              <Link
                to={`/news/${readAlso.slug}`}
                className="group grid grid-cols-[104px_minmax(0,1fr)] gap-4 p-4 transition-colors hover:bg-white sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-5 sm:p-5"
              >
                {/* FEATURED IMAGE */}
                <div className="aspect-[4/3] overflow-hidden rounded-md bg-white">
                  <img
                    src={readAlso.featured_image || FALLBACK_IMAGE}
                    alt={readAlso.title || 'Recommended article'}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                {/* ARTICLE DETAILS */}
                <div className="flex min-w-0 flex-col justify-center">
                  <span className="mb-2 w-fit rounded-full bg-signal/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-signal">
                    {readAlso.category || 'News'}
                  </span>

                  <h3 className="font-serif text-base font-bold leading-[1.5] text-ink decoration-1 underline-offset-4 group-hover:underline sm:text-lg">
                    {readAlso.title}
                  </h3>

                  {(readAlso.excerpt || readAlso.subtitle) && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-[1.7] text-steel sm:text-sm">
                      {readAlso.excerpt || readAlso.subtitle}
                    </p>
                  )}

                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-signal transition-all group-hover:gap-2.5">
                    Read full story
                    <span aria-hidden="true">→</span>
                  </span>
                </div>
              </Link>
            </section>
          )}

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
