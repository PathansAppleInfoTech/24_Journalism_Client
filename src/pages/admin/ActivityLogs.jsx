import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';

import toast from 'react-hot-toast';

import {
  getActivityLogStats,
  getActivityLogs,
  getActivityLogById
} from '../../services/activityLogService';

import './ActivityLogs.css';

const INITIAL_FILTERS = {
  search: '',
  action: '',
  entity_type: '',
  user_id: '',
  date_from: '',
  date_to: ''
};

const formatNumber = (value) => {
  return Number(value || 0).toLocaleString('en-IN');
};

const formatDateTime = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatAction = (action) => {
  if (!action) return 'Unknown action';

  return String(action)
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const parseMeta = (meta) => {
  if (meta === null || meta === undefined || meta === '') {
    return null;
  }

  if (typeof meta !== 'string') {
    return meta;
  }

  try {
    return JSON.parse(meta);
  } catch {
    return meta;
  }
};

const getMetaText = (meta) => {
  const parsed = parseMeta(meta);

  if (parsed === null) {
    return 'No metadata recorded.';
  }

  if (typeof parsed === 'string') {
    return parsed;
  }

  try {
    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(parsed);
  }
};

const getUserName = (userName) => {
  return userName || 'Unknown / Deleted User';
};

const StatCard = ({
  label,
  value,
  description,
  icon,
  loading
}) => (
  <div className="activity-stat-card">
    <div className="activity-stat-top">
      <span className="activity-stat-label">{label}</span>
      <span className="activity-stat-icon">{icon}</span>
    </div>

    <div className="activity-stat-value">
      {loading ? (
        <span className="activity-skeleton activity-value-skeleton" />
      ) : (
        formatNumber(value)
      )}
    </div>

    <div className="activity-stat-description">
      {description}
    </div>
  </div>
);

const EmptyState = ({ message }) => (
  <div className="activity-empty-state">
    <div className="activity-empty-icon">◷</div>
    <h3>No activity found</h3>
    <p>{message}</p>
  </div>
);

const ActivityLogs = () => {
  const [stats, setStats] = useState(null);
  const [topActions, setTopActions] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [statsLoading, setStatsLoading] = useState(true);

  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState('');

  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const [selectedLog, setSelectedLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showDetails, setShowDetails] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);

    try {
      const response = await getActivityLogStats();

      setStats(response.stats || null);
      setTopActions(
        Array.isArray(response.topActions)
          ? response.topActions
          : []
      );

      setRecentActivity(
        Array.isArray(response.recentActivity)
          ? response.recentActivity
          : []
      );
    } catch (error) {
      console.error('Activity statistics error:', error);

      toast.error(
        error?.response?.data?.message ||
        'Unable to load activity statistics.'
      );
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError('');

    const params = {
      page,
      limit: 20
    };

    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params[key] = value;
      }
    });

    try {
      const response = await getActivityLogs(params);

      setLogs(
        Array.isArray(response.logs)
          ? response.logs
          : []
      );

      setPagination(
        response.pagination || {
          page,
          limit: 20,
          total: 0,
          totalPages: 0
        }
      );
    } catch (error) {
      console.error('Activity logs error:', error);

      const message =
        error?.response?.data?.message ||
        'Unable to load activity logs.';

      setLogsError(message);
      toast.error(message);
    } finally {
      setLogsLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleFilterChange = (key, value) => {
    setDraftFilters((current) => ({
      ...current,
      [key]: value
    }));
  };

  const handleApplyFilters = (event) => {
    event.preventDefault();

    if (
      draftFilters.date_from &&
      draftFilters.date_to &&
      draftFilters.date_from > draftFilters.date_to
    ) {
      toast.error('From date cannot be later than To date.');
      return;
    }

    if (
      draftFilters.user_id &&
      (
        !/^\d+$/.test(draftFilters.user_id) ||
        Number(draftFilters.user_id) < 1
      )
    ) {
      toast.error('Please enter a valid User ID.');
      return;
    }

    setPage(1);

    setAppliedFilters({
      search: draftFilters.search.trim(),
      action: draftFilters.action.trim(),
      entity_type: draftFilters.entity_type.trim(),
      user_id: draftFilters.user_id.trim(),
      date_from: draftFilters.date_from,
      date_to: draftFilters.date_to
    });
  };

  const handleClearFilters = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleOpenDetails = async (id) => {
    setShowDetails(true);
    setSelectedLog(null);
    setDetailLoading(true);

    try {
      const response = await getActivityLogById(id);
      setSelectedLog(response);
    } catch (error) {
      console.error('Activity log details error:', error);

      toast.error(
        error?.response?.data?.message ||
        'Unable to load activity details.'
      );

      setShowDetails(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
    setSelectedLog(null);
  };

  const totalPages = Math.max(
    1,
    Number(pagination.totalPages || 0)
  );

  const currentPage = Number(pagination.page || page);

  const hasActiveFilters = useMemo(() => {
    return Object.values(appliedFilters).some(
      (value) => value !== ''
    );
  }, [appliedFilters]);

  const maxActionCount = useMemo(() => {
    return Math.max(
      1,
      ...topActions.map((item) => Number(item.total || 0))
    );
  }, [topActions]);

  return (
    <div className="activity-logs-page">

      {/* PAGE HEADER */}
      <div className="activity-page-header">
        <div>
          <div className="activity-eyebrow">

            <strong>WEBSITE ACTIVITIES</strong>
          </div>

          <h1>Activity Logs</h1>

          <p>
            Monitor administrative actions and activities
            across your newsroom.
          </p>
        </div>

        <button
          type="button"
          className="activity-refresh-btn"
          onClick={() => {
            loadStats();
            loadLogs();
          }}
          disabled={statsLoading || logsLoading}
        >
          <span className="activity-refresh-icon">↻</span>
          Refresh
        </button>
      </div>

      {/* STATISTICS */}
      <section className="activity-stats-grid">

        <StatCard
          label="Total Activities"
          value={stats?.total}
          description="All recorded activity"
          icon="▤"
          loading={statsLoading}
        />

        <StatCard
          label="Today"
          value={stats?.today}
          description="Activities recorded today"
          icon="◷"
          loading={statsLoading}
        />

        <StatCard
          label="Last 7 Days"
          value={stats?.last_7_days}
          description="Activity during the last 7 days"
          icon="▥"
          loading={statsLoading}
        />

        <StatCard
          label="Active Users Today"
          value={stats?.users_active_today}
          description="Unique users active today"
          icon="◎"
          loading={statsLoading}
        />

      </section>

      {/* INSIGHTS */}
      <section className="activity-insights-grid">

        <div className="activity-panel">
          <div className="activity-panel-header">
            <div>
              <h2>Top Actions</h2>
              <p>Most frequent actions in the last 30 days</p>
            </div>

            <span className="activity-panel-badge">
              Top 10
            </span>
          </div>

          {statsLoading ? (
            <div className="activity-insight-loading">
              <span className="activity-skeleton" />
              <span className="activity-skeleton" />
              <span className="activity-skeleton" />
            </div>
          ) : topActions.length === 0 ? (
            <div className="activity-small-empty">
              No action data available.
            </div>
          ) : (
            <div className="activity-action-list">
              {topActions.map((item, index) => {
                const count = Number(item.total || 0);
                const percentage = Math.max(
                  2,
                  (count / maxActionCount) * 100
                );

                return (
                  <div
                    className="activity-action-item"
                    key={`${item.action}-${index}`}
                  >
                    <div className="activity-action-info">
                      <span className="activity-action-name">
                        {formatAction(item.action)}
                      </span>

                      <strong>{formatNumber(count)}</strong>
                    </div>

                    <div className="activity-bar-track">
                      <div
                        className="activity-bar-fill"
                        style={{
                          width: `${percentage}%`
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="activity-panel">
          <div className="activity-panel-header">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest recorded activities</p>
            </div>

            <span className="activity-panel-badge">
              Latest 10
            </span>
          </div>

          {statsLoading ? (
            <div className="activity-insight-loading">
              <span className="activity-skeleton" />
              <span className="activity-skeleton" />
              <span className="activity-skeleton" />
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="activity-small-empty">
              No recent activity available.
            </div>
          ) : (
            <div className="activity-recent-list">
              {recentActivity.map((item) => (
                <div
                  className="activity-recent-item"
                  key={item.id}
                >
                  <div className="activity-recent-dot" />

                  <div className="activity-recent-content">
                    <div className="activity-recent-title">
                      {formatAction(item.action)}
                    </div>

                    <div className="activity-recent-meta">
                      <span>
                        {getUserName(item.user_name)}
                      </span>

                      {item.entity_type && (
                        <>
                          <span className="activity-meta-separator">
                            ·
                          </span>
                          <span>{item.entity_type}</span>
                        </>
                      )}
                    </div>

                    <time>
                      {formatDateTime(item.created_at)}
                    </time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </section>

      {/* ACTIVITY TABLE */}
      <section className="activity-panel activity-table-panel">

        <div className="activity-panel-header activity-table-heading">
          <div>
            <h2>All Activity</h2>
            <p>
              Search, filter and inspect recorded activities.
            </p>
          </div>

          <div className="activity-total-count">
            {formatNumber(pagination.total)} records
          </div>
        </div>

        {/* FILTERS */}
        <form
          className="activity-filters"
          onSubmit={handleApplyFilters}
        >
          <div className="activity-filter-grid">

            <div className="activity-filter-field activity-search-field">
              <label htmlFor="activity-search">
                Search
              </label>

              <input
                id="activity-search"
                type="text"
                placeholder="Search action, user, email, IP..."
                value={draftFilters.search}
                onChange={(event) =>
                  handleFilterChange('search', event.target.value)
                }
              />
            </div>

            <div className="activity-filter-field">
              <label htmlFor="activity-action">
                Action
              </label>

              <input
                id="activity-action"
                type="text"
                placeholder="e.g. article.create"
                value={draftFilters.action}
                onChange={(event) =>
                  handleFilterChange('action', event.target.value)
                }
              />
            </div>

            <div className="activity-filter-field">
              <label htmlFor="activity-entity">
                Entity Type
              </label>

              <input
                id="activity-entity"
                type="text"
                placeholder="e.g. article"
                value={draftFilters.entity_type}
                onChange={(event) =>
                  handleFilterChange('entity_type', event.target.value)
                }
              />
            </div>

            <div className="activity-filter-field">
              <label htmlFor="activity-user-id">
                User ID
              </label>

              <input
                id="activity-user-id"
                type="number"
                min="1"
                placeholder="Enter user ID"
                value={draftFilters.user_id}
                onChange={(event) =>
                  handleFilterChange('user_id', event.target.value)
                }
              />
            </div>

            <div className="activity-filter-field">
              <label htmlFor="activity-date-from">
                From Date
              </label>

              <input
                id="activity-date-from"
                type="date"
                value={draftFilters.date_from}
                onChange={(event) =>
                  handleFilterChange('date_from', event.target.value)
                }
              />
            </div>

            <div className="activity-filter-field">
              <label htmlFor="activity-date-to">
                To Date
              </label>

              <input
                id="activity-date-to"
                type="date"
                value={draftFilters.date_to}
                onChange={(event) =>
                  handleFilterChange('date_to', event.target.value)
                }
              />
            </div>

          </div>

          <div className="activity-filter-actions">
            <button
              type="submit"
              className="activity-primary-btn"
            >
              Apply Filters
            </button>

            <button
              type="button"
              className="activity-secondary-btn"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters && Object.values(draftFilters).every((value) => value === '')}
            >
              Clear Filters
            </button>

            {hasActiveFilters && (
              <span className="activity-filter-applied">
                Filters applied
              </span>
            )}
          </div>
        </form>

        {/* TABLE */}
        <div className="activity-table-wrapper">

          {logsLoading ? (
            <div className="activity-table-loading">
              <div className="activity-loading-line" />
              <div className="activity-loading-line" />
              <div className="activity-loading-line" />
              <div className="activity-loading-line" />
              <div className="activity-loading-line" />
            </div>
          ) : logsError ? (
            <div className="activity-table-error">
              <h3>Unable to load activity logs</h3>
              <p>{logsError}</p>

              <button
                type="button"
                className="activity-primary-btn"
                onClick={loadLogs}
              >
                Try Again
              </button>
            </div>
          ) : logs.length === 0 ? (
            <EmptyState message="There are no activity records matching your filters." />
          ) : (
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>User</th>
                  <th>Entity</th>
                  <th>IP Address</th>
                  <th>Date & Time</th>
                  <th className="activity-th-action">Details</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="activity-table-action">
                        <span className="activity-action-tag">
                          {formatAction(log.action)}
                        </span>

                        <small>
                          Log #{log.id}
                        </small>
                      </div>
                    </td>

                    <td>
                      <div className="activity-user-cell">
                        <span className="activity-user-avatar">
                          {(log.user_name || '?')
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        <div>
                          <strong>
                            {getUserName(log.user_name)}
                          </strong>

                          <small>
                            {log.user_email || 'No email available'}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="activity-entity-cell">
                        <span>
                          {log.entity_type || '—'}
                        </span>

                        {log.entity_id !== null &&
                          log.entity_id !== undefined && (
                            <small>
                              ID: {log.entity_id}
                            </small>
                          )}
                      </div>
                    </td>

                    <td>
                      <span className="activity-ip">
                        {log.ip || '—'}
                      </span>
                    </td>

                    <td>
                      <span className="activity-date">
                        {formatDateTime(log.created_at)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="activity-view-btn"
                        onClick={() => handleOpenDetails(log.id)}
                      >
                        View
                        <span>→</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

        </div>

        {/* PAGINATION */}
        {!logsLoading && logs.length > 0 && (
          <div className="activity-pagination">

            <div className="activity-pagination-info">
              Showing{' '}
              <strong>
                {(currentPage - 1) * Number(pagination.limit || 20) + 1}
              </strong>
              {' '}to{' '}
              <strong>
                {Math.min(
                  currentPage * Number(pagination.limit || 20),
                  Number(pagination.total || 0)
                )}
              </strong>
              {' '}of{' '}
              <strong>{formatNumber(pagination.total)}</strong>
              {' '}records
            </div>

            <div className="activity-pagination-controls">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1 || logsLoading}
              >
                ← Previous
              </button>

              <span>
                Page <strong>{currentPage}</strong> of{' '}
                <strong>{totalPages}</strong>
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                disabled={currentPage >= totalPages || logsLoading}
              >
                Next →
              </button>
            </div>

          </div>
        )}

      </section>

      {/* DETAILS MODAL */}
      {showDetails && (
        <div
          className="activity-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseDetails();
            }
          }}
        >
          <div
            className="activity-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="activity-details-title"
          >

            <div className="activity-modal-header">
              <div>
                <span className="activity-modal-eyebrow">
                  ACTIVITY RECORD
                </span>

                <h2 id="activity-details-title">
                  Activity Details
                </h2>
              </div>

              <button
                type="button"
                className="activity-modal-close"
                onClick={handleCloseDetails}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            {detailLoading ? (
              <div className="activity-modal-loading">
                <div className="activity-loading-line" />
                <div className="activity-loading-line" />
                <div className="activity-loading-line" />
                <div className="activity-loading-line" />
              </div>
            ) : selectedLog ? (
              <div className="activity-modal-content">

                <div className="activity-detail-highlight">
                  <span className="activity-detail-label">
                    ACTION
                  </span>

                  <h3>
                    {formatAction(selectedLog.action)}
                  </h3>

                  <span className="activity-detail-id">
                    Log #{selectedLog.id}
                  </span>
                </div>

                <div className="activity-detail-grid">

                  <div className="activity-detail-item">
                    <span>User</span>
                    <strong>
                      {getUserName(selectedLog.user_name)}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>Email</span>
                    <strong>
                      {selectedLog.user_email || '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>Designation</span>
                    <strong>
                      {selectedLog.user_designation || '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>User ID</span>
                    <strong>
                      {selectedLog.user_id ?? '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>Entity Type</span>
                    <strong>
                      {selectedLog.entity_type || '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>Entity ID</span>
                    <strong>
                      {selectedLog.entity_id ?? '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>IP Address</span>
                    <strong>
                      {selectedLog.ip || '—'}
                    </strong>
                  </div>

                  <div className="activity-detail-item">
                    <span>Date & Time</span>
                    <strong>
                      {formatDateTime(selectedLog.created_at)}
                    </strong>
                  </div>

                </div>

                <div className="activity-meta-section">
                  <div className="activity-meta-heading">
                    <div>
                      <h3>Metadata</h3>
                      <p>Additional information recorded for this action</p>
                    </div>
                  </div>

                  <pre className="activity-meta-code">
                    {getMetaText(selectedLog.meta)}
                  </pre>
                </div>

              </div>
            ) : (
              <div className="activity-small-empty">
                Activity details are unavailable.
              </div>
            )}

            <div className="activity-modal-footer">
              <button
                type="button"
                className="activity-secondary-btn"
                onClick={handleCloseDetails}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default ActivityLogs;