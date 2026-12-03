import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, Package, Truck, MapPin, LogOut, Users, Bell, ChevronRight, BarChart3, Moon, Sun, Menu, ShieldCheck, CheckCheck,
} from 'lucide-react';
import type { RootState } from '../store';
import { logout } from '../store/authSlice';
import { apiClient } from '../api/client';
import { Badge, Button, ConfirmDialog } from '../components/customs';
import type { NotificationDto } from '../types';

export function DashboardLayout() {
  const { user } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('dp_theme') === 'dark');
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const loadNotifications = () => {
    apiClient.get<NotificationDto[]>('/notifications', { params: { limit: 15 } })
      .then((res) => setNotifications(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('dp_theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('dp_theme', 'light');
    }
  }, [isDarkMode]);

  const roles = user?.roles ?? [];
  const isAdminOrDispatcher = roles.some((r) => ['SuperAdmin', 'Admin', 'Dispatcher'].includes(r));
  const isAdmin = roles.some((r) => ['SuperAdmin', 'Admin'].includes(r));
  const isDriver = roles.includes('DeliveryDriver');
  const isCustomer = roles.includes('Customer');
  const primaryRole = roles[0] || 'User';
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = async (id: string) => {
    try {
      await apiClient.post(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // Ignore transient error
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore transient error
    }
  };

  const handleLogout = async () => {
    setConfirmLogout(false);
    const refreshToken = localStorage.getItem('dp_refresh_token');
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // Proceed with local logout even if network call fails
    }
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="layout">
      <div
        className={`dp-sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div style={{
            width: '34px', height: '34px', borderRadius: '9px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
            boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)',
          }}>
            <Truck size={20} />
          </div>
          <span>DeliveryPro</span>
        </div>

        <div style={{
          padding: '0 0.5rem 1rem', marginBottom: '0.5rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}>
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', fontWeight: 700 }}>
            Active Workspace
          </div>
          <div style={{ color: '#e2e8f0', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.2rem' }}>
            <span>Global Fleet & Logistics</span>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
          </div>
        </div>

        <nav style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>
          {(isAdminOrDispatcher || isCustomer) && (
            <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Package size={18} />
              <span>{isCustomer ? 'My Orders' : 'Order Management'}</span>
            </NavLink>
          )}
          {(isAdminOrDispatcher || isDriver) && (
            <NavLink to="/deliveries" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <MapPin size={18} />
              <span>{isDriver ? 'My Deliveries' : 'Dispatch & Tracking'}</span>
            </NavLink>
          )}
          {isAdminOrDispatcher && (
            <NavLink to="/fleet" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Users size={18} />
              <span>Fleet & Drivers</span>
            </NavLink>
          )}
          {isAdminOrDispatcher && (
            <NavLink to="/reports" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <BarChart3 size={18} />
              <span>Reports & Analytics</span>
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/audit-logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={18} />
              <span>Audit Logs</span>
            </NavLink>
          )}
        </nav>

        <div style={{
          padding: '0.85rem', background: 'rgba(255, 255, 255, 0.04)',
          borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.06)',
          marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.65rem',
        }}>
          <div style={{
            width: '34px', height: '34px', borderRadius: '50%', background: '#2563eb', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem',
          }}>
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ color: '#f8fafc', fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.fullName}
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.72rem' }}>{primaryRole}</div>
          </div>
        </div>

        <Button
          variant="secondary"
          fullWidth
          leftIcon={<LogOut size={15} />}
          onPress={() => setConfirmLogout(true)}
          style={{ background: '#1e293b', color: '#cbd5e1', borderColor: '#334155' }}
        >
          Sign Out
        </Button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.9rem' }}>
            <Button
              variant="ghost"
              size="sm"
              className="dp-mobile-menu-btn"
              onPress={() => setMobileOpen((o) => !o)}
              accessibilityLabel="Toggle navigation menu"
              leftIcon={<Menu size={18} />}
            />
            <span style={{ color: 'var(--text-muted)' }}>Console</span>
            <ChevronRight size={14} color="#94a3b8" />
            <span style={{ fontWeight: 700, color: 'var(--text)' }}>
              {isAdminOrDispatcher ? 'Logistics Operations' : isDriver ? 'Driver Workstation' : 'Customer Portal'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Button
              variant="secondary"
              size="sm"
              onPress={() => setIsDarkMode((prev) => !prev)}
              leftIcon={isDarkMode ? <Sun size={14} color="#f59e0b" /> : <Moon size={14} />}
            >
              {isDarkMode ? 'Light' : 'Dark'}
            </Button>

            <Badge label="API Connected" variant="success" dot />

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Toggle notifications"
                aria-expanded={showNotifications}
                onClick={() => {
                  const next = !showNotifications;
                  setShowNotifications(next);
                  if (next) loadNotifications();
                }}
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  position: 'relative', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: '0.25rem',
                }}
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: '-2px', right: '-4px', minWidth: '16px', height: '16px',
                    borderRadius: '999px', background: 'var(--danger)', color: '#fff', fontSize: '0.65rem',
                    fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px',
                  }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  role="region"
                  aria-label="Notifications"
                  style={{
                    position: 'absolute', right: 0, top: 'calc(100% + 0.5rem)', width: '320px', maxHeight: '380px',
                    overflowY: 'auto', background: 'var(--surface)', border: '1px solid var(--border)',
                    borderRadius: '12px', boxShadow: 'var(--shadow-lg)', zIndex: 40, padding: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <Button size="sm" variant="ghost" leftIcon={<CheckCheck size={14} />} onPress={markAllRead}>
                        Mark all
                      </Button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '0.75rem 0', textAlign: 'center' }}>
                      You are all caught up.
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.45rem' }}>
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => { if (!n.isRead) void markRead(n.id); }}
                          style={{
                            textAlign: 'left', padding: '0.6rem', borderRadius: '8px',
                            border: '1px solid var(--border)',
                            background: n.isRead ? 'transparent' : 'rgba(37, 99, 235, 0.06)',
                            cursor: 'pointer', color: 'var(--text)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>{n.title}</span>
                            {!n.isRead && <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: '4px' }} />}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{n.message}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                            {new Date(n.createdAtUtc).toLocaleString()}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        visible={confirmLogout}
        title="Sign Out"
        message="Are you sure you want to end your current session and sign out of DeliveryPro?"
        confirmLabel="Sign Out"
        destructive
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}
