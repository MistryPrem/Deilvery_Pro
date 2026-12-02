import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, Package, Truck, MapPin, LogOut, Users, Bell, ChevronRight, BarChart3, Moon, Sun, Menu,
} from 'lucide-react';
import type { RootState } from '../store';
import { logout } from '../store/authSlice';
import { apiClient } from '../api/client';
import { Badge, Button, ConfirmDialog } from '../components/customs';

export function DashboardLayout() {
  const { user } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('dp_theme') === 'dark');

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
  const isDriver = roles.includes('DeliveryDriver');
  const isCustomer = roles.includes('Customer');
  const primaryRole = roles[0] || 'User';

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

            <button
              type="button"
              style={{
                background: 'transparent', border: 'none', cursor: 'pointer',
                position: 'relative', color: 'var(--text-muted)', display: 'flex', alignItems: 'center',
              }}
              title="Notifications"
            >
              <Bell size={18} />
            </button>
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
