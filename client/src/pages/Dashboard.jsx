import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiPlus, FiClock, FiCheckCircle, FiAlertCircle, FiList } from 'react-icons/fi';

const Dashboard = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ open: 0, inProgress: 0, resolved: 0, total: 0 });

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/tickets?limit=5&sortBy=createdAt&order=desc');
      setTickets(res.data.data);
      const total = res.data.pagination.total;

      // Get stats
      const [openRes, ipRes, resolvedRes] = await Promise.all([
        api.get('/tickets?status=open&limit=1'),
        api.get('/tickets?status=in-progress&limit=1'),
        api.get('/tickets?status=resolved&limit=1'),
      ]);

      setStats({
        total,
        open: openRes.data.pagination.total,
        inProgress: ipRes.data.pagination.total,
        resolved: resolvedRes.data.pagination.total,
      });
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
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

  return (
    <div>
      <div className="page-header">
        <h1>Welcome, {user.name}!</h1>
        <Link to="/tickets/create" className="btn btn-primary"><FiPlus /> New Ticket</Link>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <h3><FiList /> Total Tickets</h3>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <h3><FiAlertCircle /> Open</h3>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.open}</div>
        </div>
        <div className="stat-card">
          <h3><FiClock /> In Progress</h3>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.inProgress}</div>
        </div>
        <div className="stat-card">
          <h3><FiCheckCircle /> Resolved</h3>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.resolved}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 style={{ fontSize: '1.125rem' }}>Recent Tickets</h2>
          <Link to="/tickets" className="btn btn-sm btn-outline">View All</Link>
        </div>
        {tickets.length === 0 ? (
          <div className="empty-state">
            <h3>No tickets yet</h3>
            <p>Create your first support ticket to get started.</p>
            <Link to="/tickets/create" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              <FiPlus /> Create Ticket
            </Link>
          </div>
        ) : (
          tickets.map((ticket) => (
            <Link
              key={ticket._id}
              to={`/tickets/${ticket._id}`}
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div className="ticket-item">
                <div className="ticket-info">
                  <div className="ticket-title">{ticket.title}</div>
                  <div className="ticket-meta">
                    <span>#{ticket._id.slice(-6)}</span>
                    <span>{ticket.category}</span>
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
    </div>
  );
};

export default Dashboard;
