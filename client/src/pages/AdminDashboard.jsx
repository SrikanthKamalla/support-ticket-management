import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { FiList, FiClock, FiCheckCircle, FiAlertTriangle, FiUsers, FiAlertCircle } from 'react-icons/fi';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  if (loading) {
    return <div className="loading"><div className="spinner"></div> Loading...</div>;
  }

  if (!data) return null;

  const { stats, recentTickets, ticketsByCategory } = data;

  return (
    <div>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <Link to="/admin/tickets" className="btn btn-primary"><FiList /> View All Tickets</Link>
      </div>

      <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <h3><FiList /> Total Tickets</h3>
          <div className="stat-value">{stats.totalTickets}</div>
        </div>
        <div className="stat-card">
          <h3><FiAlertCircle /> Open</h3>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.openTickets}</div>
        </div>
        <div className="stat-card">
          <h3><FiClock /> In Progress</h3>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.inProgressTickets}</div>
        </div>
        <div className="stat-card">
          <h3><FiCheckCircle /> Resolved</h3>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.resolvedTickets}</div>
        </div>
        <div className="stat-card">
          <h3><FiUsers /> Closed</h3>
          <div className="stat-value" style={{ color: 'var(--text-light)' }}>{stats.closedTickets}</div>
        </div>
        <div className="stat-card">
          <h3><FiAlertTriangle /> Urgent</h3>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.urgentTickets}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 style={{ fontSize: '1.125rem' }}>Recent Tickets</h2>
            <Link to="/admin/tickets" className="btn btn-sm btn-outline">View All</Link>
          </div>
          {recentTickets.length === 0 ? (
            <div className="empty-state">
              <h3>No tickets yet</h3>
              <p>Tickets will appear here once users create them.</p>
            </div>
          ) : (
            recentTickets.map((ticket) => (
              <Link
                key={ticket._id}
                to={`/admin/tickets/${ticket._id}`}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="ticket-item">
                  <div className="ticket-info">
                    <div className="ticket-title">{ticket.title}</div>
                    <div className="ticket-meta">
                      <span>{ticket.user?.name || 'Unknown'}</span>
                      <span>{formatDate(ticket.createdAt)}</span>
                    </div>
                  </div>
                  <div className="ticket-badges">
                    <span className={`badge badge-${ticket.priority}`}>{ticket.priority}</span>
                    <span className={`badge badge-${ticket.status}`}>{ticket.status}</span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: '1rem' }}>By Category</h3>
          </div>
          <div className="card-body">
            {ticketsByCategory.length === 0 ? (
              <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>No data yet.</p>
            ) : (
              ticketsByCategory.map((cat) => (
                <div key={cat._id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '0.625rem 0', borderBottom: '1px solid var(--border)',
                }}>
                  <span style={{ textTransform: 'capitalize', fontSize: '0.875rem' }}>{cat._id}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{cat.count}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-body" style={{ display: 'flex', gap: '2rem', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 600 }}>High Priority</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#c2410c' }}>{stats.highPriorityTickets}</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-light)', textTransform: 'uppercase', fontWeight: 600 }}>Total Users</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.totalUsers}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
