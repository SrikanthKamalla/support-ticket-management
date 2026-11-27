import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiEdit2, FiTrash2, FiSend, FiArrowLeft } from 'react-icons/fi';

const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    try {
      const res = await api.get(`/tickets/${id}`);
      setTicket(res.data.data.ticket);
      setComments(res.data.data.comments);
      setEditData({
        title: res.data.data.ticket.title,
        description: res.data.data.ticket.description,
        category: res.data.data.ticket.category,
        priority: res.data.data.ticket.priority,
      });
    } catch (error) {
      toast.error('Ticket not found');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/tickets/${id}`, editData);
      toast.success('Ticket updated!');
      setEditing(false);
      fetchTicket();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    try {
      await api.delete(`/tickets/${id}`);
      toast.success('Ticket deleted');
      navigate('/tickets');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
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

  const canEdit = ticket.user._id === user.id && !['resolved', 'closed'].includes(ticket.status);

  return (
    <div>
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-outline"><FiArrowLeft /> Back</button>
        {canEdit && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => setEditing(!editing)} className="btn btn-sm btn-outline">
              <FiEdit2 /> {editing ? 'Cancel' : 'Edit'}
            </button>
            <button onClick={handleDelete} className="btn btn-sm btn-danger"><FiTrash2 /> Delete</button>
          </div>
        )}
      </div>

      <div className="detail-grid">
        <div>
          {editing ? (
            <div className="card">
              <div className="card-body">
                <form onSubmit={handleUpdate}>
                  <div className="form-group">
                    <label>Title</label>
                    <input type="text" className="form-control" value={editData.title}
                      onChange={(e) => setEditData({ ...editData, title: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea className="form-control" value={editData.description} rows={5}
                      onChange={(e) => setEditData({ ...editData, description: e.target.value })} required />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Category</label>
                      <select className="form-control" value={editData.category}
                        onChange={(e) => setEditData({ ...editData, category: e.target.value })}>
                        <option value="support">Support</option>
                        <option value="bug">Bug</option>
                        <option value="feature">Feature</option>
                        <option value="inquiry">Inquiry</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Priority</label>
                      <select className="form-control" value={editData.priority}
                        onChange={(e) => setEditData({ ...editData, priority: e.target.value })}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-body">
                <h2 style={{ marginBottom: '0.5rem' }}>{ticket.title}</h2>
                <div className="ticket-meta" style={{ marginBottom: '1.5rem' }}>
                  <span>#{ticket._id.slice(-6)}</span>
                  <span>Created {formatDate(ticket.createdAt)}</span>
                </div>
                <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{ticket.description}</p>
              </div>
            </div>
          )}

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
                        {c.user.name}
                        {c.user.role === 'admin' && <span className="admin-badge">Admin</span>}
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
                    placeholder="Add a comment..."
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

        {/* Sidebar */}
        <div>
          <div className="card">
            <div className="card-body">
              <div className="detail-row">
                <div className="detail-label">Status</div>
                <span className={`badge badge-${ticket.status}`}>{ticket.status}</span>
              </div>
              <div className="detail-row">
                <div className="detail-label">Priority</div>
                <span className={`badge badge-${ticket.priority}`}>{ticket.priority}</span>
              </div>
              <div className="detail-row">
                <div className="detail-label">Category</div>
                <div className="detail-value" style={{ textTransform: 'capitalize' }}>{ticket.category}</div>
              </div>
              <div className="detail-row">
                <div className="detail-label">Created By</div>
                <div className="detail-value">{ticket.user.name}</div>
              </div>
              {ticket.assignedTo && (
                <div className="detail-row">
                  <div className="detail-label">Assigned To</div>
                  <div className="detail-value">{ticket.assignedTo.name}</div>
                </div>
              )}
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
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
