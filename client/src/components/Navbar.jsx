import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiLogOut, FiUser, FiGrid, FiList, FiPlus, FiActivity } from 'react-icons/fi';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const isActive = (path) => {
    if (path === '/' || path === '/admin/dashboard') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const navLinkStyle = (path) => ({
    background: isActive(path) ? 'var(--primary)' : 'transparent',
    color: isActive(path) ? 'white' : 'var(--text)',
    borderColor: isActive(path) ? 'var(--primary)' : 'var(--border)',
  });

  return (
    <nav style={{
      background: 'white',
      borderBottom: '1px solid var(--border)',
      padding: '0 1.5rem',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: 'var(--shadow)',
    }}>
      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 60,
      }}>
        <Link to="/" style={{
          fontSize: '1.25rem',
          fontWeight: 700,
          color: 'var(--primary)',
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}>
          🎫 HelpDesk
        </Link>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
        }}>
          {user.role === 'admin' ? (
            <>
              <Link to="/admin/dashboard" className="btn btn-sm btn-outline" style={navLinkStyle('/admin/dashboard')}><FiGrid /> Dashboard</Link>
              <Link to="/admin/tickets" className="btn btn-sm btn-outline" style={navLinkStyle('/admin/tickets')}><FiList /> All Tickets</Link>
              <Link to="/admin/activity" className="btn btn-sm btn-outline" style={navLinkStyle('/admin/activity')}><FiActivity /> Activity</Link>
            </>
          ) : (
            <>
              <Link to="/" className="btn btn-sm btn-outline" style={navLinkStyle('/')}><FiGrid /> Dashboard</Link>
              <Link to="/tickets" className="btn btn-sm btn-outline" style={navLinkStyle('/tickets')}><FiList /> My Tickets</Link>
              <Link to="/tickets/create" className="btn btn-sm btn-primary"><FiPlus /> New Ticket</Link>
            </>
          )}

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginLeft: '1rem',
            paddingLeft: '1rem',
            borderLeft: '1px solid var(--border)',
          }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
              <FiUser style={{ marginRight: 4, verticalAlign: 'middle' }} />
              {user.name}
              {user.role === 'admin' && <span className="admin-badge">Admin</span>}
            </span>
            <button onClick={handleLogout} className="btn btn-sm btn-outline" title="Logout">
              <FiLogOut />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
