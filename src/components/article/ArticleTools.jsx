import { useState } from 'react';
import { Check, Share2, Type } from 'lucide-react';
import SaveButton from '../common/SaveButton';

// ----------------------------------------
// API IMAGE ORIGIN
// ----------------------------------------

const API_ORIGIN = String(
  import.meta.env.VITE_API || ''
).replace(/\/+$/, '');

// ----------------------------------------
// GET ARTICLE URL
// ----------------------------------------

const getArticleUrl = (item) => {
  if (item?.canonical_url) {
    try {
      return new URL(
        item.canonical_url,
        window.location.origin
      ).toString();
    } catch {
      // Fall through to the slug-based URL.
    }
  }

  if (item?.slug) {
    return new URL(
      `/news/${encodeURIComponent(item.slug)}`,
      window.location.origin
    ).toString();
  }

  return window.location.href;
};

// ----------------------------------------
// GET FEATURED IMAGE URL
// ----------------------------------------

const getArticleImageUrl = (item) => {
  const source =
    item?.featured_image ||
    item?.featured_image_url ||
    item?.featured_image_thumb ||
    item?.featured_image_thumb_url;

  if (!source) return '';

  if (/^(https?:|data:|blob:)/i.test(source)) {
    return source;
  }

  if (source.startsWith('//')) {
    return `${window.location.protocol}${source}`;
  }

  const base = API_ORIGIN || window.location.origin;

  return new URL(
    source.startsWith('/') ? source : `/${source}`,
    `${base}/`
  ).toString();
};

// ----------------------------------------
// FETCH FEATURED IMAGE AS A FILE
// ----------------------------------------

const getArticleImageFile = async (item) => {
  const imageUrl = getArticleImageUrl(item);

  if (!imageUrl || typeof File === 'undefined') {
    return null;
  }

  const response = await fetch(imageUrl, {
    mode: 'cors',
    credentials: 'omit',
  });

  if (!response.ok) {
    throw new Error('Unable to load featured image');
  }

  const blob = await response.blob();

  const mimeType =
    blob.type ||
    response.headers.get('content-type') ||
    '';

  if (!mimeType.startsWith('image/')) {
    return null;
  }

  const extension =
    mimeType.split('/')[1]?.split('+')[0] || 'jpg';

  const safeSlug = String(item?.slug || 'article')
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

  return new File(
    [blob],
    `24-journalism-${safeSlug}.${extension}`,
    { type: mimeType }
  );
};

// ----------------------------------------
// COPY TEXT FALLBACK
// ----------------------------------------

const copyText = async (value) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return true;
  }

  const textarea = document.createElement('textarea');

  textarea.value = value;
  textarea.setAttribute('readonly', '');

  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand('copy');

  document.body.removeChild(textarea);

  if (!copied) {
    throw new Error('Clipboard copy failed');
  }

  return true;
};

// ----------------------------------------
// HTML ESCAPE
// ----------------------------------------

const escapeHtml = (value) => {
  return String(value || '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
};

// ----------------------------------------
// RICH CLIPBOARD FALLBACK
// ----------------------------------------

const copyRichShareContent = async ({
  title,
  description,
  url,
  imageUrl,
}) => {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeUrl = escapeHtml(url);
  const safeImageUrl = escapeHtml(imageUrl);

  const imageHtml = safeImageUrl
    ? `
      <p>
        <a href="${safeUrl}">
          <img
            src="${safeImageUrl}"
            alt="${safeTitle}"
            style="max-width:100%;height:auto;"
          />
        </a>
      </p>
    `
    : '';

  const html = `
    <div>
      ${imageHtml}

      <h2>
        <a href="${safeUrl}">${safeTitle}</a>
      </h2>

      <p>${safeDescription}</p>

      <p>
        <a href="${safeUrl}">
          Read the full story on 24 Journalism
        </a>
      </p>

      <p>24 Journalism | Latest News &amp; Updates</p>
    </div>
  `;

  const plainText = [
    title,
    '',
    description,
    '',
    `Read the full story: ${url}`,
    '',
    '24 Journalism | Latest News & Updates',
  ].join('\n');

  // Prefer copying formatted HTML with a clickable link.
  if (
    navigator.clipboard?.write &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob(
            [html],
            { type: 'text/html' }
          ),

          'text/plain': new Blob(
            [plainText],
            { type: 'text/plain' }
          ),
        }),
      ]);

      return true;
    } catch {
      // Fall back to plain text.
    }
  }

  return copyText(plainText);
};

// ----------------------------------------
// MAIN ARTICLE TOOLS
// ----------------------------------------

export default function ArticleTools({
  item,
  textStep,
  onTextStep,
}) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    if (sharing) return;

    setSharing(true);

    const title = item?.title || 'Latest News';

    const description = String(
      item?.meta_description ||
      item?.excerpt ||
      item?.subtitle ||
      'Read the latest news and updates on 24 Journalism.'
    )
      .replace(/\s+/g, ' ')
      .trim();

    const url = getArticleUrl(item);
    const imageUrl = getArticleImageUrl(item);

    const shareText = [
      `📰 ${title}`,
      '',
      description,
      '',
      'Read the full story on 24 Journalism.',
    ].join('\n');

    const baseShareData = {
      title,
      text: shareText,
      url,
    };

    try {
      // ------------------------------------
      // LOAD FEATURED IMAGE
      // ------------------------------------

      let imageFile = null;

      try {
        imageFile = await getArticleImageFile(item);
      } catch (error) {
        console.warn(
          'Featured image could not be attached:',
          error
        );
      }

      // ------------------------------------
      // NATIVE SHARE WITH IMAGE
      // ------------------------------------

      if (navigator.share) {
        const canShareImage =
          imageFile &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({
            files: [imageFile],
          });

        if (canShareImage) {
          try {
            await navigator.share({
              ...baseShareData,
              files: [imageFile],
            });

            return;
          } catch (error) {
            if (error?.name === 'AbortError') {
              return;
            }

            console.warn(
              'Image sharing failed. Trying link sharing:',
              error
            );
          }
        }

        // --------------------------------
        // NATIVE SHARE WITH CLICKABLE URL
        // --------------------------------

        try {
          await navigator.share(baseShareData);
          return;
        } catch (error) {
          if (error?.name === 'AbortError') {
            return;
          }

          console.warn(
            'Native sharing unavailable:',
            error
          );
        }
      }

      // ------------------------------------
      // CLIPBOARD FALLBACK
      // ------------------------------------

      await copyRichShareContent({
        title,
        description,
        url,
        imageUrl,
      });

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2500);

    } catch (error) {
      console.error(
        'Unable to share article:',
        error
      );
    } finally {
      setSharing(false);
    }
  };

  const tool =
    'grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-fog disabled:cursor-wait disabled:opacity-50';

  return (
    <div className="flex items-center gap-2">

      {/* TEXT SIZE */}
      <button
        type="button"
        onClick={onTextStep}
        aria-label={`Change text size (currently ${
          ['small', 'medium', 'large'][textStep]
        })`}
        title="Text size"
        className={tool}
      >
        <Type size={17} />
      </button>

      {/* SHARE */}
      <button
        type="button"
        onClick={share}
        disabled={sharing}
        aria-label="Share this story"
        title={
          copied
            ? 'Article details copied'
            : 'Share article'
        }
        className={tool}
      >
        {copied ? (
          <Check
            size={17}
            className="text-signal"
          />
        ) : (
          <Share2 size={17} />
        )}
      </button>

      {/* SAVE */}
      <SaveButton
        slug={item.slug}
        className="!size-10 border border-line !shadow-none"
      />

      <span
        role="status"
        className="sr-only"
      >
        {copied
          ? 'Article details copied to clipboard'
          : ''}
      </span>

    </div>
  );
}