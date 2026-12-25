
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock3 } from 'lucide-react';
import { formatLongDate } from '../../../utils/format';

function LiveClock() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () => {
      setTime(
        new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(new Date())
      );
    };

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return time || '--:--';
}

export default function Ticker({ items = [] }) {
  const headlines = items.slice(0, 8);
  const loop = [...headlines, ...headlines];

  return (
    <section
      aria-label="Latest news and date"
      className="border-b border-line/70 bg-white"
    >
      <div className="wrap flex min-h-[54px] items-center gap-3 sm:gap-5">
        {/* HEADLINES - 75% */}
        <div className="flex min-w-0 flex-[3] items-center gap-2 overflow-hidden sm:gap-3">
          <div className="flex shrink-0 items-center gap-2 rounded-md bg-signal px-2.5 py-2 sm:px-3.5">
            <span className="size-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
            <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-wider text-white sm:text-[11px]">
              Latest
            </span>
          </div>

          <div className="group relative min-w-0 flex-1 overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-white to-transparent" />

            {headlines.length > 0 ? (
              <div className="flex w-max animate-ticker items-center group-hover:[animation-play-state:paused] motion-reduce:animate-none">
                {loop.map((article, index) => {
                  const copy = index >= headlines.length;

                  return (
                    <Link
                      key={`${article.slug}-${index}`}
                      to={'/news/' + article.slug}
                      tabIndex={copy ? -1 : 0}
                      aria-hidden={copy ? true : undefined}
                      className="flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 text-[11px] text-ink-2 transition-colors hover:text-signal sm:px-5 sm:text-[12px]"
                    >
                      <span className="size-1 shrink-0 rounded-full bg-signal" />
                      {article.title}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="truncate px-3 text-[11px] text-slate-400 sm:text-xs">
                Latest headlines will appear here.
              </p>
            )}

            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-5 bg-gradient-to-l from-white to-transparent" />
          </div>
        </div>

        {/* DATE + TIME - 25% */}
        <div className="flex min-w-0 flex-[1] items-center justify-end gap-2 border-l border-line pl-3 sm:gap-3 sm:pl-5">
          <div className="hidden min-w-0 text-right sm:block">
            <p className="truncate text-[10px] font-medium text-ink-2 sm:text-[11px]">
              {formatLongDate()}
            </p>
            <p className="mt-0.5 text-[9px] tracking-wider text-slate-400">
              INDIA
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums text-ink sm:text-xs">
            <Clock3 size={13} className="text-signal" />
            <LiveClock />
            <span className="text-[9px] tracking-wide text-slate-400">IST</span>
          </div>
        </div>
      </div>
    </section>
  );
}
