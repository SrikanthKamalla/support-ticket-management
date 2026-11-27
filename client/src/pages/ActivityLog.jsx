import { useState, useEffect } from 'react';
import api from '../services/api';
import { FiActivity, FiRefreshCw } from 'react-icons/fi';

const ActivityLog = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [eventType, setEventType] = useState('');

  useEffect(() => {
    fetchActivity();
  }, [page, eventType]);

  const fetchActivity = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', '20');
      if (eventType) params.append('eventType', eventType);

      const res = await api.get(`/admin/activity?${params}`);
      setActivities(res.data.data);
      setPagination(res.data.pagination);
    } catch (error) {
      console.error('Failed to fetch activity log:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => new Date(date).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const getEventColor = (type) => {
    const colors = {
      TICKET_CREATED: 'var(--success)',
      TICKET_UPDATED: 'var(--info)',
      TICKET_DELETED: 'var(--danger)',
      STATUS_CHANGED: 'var(--warning)',
      PRIORITY_CHANGED: '#f97316',
      COMMENT_ADDED: 'var(--primary)',
      TICKET_RESOLVED: '#059669',
      TICKET_ASSIGNED: 'var(--primary-light)',
      USER_REGISTERED: '#0ea5e9',
    };
    return colors[type] || 'var(--text-light)';
  };

  const getEventLabel = (type) => {
    return (type || '').replace(/_/g, ' ');
  };

  return (
    <div>
      <div className="page-header">
        <h1><FiActivity style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Activity Log</h1>
        <button onClick={fetchActivity} className="btn btn-outline btn-sm" disabled={loading}>
          <FiRefreshCw /> Refresh
        </button>
      </div>

      <div className="filters">
        <select
          className="form-control"
          value={eventType}
          onChange={(e) => { setEventType(e.target.value); setPage(1); }}
        >
          <option value="">All Events</option>
          <option value="TICKET_CREATED">Ticket Created</option>
          <option value="TICKET_UPDATED">Ticket Updated</option>
          <option value="TICKET_DELETED">Ticket Deleted</option>
          <option value="STATUS_CHANGED">Status Changed</option>
          <option value="PRIORITY_CHANGED">Priority Changed</option>
          <option value="COMMENT_ADDED">Comment Added</option>
          <option value="TICKET_RESOLVED">Ticket Resolved</option>
          <option value="TICKET_ASSIGNED">Ticket Assigned</option>
          <option value="USER_REGISTERED">User Registered</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div> Loading...</div>
        ) : activities.length === 0 ? (
          <div className="empty-state">
            <h3>No activity yet</h3>
            <p>Activity will be recorded as users interact with tickets.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User</th>
                  <th>Event</th>
                  <th>Ticket</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((activity) => (
                  <tr key={activity._id}>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-light)', whiteSpace: 'nowrap' }}>
                      {formatDate(activity.createdAt)}
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>
                      {activity.user?.name || 'System'}
                      {activity.user?.role === 'admin' && <span className="admin-badge">Admin</span>}
                    </td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: 'white',
                        background: getEventColor(activity.eventType),
                        textTransform: 'capitalize',
                      }}>
                        {getEventLabel(activity.eventType)}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>
                      {activity.ticket ? (
                        <span title={typeof activity.ticket === 'object' ? activity.ticket.title : ''}>
                          {typeof activity.ticket === 'object'
                            ? `#${(activity.ticket._id || '').slice(-6)} ${(activity.ticket.title || '').substring(0, 40)}${(activity.ticket.title || '').length > 40 ? '...' : ''}`
                            : `#${String(activity.ticket).slice(-6)}`
                          }
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-light)' }}>—</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-light)' }}>
                      {activity.message || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
          >Previous</button>
          {Array.from({ length: Math.min(pagination.pages, 10) }, (_, i) => (
            <button
              key={i + 1}
              className={page === i + 1 ? 'active' : ''}
              onClick={() => setPage(i + 1)}
            >{i + 1}</button>
          ))}
          {pagination.pages > 10 && <span style={{ padding: '0 0.5rem' }}>...</span>}
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= pagination.pages}
          >Next</button>
        </div>
      )}
    </div>
  );
};

export default ActivityLog;
