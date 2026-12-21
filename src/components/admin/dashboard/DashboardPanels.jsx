import {
  Activity,
  ArrowRight,
  CalendarDays,
  Eye,
  FileText,
  Flame,
  Folder,
} from "lucide-react";

import { Link } from "react-router-dom";

/* ==========================================
   HELPERS
========================================== */

function formatDate(value, includeTime = false) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    ...(includeTime && {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }).format(date);
}

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return new Intl.NumberFormat("en-IN").format(number);
}

function getArticleTitle(article) {
  return (
    article?.title ||
    article?.article_title ||
    article?.name ||
    "Untitled article"
  );
}

function normalizeStatus(status) {
  const normalized = String(status || "")
    .toLowerCase()
    .replace(/\s+/g, "_");

  return statusStyles[normalized] ? normalized : "unknown";
}

function getInitials(name) {
  return (
    String(name || "A")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A"
  );
}

const statusStyles = {
  published: { pill: "bg-[#eaf8f0] text-[#1b7f50]", dot: "bg-[#1f9d63]" },
  draft: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
  in_review: { pill: "bg-[#fff5e7] text-[#9a6210]", dot: "bg-[#d98a0b]" },
  rejected: { pill: "bg-[#fff0f1] text-[#b82a3a]", dot: "bg-[#ce2638]" },
  scheduled: { pill: "bg-[#edf3ff] text-[#3562b0]", dot: "bg-[#2f6fe4]" },
  archived: { pill: "bg-[#f1eff6] text-[#6c5d85]", dot: "bg-[#8a78a8]" },
  unknown: { pill: "bg-[#f1f2f4] text-[#5f6671]", dot: "bg-[#9aa1ac]" },
};

/* ==========================================
   SHARED PIECES
========================================== */

const panelClass =
  "min-w-0 rounded-3xl bg-white p-6 ring-1 ring-[#e6e8ec] sm:p-7";

function PanelHeading({ title, description, aside }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="font-[family-name:var(--admin-heading-font)] text-[27px] font-bold leading-none tracking-[0.2px] text-[#16181d]">
          {title}
        </h2>

        <p className="mt-2 text-[13px] leading-relaxed text-[#7d8491]">
          {description}
        </p>
      </div>

      {aside}
    </div>
  );
}

function IconBadge({ icon: Icon }) {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76]">
      <Icon size={18} />
    </div>
  );
}

function EmptyState({ icon: Icon, title, text }) {
  return (
    <div className="flex min-h-[210px] flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      <div className="mb-1 grid h-12 w-12 place-items-center rounded-full bg-[#f4f5f7] text-[#a3a9b4]">
        <Icon size={22} />
      </div>

      <strong className="text-[14px] font-bold text-[#343943]">{title}</strong>

      <span className="max-w-[270px] text-[13px] leading-relaxed text-[#7d8491]">
        {text}
      </span>
    </div>
  );
}

function PanelSkeleton({ rows = 4 }) {
  return (
    <div className="mt-6 space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 animate-pulse rounded-2xl bg-[#f1f2f5]"
        />
      ))}
    </div>
  );
}

function Chip({ label, value }) {
  return (
    <span className="rounded-full bg-[#f4f5f7] px-3.5 py-1.5 text-[12px] font-semibold text-[#626a76]">
      {label} <strong className="ml-1 font-extrabold text-[#16181d]">{value}</strong>
    </span>
  );
}

/* ==========================================
   PUBLISHING TREND
========================================== */

export function PublishingTrend({ items = [], loading = false }) {
  const values = items.map((item) => ({
    label:
      item?.date ||
      item?.day ||
      item?.label ||
      item?.period ||
      "—",
    value: Number(
      item?.published ??
        item?.published_articles ??
        item?.article_count ??
        item?.articles ??
        item?.count ??
        item?.total ??
        item?.value ??
        0
    ),
  }));

  const maxValue = Math.max(...values.map((item) => item.value), 1);
  const total = values.reduce((sum, item) => sum + item.value, 0);
  const peakIndex =
    total > 0 ? values.findIndex((item) => item.value === maxValue) : -1;
  const labelStep = Math.max(1, Math.ceil(values.length / 8));

  return (
    <section className={panelClass}>
      <PanelHeading
        title="Publishing trend"
        description="How many articles went live in the recent period."
        aside={
          values.length ? (
            <div className="hidden shrink-0 gap-2 sm:flex">
              <Chip label="Total" value={formatNumber(total)} />
              <Chip label="Peak" value={formatNumber(maxValue)} />
            </div>
          ) : (
            <IconBadge icon={Activity} />
          )
        }
      />

      {loading ? (
        <PanelSkeleton rows={4} />
      ) : values.length ? (
        <div
          className="relative mt-10"
          role="img"
          aria-label="Publishing activity bar chart"
        >
          {/* Gridlines */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex h-[190px] flex-col justify-between border-b border-[#e9ebef]"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((line) => (
              <div key={line} className="border-t border-dashed border-[#e9ebef]" />
            ))}
          </div>

          {/* Bars */}
          <div className="relative flex items-end gap-2 sm:gap-3">
            {values.map((item, index) => {
              const height = Math.max(4, (item.value / maxValue) * 100);
              const isPeak = index === peakIndex;

              return (
                <div
                  key={`${item.label}-${index}`}
                  className="group flex min-w-0 flex-1 flex-col items-center gap-3"
                >
                  <div className="flex h-[190px] w-full items-end justify-center">
                    <div
                      className="relative w-full max-w-[40px]"
                      style={{ height: `${height}%` }}
                    >
                      <span
                        className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#16181d] px-2.5 py-1 text-[11px] font-bold text-white transition-opacity ${
                          isPeak
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {formatNumber(item.value)}
                      </span>

                      <div
                        className={`h-full w-full rounded-t-xl transition-colors ${
                          isPeak
                            ? "bg-[#ce2638]"
                            : "bg-[#e4e7ec] group-hover:bg-[#f09aa5]"
                        }`}
                      />
                    </div>
                  </div>

                  <span className="h-4 max-w-full truncate text-[11px] font-medium text-[#8a909b]">
                    {index % labelStep === 0 ? formatDate(item.label) : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="Nothing published yet"
          text="Once articles go live, their daily activity is charted here."
        />
      )}
    </section>
  );
}

/* ==========================================
   CATEGORY PERFORMANCE
========================================== */

export function CategoryPerformance({ items = [], loading = false }) {
  const categories = items.map((item) => ({
    name:
      item?.category_name ||
      item?.category ||
      item?.name ||
      "Uncategorized",
    value: Number(
      item?.views ??
        item?.total_views ??
        item?.articles ??
        item?.article_count ??
        item?.count ??
        item?.total ??
        0
    ),
  }));

  const maxValue = Math.max(...categories.map((item) => item.value), 1);
  const total = categories.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className={panelClass}>
      <PanelHeading
        title="Category performance"
        description="Which sections carry the most weight."
        aside={<IconBadge icon={Folder} />}
      />

      {loading ? (
        <PanelSkeleton rows={5} />
      ) : categories.length ? (
        <ol className="mt-8 space-y-6">
          {categories.map((category, index) => {
            const share = total > 0 ? Math.round((category.value / total) * 100) : 0;

            return (
              <li key={`${category.name}-${index}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[14px] font-semibold text-[#343943]">
                    {category.name}
                  </span>

                  <span className="flex shrink-0 items-baseline gap-2">
                    <strong className="text-[14px] font-extrabold text-[#16181d]">
                      {formatNumber(category.value)}
                    </strong>

                    <span className="w-10 text-right text-[12px] font-semibold text-[#8a909b]">
                      {share}%
                    </span>
                  </span>
                </div>

                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#f1f2f5]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      index === 0 ? "bg-[#ce2638]" : "bg-[#c3c8d1]"
                    }`}
                    style={{
                      width: `${Math.max(2, (category.value / maxValue) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState
          icon={Folder}
          title="No category data yet"
          text="Add categories to articles to see how each section performs."
        />
      )}
    </section>
  );
}

/* ==========================================
   RECENT ARTICLES
========================================== */

export function RecentArticles({ items = [], loading = false }) {
  return (
    <section className={panelClass}>
      <PanelHeading
        title="Recent articles"
        description="Latest stories created or updated by the team."
        aside={
          <Link
            to="/admin/articles"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#fff0f2] px-4 py-2 text-[12.5px] font-bold text-[#ce2638] transition-colors hover:bg-[#ce2638] hover:text-white"
          >
            View all <ArrowRight size={14} />
          </Link>
        }
      />

      {loading ? (
        <PanelSkeleton rows={5} />
      ) : items.length ? (
        <div className="-mx-2 mt-5 overflow-x-auto px-2">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left">
            <thead>
              <tr>
                {["Article", "Category", "Status", "Updated"].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap border-b border-[#eceef1] px-3 py-3 text-[12px] font-bold text-[#8a909b] first:pl-0"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {items.map((article, index) => {
                const status = normalizeStatus(article.status);
                const style = statusStyles[status];

                return (
                  <tr
                    key={article.id ?? index}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >
                    <td className="border-b border-[#f0f1f3] py-4 pl-0 pr-3 group-last:border-b-0">
                      <div className="flex min-w-[220px] items-center gap-3.5">
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4f5f7] text-[#8a929e]">
                          <FileText size={17} />
                        </div>

                        <div className="min-w-0">
                          <strong className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#252a32]">
                            {getArticleTitle(article)}
                          </strong>

                          <span className="mt-0.5 block text-[12px] text-[#8a909b]">
                            {article.author_name ||
                              article.author ||
                              article.authorName ||
                              "—"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="border-b border-[#f0f1f3] px-3 py-4 text-[13px] font-medium text-[#626a76] group-last:border-b-0">
                      {article.category_name || article.category || "—"}
                    </td>

                    <td className="border-b border-[#f0f1f3] px-3 py-4 group-last:border-b-0">
                      <span
                        className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold capitalize ${style.pill}`}
                      >
                        <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                        {String(article.status || "unknown").replace(/_/g, " ")}
                      </span>
                    </td>

                    <td className="whitespace-nowrap border-b border-[#f0f1f3] px-3 py-4 text-[13px] font-medium text-[#626a76] group-last:border-b-0">
                      {formatDate(
                        article.updated_at ||
                          article.created_at ||
                          article.published_at
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          title="No articles yet"
          text="Create the first article and it will show up here."
        />
      )}
    </section>
  );
}

/* ==========================================
   POPULAR ARTICLES
========================================== */

export function PopularArticles({ items = [], loading = false }) {
  return (
    <section className={panelClass}>
      <PanelHeading
        title="Popular articles"
        description="What readers are opening the most."
        aside={<IconBadge icon={Flame} />}
      />

      {loading ? (
        <PanelSkeleton rows={5} />
      ) : items.length ? (
        <ol className="mt-4 divide-y divide-[#f0f1f3]">
          {items.map((article, index) => (
            <li
              key={article.id ?? index}
              className="flex items-center gap-4 py-4"
            >
              <span
                className={`w-9 shrink-0 font-[family-name:var(--admin-heading-font)] text-[32px] font-bold leading-none ${
                  index === 0 ? "text-[#ce2638]" : "text-[#cfd3da]"
                }`}
              >
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <strong className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#252a32]">
                  {getArticleTitle(article)}
                </strong>

                <span className="mt-0.5 block text-[12px] text-[#8a909b]">
                  {article.category_name || article.category || "News"}
                </span>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-extrabold text-[#343943]">
                <Eye size={14} className="text-[#8a909b]" />
                {formatNumber(
                  article.views_count ?? article.views ?? article.total_views
                )}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          icon={Eye}
          title="No readership data yet"
          text="Articles appear here once readers start opening them."
        />
      )}
    </section>
  );
}

/* ==========================================
   RECENT ACTIVITY
========================================== */

export function RecentActivity({ items = [], loading = false }) {
  return (
    <section className={panelClass}>
      <PanelHeading
        title="Recent activity"
        description="The latest actions taken in the admin panel."
        aside={<IconBadge icon={Activity} />}
      />

      {loading ? (
        <PanelSkeleton rows={4} />
      ) : items.length ? (
        <ul className="mt-3 grid gap-x-12 md:grid-cols-2">
          {items.map((activity, index) => {
            const actor =
              activity.user_name ||
              activity.name ||
              activity.user ||
              "Administrator";

            const action =
              activity.action || activity.description || "performed an action";

            const entity = activity.entity_type || activity.entity || "";

            return (
              <li
                key={activity.id ?? index}
                className="flex items-start gap-4 border-b border-[#f0f1f3] py-4"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0f2] text-[12px] font-extrabold text-[#ce2638]">
                  {getInitials(actor)}
                </div>

                <div className="min-w-0">
                  <p className="text-[13.5px] leading-relaxed text-[#626a76]">
                    <strong className="font-bold text-[#252a32]">{actor}</strong>{" "}
                    {String(action).replace(/\./g, " ")}{" "}
                    {entity && (
                      <span className="font-semibold capitalize text-[#ce2638]">
                        {String(entity).replace(/_/g, " ")}
                      </span>
                    )}
                  </p>

                  <time className="mt-1 block text-[12px] text-[#8a909b]">
                    {formatDate(activity.created_at || activity.timestamp, true)}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          icon={Activity}
          title="No activity recorded"
          text="Actions taken by your team will be listed here."
        />
      )}
    </section>
  );
}