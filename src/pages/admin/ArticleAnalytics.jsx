import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

import {
  getArticleAnalyticsOverview,
  getTopViewedArticles,
  getArticleAnalyticsById
} from '../../services/articleAnalyticsService';

import './ArticleAnalytics.css';

const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDateRange = (days) => {
  const today = new Date();
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));

  return {
    date_from: getLocalDateString(from),
    date_to: getLocalDateString(today)
  };
};

const formatNumber = (value) => {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number.toLocaleString('en-IN') : '0';
};

const formatDate = (value, options = {}) => {
  if (!value) return '—';

  // MySQL DATE values may arrive as YYYY-MM-DD. Parse them locally to
  // avoid shifting the visible day because of timezone conversion.
  const dateString = String(value).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);

  let date;
  if (match) {
    date = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3])
    );
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: options.month || 'short',
    year: options.year === false ? undefined : 'numeric'
  });
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getArticleStatusClass = (status) => {
  const normalized = String(status || 'unknown').toLowerCase();
  if (normalized === 'published') return 'is-published';
  if (normalized === 'draft') return 'is-draft';
  if (normalized === 'scheduled') return 'is-scheduled';
  return 'is-other';
};

const StatCard = ({ label, value, note, icon, loading }) => (
  <div className="article-analytics-stat-card">
    <div className="article-analytics-stat-head">
      <span>{label}</span>
      <span className="article-analytics-stat-icon" aria-hidden="true">
        {icon}
      </span>
    </div>
    <div className="article-analytics-stat-value">
      {loading ? (
        <span className="article-analytics-skeleton article-analytics-stat-skeleton" />
      ) : (
        formatNumber(value)
      )}
    </div>
    <p>{note}</p>
  </div>
);

const DailyViewsChart = ({ data, loading }) => {
  const gradientId = useId().replace(/:/g, '');
  const chart = useMemo(() => {
    const rows = Array.isArray(data) ? data : [];
    if (!rows.length) return null;

    const width = 840;
    const height = 270;
    const left = 55;
    const right = 20;
    const top = 18;
    const bottom = 48;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const values = rows.map((row) => Number(row.views || 0));
    const maxValue = Math.max(1, ...values);
    const scaleMax = maxValue === 1 ? 1 : Math.ceil(maxValue * 1.12);

    const points = rows.map((row, index) => {
      const x = rows.length === 1
        ? left + plotWidth / 2
        : left + (index / (rows.length - 1)) * plotWidth;
      const y = top + (1 - Number(row.views || 0) / scaleMax) * plotHeight;

      return {
        x,
        y,
        views: Number(row.views || 0),
        uniqueVisitors: Number(row.unique_visitors || 0),
        date: row.date
      };
    });

    const linePath = points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');

    const areaPath = `${linePath} L ${points[points.length - 1].x} ${top + plotHeight} L ${points[0].x} ${top + plotHeight} Z`;

    const tickCount = 4;
    const ticks = Array.from({ length: tickCount + 1 }, (_, index) => {
      const value = Math.round((scaleMax / tickCount) * (tickCount - index));
      const y = top + (index / tickCount) * plotHeight;
      return { value, y };
    });

    const labelIndexes = Array.from(new Set([
      0,
      Math.round((rows.length - 1) / 4),
      Math.round((rows.length - 1) / 2),
      Math.round(((rows.length - 1) * 3) / 4),
      rows.length - 1
    ]));

    const labels = labelIndexes.map((index) => ({
      x: points[index].x,
      text: formatDate(rows[index].date, { year: false })
    }));

    return {
      width,
      height,
      left,
      top,
      plotWidth,
      plotHeight,
      points,
      linePath,
      areaPath,
      ticks,
      labels
    };
  }, [data]);

  if (loading) {
    return (
      <div className="article-analytics-chart-loading">
        <span className="article-analytics-skeleton" />
        <span className="article-analytics-skeleton" />
        <span className="article-analytics-skeleton" />
      </div>
    );
  }

  if (!chart) {
    return (
      <div className="article-analytics-empty-chart">
        <span className="article-analytics-empty-chart-icon">⌁</span>
        <strong>No daily view data</strong>
        <p>There are no recorded article views for this date range.</p>
      </div>
    );
  }

  return (
    <div className="article-analytics-chart-wrap">
      <div className="article-analytics-chart-legend">
        <span className="article-analytics-legend-dot" />
        Article views
      </div>

      <svg
        className="article-analytics-chart"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        role="img"
        aria-label="Daily article views line chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" className="article-analytics-chart-gradient-start" />
            <stop offset="100%" className="article-analytics-chart-gradient-end" />
          </linearGradient>
        </defs>

        {chart.ticks.map((tick, index) => (
          <g key={`tick-${index}`}>
            <line
              x1={chart.left}
              y1={tick.y}
              x2={chart.left + chart.plotWidth}
              y2={tick.y}
              className="article-analytics-chart-gridline"
            />
            <text
              x={chart.left - 12}
              y={tick.y + 4}
              textAnchor="end"
              className="article-analytics-chart-axis-label"
            >
              {formatNumber(tick.value)}
            </text>
          </g>
        ))}

        <path d={chart.areaPath} fill={`url(#${gradientId})`} />
        <path d={chart.linePath} className="article-analytics-chart-line" />

        {chart.points.map((point, index) => (
          <circle
            key={`point-${index}`}
            cx={point.x}
            cy={point.y}
            r={chart.points.length > 45 ? 2.5 : 4}
            className="article-analytics-chart-point"
          >
            <title>
              {formatDate(point.date)}: {formatNumber(point.views)} views, {formatNumber(point.uniqueVisitors)} unique visitors
            </title>
          </circle>
        ))}

        {chart.labels.map((label, index) => (
          <text
            key={`label-${index}`}
            x={label.x}
            y={chart.top + chart.plotHeight + 29}
            textAnchor="middle"
            className="article-analytics-chart-axis-label"
          >
            {label.text}
          </text>
        ))}
      </svg>
    </div>
  );
};

const EmptyTable = ({ message }) => (
  <div className="article-analytics-empty-table">
    <span>▤</span>
    <strong>No articles to display</strong>
    <p>{message}</p>
  </div>
);

const ArticleAnalytics = () => {
  const initialRange = useMemo(() => getDateRange(30), []);

  const [dateFilters, setDateFilters] = useState(initialRange);
  const [appliedFilters, setAppliedFilters] = useState(initialRange);
  const [topLimit, setTopLimit] = useState('10');

  const [overview, setOverview] = useState(null);
  const [dailyViews, setDailyViews] = useState([]);
  const [topArticles, setTopArticles] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  const [selectedArticleId, setSelectedArticleId] = useState(null);
  const [articleDetails, setArticleDetails] = useState(null);
  const [articleDetailsLoading, setArticleDetailsLoading] = useState(false);

  const requestParams = useMemo(() => {
    const params = {};
    if (appliedFilters.date_from) params.date_from = appliedFilters.date_from;
    if (appliedFilters.date_to) params.date_to = appliedFilters.date_to;
    return params;
  }, [appliedFilters]);

  const loadDashboard = useCallback(async (filters = requestParams, limit = topLimit) => {
    setDashboardLoading(true);
    setDashboardError('');

    const params = {};
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;

    try {
      const [overviewResponse, topResponse] = await Promise.all([
        getArticleAnalyticsOverview(params),
        getTopViewedArticles({ ...params, limit: Number(limit) || 10 })
      ]);

      setOverview(overviewResponse);
      setDailyViews(
        Array.isArray(overviewResponse.daily_views)
          ? overviewResponse.daily_views
          : []
      );
      setTopArticles(
        Array.isArray(topResponse.articles)
          ? topResponse.articles
          : []
      );
    } catch (error) {
      console.error('Article analytics dashboard error:', error);
      const message =
        error?.response?.data?.message ||
        'Unable to load article analytics.';
      setDashboardError(message);
      toast.error(message);
    } finally {
      setDashboardLoading(false);
    }
  }, [requestParams, topLimit]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!selectedArticleId) {
      setArticleDetails(null);
      return undefined;
    }

    let active = true;
    setArticleDetailsLoading(true);

    const params = {};
    if (appliedFilters.date_from) params.date_from = appliedFilters.date_from;
    if (appliedFilters.date_to) params.date_to = appliedFilters.date_to;

    getArticleAnalyticsById(selectedArticleId, params)
      .then((response) => {
        if (active) setArticleDetails(response);
      })
      .catch((error) => {
        console.error('Single article analytics error:', error);
        if (active) {
          toast.error(
            error?.response?.data?.message ||
            'Unable to load this article analytics.'
          );
          setSelectedArticleId(null);
        }
      })
      .finally(() => {
        if (active) setArticleDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedArticleId, appliedFilters]);

  const handleDateChange = (key, value) => {
    setDateFilters((current) => ({
      ...current,
      [key]: value
    }));
  };

  const handleApplyDates = (event) => {
    event.preventDefault();

    if (
      dateFilters.date_from &&
      dateFilters.date_to &&
      dateFilters.date_from > dateFilters.date_to
    ) {
      toast.error('From date cannot be later than To date.');
      return;
    }

    setAppliedFilters({ ...dateFilters });
  };

  const handlePreset = (days) => {
    const range = days === 'all' ? { date_from: '', date_to: '' } : getDateRange(days);
    setDateFilters(range);
    setAppliedFilters(range);
  };

  const handleTopLimitChange = (event) => {
    setTopLimit(event.target.value);
  };

  const stats = overview?.stats || {};
  const modalArticle = articleDetails?.article;
  const modalStats = articleDetails?.stats || {};
  const modalReferrers = Array.isArray(articleDetails?.referrers)
    ? articleDetails.referrers
    : [];

  const dateRangeLabel = useMemo(() => {
    if (!appliedFilters.date_from && !appliedFilters.date_to) return 'All time';
    if (appliedFilters.date_from && appliedFilters.date_to) {
      return `${formatDate(appliedFilters.date_from)} – ${formatDate(appliedFilters.date_to)}`;
    }
    if (appliedFilters.date_from) return `From ${formatDate(appliedFilters.date_from)}`;
    return `Until ${formatDate(appliedFilters.date_to)}`;
  }, [appliedFilters]);

  return (
    <div className="article-analytics-page">
      <div className="article-analytics-page-header">
        <div>
          <div className="article-analytics-eyebrow">
          <strong>ANALYTICS</strong>
          </div>
          <h1>Article Analytics</h1>
          <p>Understand readership, article performance and daily traffic across your newsroom.</p>
        </div>

        <button
          type="button"
          className="article-analytics-refresh-btn"
          onClick={() => loadDashboard()}
          disabled={dashboardLoading}
        >
          <span aria-hidden="true">↻</span> Refresh
        </button>
      </div>

      <section className="article-analytics-filter-panel">
        <div className="article-analytics-filter-intro">
          <div>
            <h2>Reporting Period</h2>
            <p>Choose the dates used for the analytics below.</p>
          </div>
          <span className="article-analytics-period-label">{dateRangeLabel}</span>
        </div>

        <div className="article-analytics-presets" aria-label="Date range presets">
          <button type="button" onClick={() => handlePreset(7)}>Last 7 days</button>
          <button type="button" onClick={() => handlePreset(30)}>Last 30 days</button>
          <button type="button" onClick={() => handlePreset(90)}>Last 90 days</button>
          <button type="button" onClick={() => handlePreset('all')}>All time</button>
        </div>

        <form className="article-analytics-date-form" onSubmit={handleApplyDates}>
          <div className="article-analytics-date-field">
            <label htmlFor="analytics-date-from">From date</label>
            <input
              id="analytics-date-from"
              type="date"
              value={dateFilters.date_from}
              onChange={(event) => handleDateChange('date_from', event.target.value)}
            />
          </div>

          <div className="article-analytics-date-field">
            <label htmlFor="analytics-date-to">To date</label>
            <input
              id="analytics-date-to"
              type="date"
              value={dateFilters.date_to}
              onChange={(event) => handleDateChange('date_to', event.target.value)}
            />
          </div>

          <button type="submit" className="article-analytics-apply-btn">
            Apply Period
          </button>
        </form>
      </section>

      {dashboardError && !overview ? (
        <div className="article-analytics-page-error">
          <strong>Analytics could not be loaded</strong>
          <p>{dashboardError}</p>
          <button type="button" onClick={() => loadDashboard()}>Try Again</button>
        </div>
      ) : (
        <>
          <section className="article-analytics-stats-grid">
            <StatCard
              label="Total Views"
              value={stats.total_views}
              note="Article views in the selected period"
              icon="◉"
              loading={dashboardLoading && !overview}
            />
            <StatCard
              label="Unique Visitors"
              value={stats.unique_visitors}
              note="Distinct anonymous visitor IDs"
              icon="◎"
              loading={dashboardLoading && !overview}
            />
            <StatCard
              label="Articles Viewed"
              value={stats.articles_viewed}
              note="Different articles receiving views"
              icon="▤"
              loading={dashboardLoading && !overview}
            />
            <StatCard
              label="Active Days"
              value={stats.active_days}
              note="Days with at least one recorded view"
              icon="▦"
              loading={dashboardLoading && !overview}
            />
          </section>

          <section className="article-analytics-panel article-analytics-trend-panel">
            <div className="article-analytics-panel-header">
              <div>
                <h2>Daily Article Views</h2>
                <p>Daily view activity across all published articles.</p>
              </div>
              <span className="article-analytics-panel-meta">{dateRangeLabel}</span>
            </div>
            <DailyViewsChart data={dailyViews} loading={dashboardLoading && !overview} />
          </section>

          <section className="article-analytics-panel article-analytics-top-panel">
            <div className="article-analytics-panel-header article-analytics-top-header">
              <div>
                <h2>Top Viewed Articles</h2>
                <p>Articles ranked by recorded views during this period.</p>
              </div>

              <div className="article-analytics-limit-control">
                <label htmlFor="analytics-top-limit">Show</label>
                <select
                  id="analytics-top-limit"
                  value={topLimit}
                  onChange={handleTopLimitChange}
                  disabled={dashboardLoading}
                >
                  <option value="10">Top 10</option>
                  <option value="20">Top 20</option>
                  <option value="50">Top 50</option>
                  <option value="100">Top 100</option>
                </select>
              </div>
            </div>

            <div className="article-analytics-table-wrap">
              {dashboardLoading && !topArticles.length ? (
                <div className="article-analytics-table-loading">
                  <span className="article-analytics-skeleton" />
                  <span className="article-analytics-skeleton" />
                  <span className="article-analytics-skeleton" />
                  <span className="article-analytics-skeleton" />
                </div>
              ) : topArticles.length === 0 ? (
                <EmptyTable message="No article views were recorded in the selected period." />
              ) : (
                <table className="article-analytics-table">
                  <thead>
                    <tr>
                      <th className="article-analytics-rank-heading">Rank</th>
                      <th>Article</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Views</th>
                      <th>Unique Visitors</th>
                      <th className="article-analytics-action-heading">Analytics</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topArticles.map((article, index) => (
                      <tr key={article.id}>
                        <td>
                          <span className={`article-analytics-rank ${index < 3 ? 'is-top-three' : ''}`}>
                            {index + 1}
                          </span>
                        </td>
                        <td>
                          <div className="article-analytics-title-cell">
                            <strong>{article.title || 'Untitled article'}</strong>
                            {article.slug && <small>/{article.slug}</small>}
                          </div>
                        </td>
                        <td>
                          <span className="article-analytics-category">
                            {article.category_name || 'Uncategorized'}
                          </span>
                        </td>
                        <td>
                          <span className={`article-analytics-status ${getArticleStatusClass(article.status)}`}>
                            {article.status || 'Unknown'}
                          </span>
                        </td>
                        <td>
                          <strong className="article-analytics-number">
                            {formatNumber(article.views)}
                          </strong>
                        </td>
                        <td>
                          <span className="article-analytics-muted-number">
                            {formatNumber(article.unique_visitors)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="article-analytics-view-btn"
                            onClick={() => setSelectedArticleId(article.id)}
                          >
                            View details <span aria-hidden="true">→</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}

      {selectedArticleId && (
        <div
          className="article-analytics-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedArticleId(null);
          }}
        >
          <section
            className="article-analytics-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="article-analytics-detail-title"
          >
            <div className="article-analytics-modal-header">
              <div>
                <span>ARTICLE PERFORMANCE</span>
                <h2 id="article-analytics-detail-title">Article Analytics</h2>
              </div>
              <button
                type="button"
                className="article-analytics-modal-close"
                aria-label="Close article analytics"
                onClick={() => setSelectedArticleId(null)}
              >
                ×
              </button>
            </div>

            {articleDetailsLoading ? (
              <div className="article-analytics-modal-loading">
                <span className="article-analytics-skeleton" />
                <span className="article-analytics-skeleton" />
                <span className="article-analytics-skeleton" />
              </div>
            ) : articleDetails ? (
              <div className="article-analytics-modal-content">
                <div className="article-analytics-article-heading">
                  <div>
                    <h3>{modalArticle?.title || 'Untitled article'}</h3>
                    <p>
                      {modalArticle?.category_name || 'Uncategorized'}
                      {modalArticle?.slug ? ` · /${modalArticle.slug}` : ''}
                    </p>
                  </div>
                  <span className={`article-analytics-status ${getArticleStatusClass(modalArticle?.status)}`}>
                    {modalArticle?.status || 'Unknown'}
                  </span>
                </div>

                <div className="article-analytics-detail-stats">
                  <div>
                    <span>Total Views</span>
                    <strong>{formatNumber(modalStats.total_views)}</strong>
                  </div>
                  <div>
                    <span>Unique Visitors</span>
                    <strong>{formatNumber(modalStats.unique_visitors)}</strong>
                  </div>
                  <div>
                    <span>First Viewed</span>
                    <strong>{formatDateTime(modalStats.first_viewed_at)}</strong>
                  </div>
                  <div>
                    <span>Last Viewed</span>
                    <strong>{formatDateTime(modalStats.last_viewed_at)}</strong>
                  </div>
                </div>

                <div className="article-analytics-modal-section">
                  <div className="article-analytics-modal-section-heading">
                    <h3>Daily Views</h3>
                    <p>Views and unique visitors by day.</p>
                  </div>
                  <DailyViewsChart
                    data={articleDetails.daily_views || []}
                    loading={false}
                  />
                </div>

                <div className="article-analytics-referrers-section">
                  <div className="article-analytics-modal-section-heading">
                    <h3>Top Referrers</h3>
                    <p>Sources that brought readers to this article.</p>
                  </div>

                  {modalReferrers.length === 0 ? (
                    <div className="article-analytics-no-referrers">
                      No referrer data available for this period.
                    </div>
                  ) : (
                    <div className="article-analytics-referrer-list">
                      {modalReferrers.map((item, index) => (
                        <div className="article-analytics-referrer-row" key={`${item.referrer}-${index}`}>
                          <span className="article-analytics-referrer-rank">{index + 1}</span>
                          <span className="article-analytics-referrer-name" title={item.referrer}>
                            {item.referrer}
                          </span>
                          <strong>{formatNumber(item.views)}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="article-analytics-published-date">
                  <span>Published</span>
                  <strong>{formatDateTime(modalArticle?.published_at)}</strong>
                </div>
              </div>
            ) : (
              <div className="article-analytics-modal-empty">
                Article analytics are unavailable.
              </div>
            )}

            <div className="article-analytics-modal-footer">
              <button
                type="button"
                className="article-analytics-close-btn"
                onClick={() => setSelectedArticleId(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default ArticleAnalytics;
