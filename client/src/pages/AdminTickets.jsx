import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { FiSearch } from 'react-icons/fi';

const AdminTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({
    status: '', priority: '', category: '', search: '', page: 1,
  });

  useEffect(() => {
    fetchTickets();
  }, [filters]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', filters.page);
      params.append('limit', '15');
      params.append('sortBy', 'createdAt');
      params.append('order', 'desc');
      if (filters.status) params.append('status', filters.status);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.category) params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);

      const res = await api.get(`/admin/tickets?${params}`);
      setTickets(res.data.data);
      setPagination(res.data.pagination);
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <div>
      <div className="page-header">
        <h1>All Tickets</h1>
        <span style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>
          {pagination.total || 0} total tickets
        </span>
      </div>

      <div className="filters">
        <div className="search-input">
          <FiSearch className="search-icon" />
          <input
            type="text"
            className="form-control"
            placeholder="Search tickets..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        <select
          className="form-control"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
        >
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select
          className="form-control"
          value={filters.priority}
          onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}
        >
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select
          className="form-control"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
        >
          <option value="">All Categories</option>
          <option value="support">Support</option>
          <option value="bug">Bug</option>
          <option value="feature">Feature</option>
          <option value="inquiry">Inquiry</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div> Loading...</div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <h3>No tickets found</h3>
            <p>Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>User</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                      #{ticket._id.slice(-6)}
                    </td>
                    <td>
                      <Link
                        to={`/admin/tickets/${ticket._id}`}
                        style={{ color: 'var(--text)', textDecoration: 'none', fontWeight: 500 }}
                      >
                        {ticket.title}
                      </Link>
                    </td>
                    <td style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>
                      {ticket.user?.name || 'Unknown'}
                    </td>
                    <td style={{ textTransform: 'capitalize', fontSize: '0.875rem' }}>{ticket.category}</td>
                    <td><span className={`badge badge-${ticket.priority}`}>{ticket.priority}</span></td>
                    <td><span className={`badge badge-${ticket.status}`}>{ticket.status}</span></td>
                    <td style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                      {ticket.assignedTo?.name || '—'}
                    </td>
                    <td style={{ fontSize: '0.8125rem', color: 'var(--text-light)' }}>
                      {formatDate(ticket.createdAt)}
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
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            disabled={filters.page <= 1}
          >Previous</button>
          {Array.from({ length: Math.min(pagination.pages, 10) }, (_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                className={filters.page === pageNum ? 'active' : ''}
                onClick={() => setFilters({ ...filters, page: pageNum })}
              >{pageNum}</button>
            );
          })}
          {pagination.pages > 10 && <span style={{ padding: '0 0.5rem' }}>...</span>}
          <button
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            disabled={filters.page >= pagination.pages}
          >Next</button>
        </div>
      )}
    </div>
  );
};

export default AdminTickets;
