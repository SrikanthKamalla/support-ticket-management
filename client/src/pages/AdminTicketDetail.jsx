import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSend, FiSave } from 'react-icons/fi';

const AdminTicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusUpdate, setStatusUpdate] = useState('');
  const [priorityUpdate, setPriorityUpdate] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [admins, setAdmins] = useState([]);

  useEffect(() => {
    fetchTicket();
    fetchAdmins();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const res = await api.get(`/admin/tickets/${id}`);
      const ticketData = res.data.data.ticket || res.data.data;
      const commentsData = res.data.data.comments || [];
      setTicket(ticketData);
      setComments(commentsData);
      setStatusUpdate(ticketData.status);
      setPriorityUpdate(ticketData.priority);
      setAssignedTo(ticketData.assignedTo?._id || '');
    } catch (error) {
      toast.error('Ticket not found');
      navigate('/admin/tickets');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmins = async () => {
    // No dedicated admin users endpoint; skip fetching admin list
    // The assignedTo dropdown will only show if admins are populated
  };

  const handleUpdateTicket = async () => {
    setSubmitting(true);
    try {
      await api.put(`/admin/tickets/${id}`, {
        status: statusUpdate,
        priority: priorityUpdate,
        assignedTo: assignedTo || undefined,
      });
      toast.success('Ticket updated!');
      fetchTicket();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/tickets/${id}/comments`, { text: newComment });
      setNewComment('');
      toast.success('Comment added!');
      fetchTicket();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (date) => new Date(date).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  if (loading) return <div className="loading"><div className="spinner"></div> Loading...</div>;
  if (!ticket) return null;

  return (
    <div>
      <div className="page-header">
        <button onClick={() => navigate('/admin/tickets')} className="btn btn-outline">
          <FiArrowLeft /> Back to Tickets
        </button>
        <span style={{ fontFamily: 'monospace', color: 'var(--text-light)' }}>
          #{ticket._id.slice(-6)}
        </span>
      </div>

      <div className="detail-grid">
        <div>
          {/* Ticket Details */}
          <div className="card">
            <div className="card-body">
              <h2 style={{ marginBottom: '0.5rem' }}>{ticket.title}</h2>
              <div className="ticket-meta" style={{ marginBottom: '1.5rem' }}>
                <span>By {ticket.user?.name || 'Unknown'}</span>
                <span>{formatDate(ticket.createdAt)}</span>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{ticket.description}</p>
            </div>
          </div>

          {/* Comments */}
          <div className="card" style={{ marginTop: '1.5rem' }}>
            <div className="card-header">
              <h3 style={{ fontSize: '1rem' }}>Comments ({comments.length})</h3>
            </div>
            <div className="card-body">
              {comments.length === 0 ? (
                <p style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>No comments yet.</p>
              ) : (
                comments.map((c) => (
                  <div key={c._id} className="comment">
                    <div className="comment-header">
                      <span className="comment-author">
                        {c.user?.name || 'Unknown'}
                        {c.user?.role === 'admin' && <span className="admin-badge">Admin</span>}
                      </span>
                      <span className="comment-date">{formatDate(c.createdAt)}</span>
                    </div>
                    <div className="comment-body">{c.text}</div>
                  </div>
                ))
              )}

              <form onSubmit={handleAddComment} style={{ marginTop: '1rem' }}>
                <div className="form-group">
                  <textarea
                    className="form-control"
                    placeholder="Add an admin comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  <FiSend /> {submitting ? 'Sending...' : 'Add Comment'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar - Admin Controls */}
        <div>
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: '1rem' }}>Ticket Details</h3>
            </div>
            <div className="card-body">
              <div className="detail-row">
                <div className="detail-label">Created By</div>
                <div className="detail-value">{ticket.user?.name || 'Unknown'}</div>
              </div>
              <div className="detail-row">
                <div className="detail-label">Email</div>
                <div className="detail-value" style={{ fontSize: '0.8125rem' }}>{ticket.user?.email || 'N/A'}</div>
              </div>
              <div className="detail-row">
                <div className="detail-label">Category</div>
                <div className="detail-value" style={{ textTransform: 'capitalize' }}>{ticket.category}</div>
              </div>
              <div className="detail-row">
                <div className="detail-label">Created</div>
                <div className="detail-value">{formatDate(ticket.createdAt)}</div>
              </div>
              <div className="detail-row">
                <div className="detail-label">Last Updated</div>
                <div className="detail-value">{formatDate(ticket.updatedAt)}</div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: '1rem' }}>
            <div className="card-header">
              <h3 style={{ fontSize: '1rem' }}>Admin Actions</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label>Status</label>
                <select
                  className="form-control"
                  value={statusUpdate}
                  onChange={(e) => setStatusUpdate(e.target.value)}
                >
                  <option value="open">Open</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  className="form-control"
                  value={priorityUpdate}
                  onChange={(e) => setPriorityUpdate(e.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              {admins.length > 0 && (
                <div className="form-group">
                  <label>Assign To</label>
                  <select
                    className="form-control"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {admins.map((admin) => (
                      <option key={admin._id} value={admin._id}>{admin.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <button
                onClick={handleUpdateTicket}
                className="btn btn-primary btn-block"
                disabled={submitting}
              >
                <FiSave /> {submitting ? 'Saving...' : 'Update Ticket'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminTicketDetail;
