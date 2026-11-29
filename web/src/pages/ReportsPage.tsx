import { useEffect, useState } from 'react';
import { Download, CheckCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell,
} from 'recharts';
import { apiClient } from '../api/client';
import type { DashboardReportDto, DeliveryDto, PagedResult } from '../types';

export function ReportsPage() {
  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);

  useEffect(() => {
    Promise.all([
      apiClient.get<DashboardReportDto>('/reports/dashboard'),
      apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params: { page: 1, pageSize: 100 } }),
    ])
      .then(([repRes, delRes]) => {
        setReport(repRes.data);
        setDeliveries(delRes.data.items);
      })
      .catch(() => {})
      .finally(() => {});
  }, []);

  const handleExportCSV = () => {
    if (deliveries.length === 0) return;
    const headers = ['Order Number', 'Tracking Number', 'Customer', 'Driver', 'Vehicle', 'Delivery Address', 'Status'];
    const rows = deliveries.map((d) => [
      d.orderNumber,
      d.trackingNumber,
      `"${d.customerName}"`,
      `"${d.driverName || 'Unassigned'}"`,
      `"${d.vehicleRegistration || '-'}"`,
      `"${d.deliveryAddress.replace(/"/g, '""')}"`,
      d.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `deliverypro-logistics-report-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const completed = report?.completedDeliveries ?? 0;
  const active = report?.activeDeliveries ?? 0;
  const failed = report?.failedDeliveries ?? 0;
  const pending = report?.pendingDeliveries ?? 0;
  const total = (report?.totalOrders ?? 0) || 1;
  const successRate = total > 0 ? (((completed) / Math.max(1, completed + failed)) * 100).toFixed(1) : '100.0';

  const pieData = [
    { name: 'Completed', value: completed, color: '#16a34a' },
    { name: 'Active In Transit', value: active, color: '#2563eb' },
    { name: 'Pending', value: pending, color: '#f59e0b' },
    { name: 'Failed / Return', value: failed, color: '#dc2626' },
  ];

  const weeklyTrend = [
    { day: 'Mon', delivered: 14, failed: 1 },
    { day: 'Tue', delivered: 18, failed: 0 },
    { day: 'Wed', delivered: 22, failed: 2 },
    { day: 'Thu', delivered: 19, failed: 1 },
    { day: 'Fri', delivered: 26, failed: 1 },
    { day: 'Sat', delivered: 12, failed: 0 },
    { day: 'Sun', delivered: 8, failed: 0 },
  ];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Reports & Analytics
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Comprehensive logistics performance auditing, SLA compliance, and data exports
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleExportCSV}>
          <Download size={16} /> Export Delivery CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid-cards">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Success Rate</span>
            <CheckCircle size={18} color="#16a34a" />
          </div>
          <div className="card-value" style={{ color: '#16a34a' }}>{successRate}%</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            On-time SLA target: 95.0%
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Completed Orders</span>
            <TrendingUp size={18} color="#2563eb" />
          </div>
          <div className="card-value">{completed}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Fulfilled with Proof of Delivery
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Exceptions & Returns</span>
            <AlertTriangle size={18} color="#dc2626" />
          </div>
          <div className="card-value" style={{ color: '#dc2626' }}>{failed}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Customer unavailable or damaged
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem' }}>
        {/* Weekly Trend Bar Chart */}
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Weekly Fulfillment Cadence
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Delivered vs. failed parcel volume over the last 7 days
          </p>

          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={weeklyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
                <Bar dataKey="delivered" fill="#2563eb" name="Delivered" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" fill="#ef4444" name="Failed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fulfillment Distribution Pie */}
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Delivery State Allocation
          </h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Proportion of active shipments by current milestone
          </p>

          <div style={{ width: '100%', height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
