import { useEffect } from "react";

import { X } from "lucide-react";

import AnalyticsStatusPill from "./AnalyticsStatusPill";
import DailyViewsChart from "./DailyViewsChart";

import { formatDateTime, formatNumber } from "./analyticsHelpers";
import { headingFont } from "../articles/articleEditorStyles";

export default function ArticleAnalyticsModal({ loading, details, onClose }) {
  // Esc closes the modal
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const article = details?.article;
  const stats = details?.stats || {};
  const referrers = Array.isArray(details?.referrers) ? details.referrers : [];
  const maxReferrerViews = Math.max(1, ...referrers.map((item) => Number(item.views || 0)));

  const statTiles = [
    { label: "Total views", value: formatNumber(stats.total_views), big: true },
    { label: "Unique visitors", value: formatNumber(stats.unique_visitors), big: true },
    { label: "First viewed", value: formatDateTime(stats.first_viewed_at) },
    { label: "Last viewed", value: formatDateTime(stats.last_viewed_at) },
  ];

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[250] grid place-items-center overflow-y-auto bg-[#0e1117]/55 p-3 backdrop-blur-sm sm:p-5"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="article-analytics-detail-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.25)]"
      >
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-7">
          <div>
            <h2
              id="article-analytics-detail-title"
              className={`${headingFont} text-[32px] font-bold leading-none text-[#16181d]`}
            >
              Article analytics
            </h2>

            <p className="mt-2 text-[13px] text-[#7d8491]">
              Performance for the selected reporting period.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close article analytics"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[#626a76] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-3 sm:px-7">
          {loading ? (
            <div className="space-y-4" aria-busy="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-2xl bg-[#f1f2f5]"
                />
              ))}
            </div>
          ) : details ? (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-[#f7f8fa] p-6">
                <div className="min-w-0">
                  <h3
                    className={`${headingFont} break-words text-[30px] font-bold leading-[1.1] text-[#16181d]`}
                  >
                    {article?.title || "Untitled article"}
                  </h3>

                  <p className="mt-2 break-all text-[13px] text-[#7d8491]">
                    {article?.category_name || "Uncategorized"}
                    {article?.slug ? `, /${article.slug}` : ""}
                  </p>
                </div>

                <AnalyticsStatusPill status={article?.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {statTiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="flex min-h-[96px] flex-col justify-center rounded-2xl bg-white p-4 ring-1 ring-[#e6e8ec]"
                  >
                    <span className="text-[12px] font-semibold text-[#8a909b]">
                      {tile.label}
                    </span>

                    <strong
                      className={
                        tile.big
                          ? `${headingFont} mt-1 text-[34px] font-bold leading-none text-[#16181d]`
                          : "mt-1.5 text-[13px] font-bold leading-snug text-[#252a32]"
                      }
                    >
                      {tile.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-white p-5 ring-1 ring-[#e6e8ec]">
                <h3
                  className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                >
                  Daily views
                </h3>

                <p className="mb-4 mt-2 text-[13px] text-[#7d8491]">
                  Views and unique visitors by day. Hover the chart for details.
                </p>

                <DailyViewsChart data={details.daily_views || []} loading={false} />
              </div>

              <div className="rounded-2xl bg-white p-5 ring-1 ring-[#e6e8ec]">
                <h3
                  className={`${headingFont} text-[24px] font-bold leading-none text-[#16181d]`}
                >
                  Top referrers
                </h3>

                <p className="mt-2 text-[13px] text-[#7d8491]">
                  Sources that brought readers to this article.
                </p>

                {referrers.length === 0 ? (
                  <div className="mt-4 rounded-2xl border border-dashed border-[#d9dce2] px-4 py-8 text-center text-[13px] text-[#8a909b]">
                    No referrer data available for this period.
                  </div>
                ) : (
                  <ol className="mt-5 flex flex-col gap-4">
                    {referrers.map((item, index) => {
                      const views = Number(item.views || 0);

                      return (
                        <li key={`${item.referrer}-${index}`}>
                          <div className="flex items-baseline justify-between gap-4">
                            <span className="flex min-w-0 items-center gap-3">
                              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[11px] font-extrabold text-[#626a76]">
                                {index + 1}
                              </span>

                              <span
                                title={item.referrer}
                                className="truncate text-[13.5px] font-semibold text-[#343943]"
                              >
                                {item.referrer}
                              </span>
                            </span>

                            <strong className="shrink-0 text-[13.5px] font-extrabold tabular-nums text-[#16181d]">
                              {formatNumber(views)}
                            </strong>
                          </div>

                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#f1f2f5]">
                            <div
                              className={`h-full rounded-full ${
                                index === 0 ? "bg-[#ce2638]" : "bg-[#c3c8d1]"
                              }`}
                              style={{
                                width: `${Math.max(3, (views / maxReferrerViews) * 100)}%`,
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              <div className="flex flex-wrap justify-between gap-3 text-[13px] text-[#8a909b]">
                <span>Published</span>

                <strong className="font-bold text-[#343943]">
                  {formatDateTime(article?.published_at)}
                </strong>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d9dce2] px-4 py-10 text-center text-[13.5px] text-[#8a909b]">
              Article analytics are unavailable.
            </div>
          )}
        </div>

        <footer className="flex justify-end border-t border-[#eceef1] px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-full bg-[#f1f2f5] px-6 text-[13.5px] font-bold text-[#343943] transition-colors hover:bg-[#e7e9ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}