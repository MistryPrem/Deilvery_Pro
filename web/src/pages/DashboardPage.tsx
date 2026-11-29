import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import {
  Package, Truck, CheckCircle2, AlertOctagon, Users, Clock, ArrowUpRight, Plus, MapPin,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type { RootState } from '../store';
import type { DashboardReportDto, DeliveryDto, PagedResult } from '../types';

export function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const roles = user?.roles ?? [];
  const isAdminOrDispatcher = roles.some((r) => ['SuperAdmin', 'Admin', 'Dispatcher'].includes(r));
  const isDriver = roles.includes('DeliveryDriver');

  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [recentDeliveries, setRecentDeliveries] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(isAdminOrDispatcher);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdminOrDispatcher) return;
    setLoading(true);

    Promise.all([
      apiClient.get<DashboardReportDto>('/reports/dashboard'),
      apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params: { page: 1, pageSize: 5 } }),
    ])
      .then(([repRes, delRes]) => {
        setReport(repRes.data);
        setRecentDeliveries(delRes.data.items);
      })
      .catch(() => setError('Failed to load dashboard metrics from backend API.'))
      .finally(() => setLoading(false));
  }, [isAdminOrDispatcher]);

  // Non-Admin/Dispatcher View (Driver / Customer)
  if (!isAdminOrDispatcher) {
    return (
      <div style={{ display: 'grid', gap: '1.5rem', maxWidth: '1000px' }}>
        <div className="card" style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: '#ffffff',
          borderRadius: '1.25rem',
          padding: '2rem',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.2)',
        }}>
          <div style={{ display: 'inline-block', padding: '0.3rem 0.8rem', borderRadius: '999px', background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.75rem' }}>
            {isDriver ? 'DELIVERY DRIVER WORKSTATION' : 'CUSTOMER TRACKING PORTAL'}
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', letterSpacing: '-0.02em' }}>
            Welcome back, {user?.fullName}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            {isDriver
              ? 'Access your active delivery assignments, update route milestones, and record Proof of Delivery photos and customer signatures.'
              : 'Monitor the live status of your shipments, inspect package delivery progress, and view historical deliveries.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link className="btn btn-primary" to={isDriver ? '/deliveries' : '/orders'} style={{ padding: '0.7rem 1.4rem', fontSize: '0.95rem' }}>
              {isDriver ? 'View Assigned Deliveries' : 'View My Orders'}
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.5rem' }}>Quick Actions</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Choose an option to manage your logistics activities.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <Link to={isDriver ? '/deliveries' : '/orders'} style={{
              display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '10px',
              border: '1px solid var(--border)', textDecoration: 'none', color: 'var(--text)', background: '#f8fafc',
            }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#dbeafe', color: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Package size={20} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{isDriver ? 'Active Shipments' : 'Track Orders'}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Real-time updates</div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <Clock size={32} style={{ animation: 'spin 1.5s linear infinite', margin: '0 auto 0.75rem' }} />
        <p style={{ fontWeight: 600 }}>Loading logistics metrics from database...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card" style={{ borderLeft: '4px solid #ef4444', background: '#fef2f2' }}>
        <h3 style={{ color: '#991b1b', fontSize: '1rem', fontWeight: 700 }}>Connection Notice</h3>
        <p style={{ color: '#b91c1c', fontSize: '0.875rem', marginTop: '0.25rem' }}>{error}</p>
      </div>
    );
  }

  const kpis = [
    { title: 'Total Orders', value: report?.totalOrders ?? 0, icon: Package, color: '#2563eb', bg: '#eff6ff', change: 'Registered' },
    { title: 'Active Deliveries', value: report?.activeDeliveries ?? 0, icon: Truck, color: '#0284c7', bg: '#f0f9ff', change: 'In transit' },
    { title: 'Completed', value: report?.completedDeliveries ?? 0, icon: CheckCircle2, color: '#16a34a', bg: '#f0fdf4', change: 'Fulfilled' },
    { title: 'Failed / Return', value: report?.failedDeliveries ?? 0, icon: AlertOctagon, color: '#dc2626', bg: '#fef2f2', change: 'Attention' },
    { title: 'Available Fleet', value: report?.availableDrivers ?? 0, icon: Users, color: '#7c3aed', bg: '#f5f3ff', change: 'Ready for dispatch' },
  ];

  const chartData = [
    { name: 'Pending', count: report?.pendingDeliveries ?? 0 },
    { name: 'Active', count: report?.activeDeliveries ?? 0 },
    { name: 'Delivered', count: report?.completedDeliveries ?? 0 },
    { name: 'Failed', count: report?.failedDeliveries ?? 0 },
  ];

  const statusLabel = (st: number) => {
    switch (st) {
      case 1: return { text: 'Assigned', badge: 'badge-info' };
      case 2: return { text: 'Accepted', badge: 'badge-info' };
      case 3: return { text: 'Reached Pickup', badge: 'badge-warning' };
      case 4: return { text: 'Picked Up', badge: 'badge-warning' };
      case 5: return { text: 'In Transit', badge: 'badge-warning' };
      case 6: return { text: 'Arrived Dest.', badge: 'badge-warning' };
      case 7: return { text: 'Delivered', badge: 'badge-success' };
      default: return { text: 'Failed/Return', badge: 'badge-danger' };
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Dispatch & Logistics Overview
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.15rem' }}>
            Real-time telemetry and fulfillment metrics across your fleet
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to="/orders" className="btn btn-secondary">
            View All Orders
          </Link>
          <Link to="/deliveries" className="btn btn-primary">
            <Plus size={16} /> New Assignment
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-cards">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.title} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="card-title">{kpi.title}</span>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: kpi.bg, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} />
                </div>
              </div>
              <div style={{ marginTop: '0.75rem' }}>
                <div className="card-value">{kpi.value}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem', fontWeight: 500 }}>
                  {kpi.change}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Chart & Dispatch Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Fulfillment Funnel</h2>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>Breakdown by operational delivery state</p>
            </div>
            <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '6px', background: '#f1f5f9', color: '#475569', fontWeight: 600 }}>
              Live Data
            </span>
          </div>

          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }}
                  contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Dispatch Info */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Fleet Availability Telemetry
          </h2>
          <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Driver deployment and vehicle utilization
          </p>

          <div style={{ display: 'grid', gap: '1rem', flex: 1 }}>
            <div style={{ padding: '1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Available Drivers</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#16a34a' }}>{report?.availableDrivers ?? 0} ready</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, ((report?.availableDrivers ?? 1) / Math.max(1, (report?.availableDrivers ?? 1) + (report?.driversOnDelivery ?? 0))) * 100)}%`, height: '100%', background: '#16a34a' }} />
              </div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Drivers on Route</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#2563eb' }}>{report?.driversOnDelivery ?? 0} dispatched</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, ((report?.driversOnDelivery ?? 0) / Math.max(1, (report?.availableDrivers ?? 1) + (report?.driversOnDelivery ?? 0))) * 100)}%`, height: '100%', background: '#2563eb' }} />
              </div>
            </div>

            <Link to="/deliveries" style={{
              marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '0.85rem 1rem', background: '#eff6ff', borderRadius: '10px', textDecoration: 'none', color: '#1d4ed8', fontWeight: 600, fontSize: '0.85rem',
            }}>
              <span>Open Live Driver GPS Tracking Map</span>
              <MapPin size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Deliveries Table */}
      <div className="card table-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Recent Delivery Assignments</h2>
            <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>Latest active and completed orders</p>
          </div>
          <Link to="/deliveries" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
            View All
          </Link>
        </div>

        {recentDeliveries.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '1rem 0' }}>No deliveries recorded yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Tracking #</th>
                <th>Customer</th>
                <th>Assigned Driver</th>
                <th>Destination</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentDeliveries.map((d) => {
                const badge = statusLabel(d.status);
                return (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 700 }}>{d.orderNumber}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#64748b' }}>{d.trackingNumber}</td>
                    <td>{d.customerName}</td>
                    <td>{d.driverName ? d.driverName : <span style={{ color: '#94a3b8' }}>Unassigned</span>}</td>
                    <td style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {d.deliveryAddress}
                    </td>
                    <td><span className={`badge ${badge.badge}`}>{badge.text}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
