import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function SectionHead({
  title,
  to,
  linkText = 'View all',
  as: Heading = 'h2',
  eyebrow,
  description,
  compact = false,
}) {
  return (
    <div className={`border-t-[3px] border-ink pt-3 ${compact ? 'mb-4' : 'mb-6'}`}>
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-xs font-bold text-signal">{eyebrow}</p>
          )}

          <Heading
            className={`font-serif font-bold leading-tight tracking-tight text-ink ${
              compact ? 'text-xl' : 'text-2xl sm:text-[1.75rem]'
            }`}
          >
            {title}
          </Heading>

          {description && (
            <p className="mt-1 text-xs leading-relaxed text-steel sm:text-sm">
              {description}
            </p>
          )}
        </div>

        {to && (
          <Link
            to={to}
            aria-label={`${linkText}: ${title}`}
            className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-signal transition-colors hover:text-ink"
          >
            {linkText}
            {/* <ArrowUpRight
              size={15}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            /> */}
          </Link>
        )}
      </div>
    </div>
  );
}