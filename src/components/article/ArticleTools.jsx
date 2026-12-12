import { useState } from 'react';
import { Check, Share2, Type } from 'lucide-react';
import SaveButton from '../common/SaveButton';

export default function ArticleTools({ item, textStep, onTextStep }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({ title: item.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share sheet closed or clipboard blocked */
    }
  };

  const tool =
    'grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-fog';

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onTextStep}
        aria-label={`Change text size (currently ${['small', 'medium', 'large'][textStep]})`}
        title="Text size"
        className={tool}
      >
        <Type size={17} />
      </button>

      <button
        type="button"
        onClick={share}
        aria-label="Share this story"
        title={copied ? 'Link copied' : 'Share'}
        className={tool}
      >
        {copied ? <Check size={17} className="text-signal" /> : <Share2 size={17} />}
      </button>

      <SaveButton
        slug={item.slug}
        className="!size-10 border border-line !shadow-none"
      />

      <span role="status" className="sr-only">
        {copied ? 'Link copied to clipboard' : ''}
      </span>
    </div>
  );
}