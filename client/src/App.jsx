import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateTicket from './pages/CreateTicket';
import MyTickets from './pages/MyTickets';
import TicketDetail from './pages/TicketDetail';
import AdminDashboard from './pages/AdminDashboard';
import AdminTicketDetail from './pages/AdminTicketDetail';
import AdminTickets from './pages/AdminTickets';
import ActivityLog from './pages/ActivityLog';

function App() {
  const { user } = useAuth();

  return (
    <div className="app">
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Navbar />
      <main className="main-content">
        <div className="container">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />

            {/* User Routes */}
            <Route path="/" element={
              <PrivateRoute>
                {user?.role === 'admin' ? <AdminDashboard /> : <Dashboard />}
              </PrivateRoute>
            } />
            <Route path="/tickets" element={<PrivateRoute><MyTickets /></PrivateRoute>} />
            <Route path="/tickets/create" element={<PrivateRoute><CreateTicket /></PrivateRoute>} />
            <Route path="/tickets/:id" element={<PrivateRoute><TicketDetail /></PrivateRoute>} />

            {/* Admin Routes */}
            <Route path="/admin/dashboard" element={
              <PrivateRoute adminOnly><AdminDashboard /></PrivateRoute>
            } />
            <Route path="/admin/tickets" element={
              <PrivateRoute adminOnly><AdminTickets /></PrivateRoute>
            } />
            <Route path="/admin/tickets/:id" element={
              <PrivateRoute adminOnly><AdminTicketDetail /></PrivateRoute>
            } />
            <Route path="/admin/activity" element={
              <PrivateRoute adminOnly><ActivityLog /></PrivateRoute>
            } />

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
