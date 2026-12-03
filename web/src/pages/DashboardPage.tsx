import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Package, Truck, CheckCircle2, AlertOctagon, Users, ArrowUpRight, Plus, MapPin, ShieldAlert } from 'lucide-react';
import { getDeliveryStatusMeta } from '@shared/constants/enums';
import { apiClient } from '../api/client';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/customs';
import type { RootState } from '../store';
import type { DashboardReportDto, DeliveryDto, FleetComplianceAlertDto, PagedResult } from '../types';

export function DashboardPage() {
  const user = useSelector((s: RootState) => s.auth.user);
  const roles = user?.roles ?? [];
  const isAdminOrDispatcher = roles.some((r) => ['SuperAdmin', 'Admin', 'Dispatcher'].includes(r));
  const isDriver = roles.includes('DeliveryDriver');

  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [recentDeliveries, setRecentDeliveries] = useState<DeliveryDto[]>([]);
  const [complianceAlerts, setComplianceAlerts] = useState<FleetComplianceAlertDto[]>([]);
  const [loading, setLoading] = useState(isAdminOrDispatcher);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdminOrDispatcher) return;
    setLoading(true);
    Promise.all([
      apiClient.get<DashboardReportDto>('/reports/dashboard'),
      apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params: { page: 1, pageSize: 5 } }),
      apiClient.get<FleetComplianceAlertDto[]>('/reports/compliance-alerts').catch(() => ({ data: [] as FleetComplianceAlertDto[] })),
    ])
      .then(([repRes, delRes, alertRes]) => {
        setReport(repRes.data);
        setRecentDeliveries(delRes.data.items);
        setComplianceAlerts(alertRes.data);
      })
      .catch(() => setError('Failed to load dashboard metrics from backend API.'))
      .finally(() => setLoading(false));
  }, [isAdminOrDispatcher]);

  if (!isAdminOrDispatcher) {
    return (
      <div style={{ display: 'grid', gap: '1.5rem', maxWidth: '1000px' }}>
        <Card style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', borderRadius: '1.25rem', padding: '2rem' }}>
          <Badge label={isDriver ? 'DELIVERY DRIVER WORKSTATION' : 'CUSTOMER TRACKING PORTAL'} variant="info" />
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.75rem 0 0.5rem', color: '#fff' }}>
            Welcome back, {user?.fullName}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.95rem', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            {isDriver
              ? 'Access your active delivery assignments, update route milestones, and record Proof of Delivery.'
              : 'Monitor the live status of your shipments, inspect package delivery progress, and view historical deliveries.'}
          </p>
          <Link to={isDriver ? '/deliveries' : '/orders'} style={{ textDecoration: 'none' }}>
            <Button size="lg" rightIcon={<ArrowUpRight size={16} />}>
              {isDriver ? 'View Assigned Deliveries' : 'View My Orders'}
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (loading) {
    return <Card><Skeleton rows={6} /></Card>;
  }

  if (error) {
    return (
      <Card style={{ borderLeft: '4px solid var(--danger)' }}>
        <h3 style={{ color: 'var(--danger)', fontSize: '1rem', fontWeight: 700 }}>Connection Notice</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>{error}</p>
      </Card>
    );
  }

  const kpis = [
    { title: 'Total Orders', value: report?.totalOrders ?? 0, icon: Package, color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)', change: 'Registered' },
    { title: 'Active Deliveries', value: report?.activeDeliveries ?? 0, icon: Truck, color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)', change: 'In transit' },
    { title: 'Completed', value: report?.completedDeliveries ?? 0, icon: CheckCircle2, color: '#16a34a', bg: 'rgba(22, 163, 74, 0.12)', change: 'Fulfilled' },
    { title: 'Failed / Return', value: report?.failedDeliveries ?? 0, icon: AlertOctagon, color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)', change: 'Attention' },
    { title: 'Available Fleet', value: report?.availableDrivers ?? 0, icon: Users, color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.12)', change: 'Ready for dispatch' },
  ];

  const chartData = [
    { name: 'Pending', count: report?.pendingDeliveries ?? 0 },
    { name: 'Active', count: report?.activeDeliveries ?? 0 },
    { name: 'Delivered', count: report?.completedDeliveries ?? 0 },
    { name: 'Failed', count: report?.failedDeliveries ?? 0 },
  ];

  const statusBadge = (st: number) => {
    const meta = getDeliveryStatusMeta(st);
    return <Badge label={meta.label} variant={meta.variant} dot />;
  };

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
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
          <Link to="/orders" style={{ textDecoration: 'none' }}>
            <Button variant="secondary">View All Orders</Button>
          </Link>
          <Link to="/deliveries" style={{ textDecoration: 'none' }}>
            <Button leftIcon={<Plus size={16} />}>New Assignment</Button>
          </Link>
        </div>
      </div>

      <div className="grid-cards">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.title}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="card-title">{kpi.title}</span>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: kpi.bg, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={18} />
                </div>
              </div>
              <div style={{ marginTop: '0.75rem' }}>
                <div className="card-value">{kpi.value}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{kpi.change}</div>
              </div>
            </Card>
          );
        })}
      </div>

      {complianceAlerts.length > 0 && (
        <Card
          title="Fleet Compliance & Maintenance Alerts"
          subtitle="Expiring driver licenses and vehicles needing attention"
          headerAction={<Link to="/fleet" style={{ textDecoration: 'none' }}><Button size="sm" variant="secondary">Manage Fleet</Button></Link>}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
            {complianceAlerts.slice(0, 6).map((alert) => (
              <div
                key={`${alert.type}-${alert.entityId}`}
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  borderLeft: `3px solid ${alert.severity === 'danger' ? 'var(--danger)' : 'var(--warning)'}`,
                  background: 'var(--surface-subtle)',
                  display: 'flex',
                  gap: '0.6rem',
                  alignItems: 'flex-start',
                }}
              >
                <ShieldAlert size={16} color={alert.severity === 'danger' ? 'var(--danger)' : 'var(--warning)'} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{alert.title}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{alert.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        <Card title="Fulfillment Funnel" subtitle="Breakdown by operational delivery state" headerAction={<Badge label="Live Data" variant="info" />}>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Fleet Availability Telemetry" subtitle="Driver deployment and vehicle utilization">
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Available Drivers</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--success)' }}>{report?.availableDrivers ?? 0} ready</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, ((report?.availableDrivers ?? 1) / Math.max(1, (report?.availableDrivers ?? 1) + (report?.driversOnDelivery ?? 0))) * 100)}%`, height: '100%', background: 'var(--success)' }} />
              </div>
            </div>

            <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Drivers on Route</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>{report?.driversOnDelivery ?? 0} dispatched</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, ((report?.driversOnDelivery ?? 0) / Math.max(1, (report?.availableDrivers ?? 1) + (report?.driversOnDelivery ?? 0))) * 100)}%`, height: '100%', background: 'var(--primary)' }} />
              </div>
            </div>

            <Link to="/deliveries" style={{ textDecoration: 'none' }}>
              <Button variant="outline" fullWidth rightIcon={<MapPin size={16} />}>
                Open Live Driver GPS Tracking
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      <Card
        title="Recent Delivery Assignments"
        subtitle="Latest active and completed orders"
        headerAction={<Link to="/deliveries" style={{ textDecoration: 'none' }}><Button size="sm" variant="secondary">View All</Button></Link>}
        className="table-wrap"
      >
        {recentDeliveries.length === 0 ? (
          <EmptyState title="No Deliveries Recorded" description="Assigned deliveries will appear here." />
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
              {recentDeliveries.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 700 }}>{d.orderNumber}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{d.trackingNumber}</td>
                  <td>{d.customerName}</td>
                  <td>{d.driverName || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                  <td style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.deliveryAddress}
                  </td>
                  <td>{statusBadge(d.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
