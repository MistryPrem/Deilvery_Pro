import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LayoutDashboard, Package, Truck, MapPin, LogOut, Users } from 'lucide-react';
import type { RootState } from '../store';
import { logout } from '../store/authSlice';

export function DashboardLayout() {
  const { user } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Truck size={22} />
          <span>DeliveryPro</span>
        </div>
        <nav style={{ flex: 1 }}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Package size={18} /> Orders
          </NavLink>
          <NavLink to="/deliveries" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <MapPin size={18} /> Deliveries & Tracking
          </NavLink>
          <NavLink to="/fleet" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Users size={18} /> Drivers & Vehicles
          </NavLink>
        </nav>
        <button className="btn btn-secondary" onClick={handleLogout} style={{ width: '100%', justifyContent: 'center' }}>
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <div className="main">
        <header className="topbar">
          <div style={{ fontWeight: 600 }}>Logistics & Dispatch Console</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {user?.fullName} ({user?.roles.join(', ')})
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
