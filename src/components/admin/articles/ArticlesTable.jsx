import { Link } from "react-router-dom";

import {
  FileText,
  Eye,
  Pencil,
  Image as ImageIcon,
  Star,
  Flame,
  TrendingUp,
  RotateCcw,
  Plus,
} from "lucide-react";

import {
  statusStyles,
  normalizeStatus,
  getStatusLabel,
} from "./articleStatus";

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatNumber(value) {
  const number = Number(value || 0);

  return new Intl.NumberFormat("en-IN").format(number);
}

function StatusBadge({ status }) {
  const style = statusStyles[normalizeStatus(status)];

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-bold ${style.pill}`}
    >
      <i className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {getStatusLabel(status)}
    </span>
  );
}

const flagDefinitions = [
  {
    key: "is_featured",
    label: "Featured",
    icon: Star,
    className: "bg-[#fff6e7] text-[#a96d18]",
  },
  {
    key: "is_breaking",
    label: "Breaking",
    icon: Flame,
    className: "bg-[#fff0f1] text-[#c12d3e]",
  },
  {
    key: "is_trending",
    label: "Trending",
    icon: TrendingUp,
    className: "bg-[#edf4ff] text-[#3562b0]",
  },
];

function ArticleFlags({ article }) {
  const flags = flagDefinitions.filter((flag) =>
    Boolean(Number(article[flag.key]))
  );

  if (!flags.length) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {flags.map(({ key, label, icon: Icon, className }) => (
        <span
          key={key}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${className}`}
        >
          <Icon size={11} />
          {label}
        </span>
      ))}
    </div>
  );
}

function SkeletonBar({ className = "" }) {
  return (
    <div
      className={`h-3.5 animate-pulse rounded-full bg-[#f1f2f5] ${className}`}
    />
  );
}

function ArticleRowSkeleton() {
  return (
    <tr aria-hidden="true">
      <td className="px-4 py-4 first:pl-6">
        <div className="flex items-center gap-4">
          <div className="h-[54px] w-[72px] shrink-0 animate-pulse rounded-xl bg-[#f1f2f5]" />

          <div className="w-full max-w-[260px] space-y-2.5">
            <SkeletonBar className="w-full" />
            <SkeletonBar className="w-2/3" />
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <SkeletonBar className="w-20" />
      </td>

      <td className="px-4 py-4">
        <SkeletonBar className="w-24" />
      </td>

      <td className="px-4 py-4">
        <SkeletonBar className="w-20" />
      </td>

      <td className="px-4 py-4">
        <SkeletonBar className="w-14" />
      </td>

      <td className="px-4 py-4">
        <SkeletonBar className="w-20" />
      </td>

      <td className="px-4 py-4 last:pr-6">
        <div className="ml-auto h-10 w-10 animate-pulse rounded-full bg-[#f1f2f5]" />
      </td>
    </tr>
  );
}

function EmptyState({ hasActiveFilters, onReset }) {
  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-[#fff0f2] text-[#ce2638]">
        <FileText size={24} />
      </div>

      <h3 className="font-[family-name:var(--admin-heading-font)] text-[28px] font-bold leading-none text-[#16181d]">
        {hasActiveFilters ? "No articles match these filters" : "No articles yet"}
      </h3>

      <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-[#7d8491]">
        {hasActiveFilters
          ? "Try a different status or category, or clear the filters to see the full library."
          : "Start the newsroom library by writing your first article."}
      </p>

      {hasActiveFilters ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#16181d] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#2a2e37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
        >
          <RotateCcw size={15} />
          Clear filters
        </button>
      ) : (
        <Link
          to="/admin/articles/new"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#ce2638] px-6 text-[13.5px] font-bold text-white transition-colors hover:bg-[#b51f30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181d]"
        >
          <Plus size={16} strokeWidth={2.4} />
          Create your first article
        </Link>
      )}
    </div>
  );
}

const headingClass =
  "whitespace-nowrap border-b border-[#eceef1] px-4 py-4 text-[12px] font-bold text-[#8a909b] first:pl-6 last:pr-6";

const cellClass =
  "border-b border-[#f0f1f3] px-4 py-4 align-middle group-last:border-b-0 first:pl-6 last:pr-6";

export default function ArticlesTable({
  articles = [],
  loading = false,
  hasActiveFilters = false,
  onReset,
}) {
  if (!loading && !articles.length) {
    return (
      <EmptyState hasActiveFilters={hasActiveFilters} onReset={onReset} />
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table
        className="w-full min-w-[960px] border-separate border-spacing-0 text-left"
        aria-busy={loading}
      >
        <thead>
          <tr>
            <th className={headingClass}>Article</th>
            <th className={headingClass}>Category</th>
            <th className={headingClass}>Author</th>
            <th className={headingClass}>Status</th>
            <th className={headingClass}>Views</th>
            <th className={headingClass}>Updated</th>
            <th className={headingClass}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        <tbody>
          {loading
            ? Array.from({ length: 7 }).map((_, index) => (
                <ArticleRowSkeleton key={index} />
              ))
            : articles.map((article) => {
                const image =
                  article.featured_image_thumb_url ||
                  article.featured_image_url;

                const editPath = `/admin/articles/${article.id}/edit`;

                return (
                  <tr
                    key={article.id}
                    className="group transition-colors hover:bg-[#fafbfc]"
                  >
                    <td className={cellClass}>
                      <div className="flex min-w-[320px] max-w-[440px] items-center gap-4">
                        <div className="grid h-[54px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f1f2f5] text-[#a3a9b4]">
                          {image ? (
                            <img
                              src={`${import.meta.env.VITE_API}${image}`}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon size={20} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <Link
                            to={editPath}
                            title={article.title}
                            className="line-clamp-2 text-[14px] font-bold leading-snug text-[#16181d] transition-colors hover:text-[#ce2638]"
                          >
                            {article.title}
                          </Link>

                          <span className="mt-1 block truncate text-[12px] text-[#8a909b]">
                            {article.subtitle ||
                              article.slug ||
                              `Article #${article.id}`}
                          </span>

                          <ArticleFlags article={article} />
                        </div>
                      </div>
                    </td>

                    <td className={cellClass}>
                      <span className="inline-flex whitespace-nowrap rounded-full bg-[#f4f5f7] px-3 py-1.5 text-[12px] font-semibold text-[#4b535e]">
                        {article.category_name || "Uncategorized"}
                      </span>
                    </td>

                    <td className={cellClass}>
                      <div className="flex items-center gap-2.5 whitespace-nowrap">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1f2f5] text-[12px] font-extrabold text-[#626a76]">
                          {(article.author_name || "A")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        <span className="text-[13px] font-medium text-[#4b535e]">
                          {article.author_name || "Unknown"}
                        </span>
                      </div>
                    </td>

                    <td className={cellClass}>
                      <StatusBadge status={article.status} />
                    </td>

                    <td className={cellClass}>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#343943]">
                        <Eye size={15} className="text-[#a3a9b4]" />
                        {formatNumber(article.views_count)}
                      </span>
                    </td>

                    <td className={cellClass}>
                      <span className="whitespace-nowrap text-[13px] font-medium text-[#626a76]">
                        {formatDate(article.updated_at || article.created_at)}
                      </span>
                    </td>

                    <td className={cellClass}>
                      <div className="flex justify-end">
                        <Link
                          to={editPath}
                          aria-label={`Edit ${article.title}`}
                          title="Edit article"
                          className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f5f7] text-[#626a76] transition-colors hover:bg-[#fff0f2] hover:text-[#ce2638] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce2638]"
                        >
                          <Pencil size={16} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
        </tbody>
      </table>
    </div>
  );
}