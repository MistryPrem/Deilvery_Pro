import { useEffect, useState } from 'react';
import { Download, CheckCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell,
} from 'recharts';
import { apiClient } from '../api/client';
import { Button, Card, Skeleton, useToast } from '../components/customs';
import type { DashboardReportDto, DeliveryAnalyticsDto, DeliveryDto, PagedResult } from '../types';

function escapeCsvCell(raw: string | number | undefined): string {
  const str = String(raw ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function ReportsPage() {
  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [analytics, setAnalytics] = useState<DeliveryAnalyticsDto | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    Promise.all([
      apiClient.get<DashboardReportDto>('/reports/dashboard'),
      apiClient.get<DeliveryAnalyticsDto>('/reports/deliveries', { params: { days: 7 } }),
      apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params: { page: 1, pageSize: 100 } }),
    ])
      .then(([repRes, analyticsRes, delRes]) => {
        setReport(repRes.data);
        setAnalytics(analyticsRes.data);
        setDeliveries(delRes.data.items);
      })
      .catch(() => showToast('Failed to load analytics data.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleExportCSV = () => {
    if (deliveries.length === 0) {
      showToast('No delivery records available to export.', 'warning');
      return;
    }
    const headers = ['Order Number', 'Tracking Number', 'Customer', 'Driver', 'Vehicle', 'Delivery Address', 'Status'];
    const rows = deliveries.map((d) => [
      escapeCsvCell(d.orderNumber),
      escapeCsvCell(d.trackingNumber),
      escapeCsvCell(d.customerName),
      escapeCsvCell(d.driverName || 'Unassigned'),
      escapeCsvCell(d.vehicleRegistration || '-'),
      escapeCsvCell(d.deliveryAddress),
      escapeCsvCell(d.status),
    ]);

    const csvText = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deliverypro-logistics-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('CSV report downloaded.', 'success');
  };

  if (loading) {
    return <Card><Skeleton rows={6} /></Card>;
  }

  const completed = report?.completedDeliveries ?? 0;
  const active = report?.activeDeliveries ?? 0;
  const failed = report?.failedDeliveries ?? 0;
  const pending = report?.pendingDeliveries ?? 0;
  const successRate = analytics ? analytics.successRatePercent.toFixed(1) : '0.0';

  const pieData = [
    { name: 'Completed', value: completed, color: '#16a34a' },
    { name: 'Active In Transit', value: active, color: '#2563eb' },
    { name: 'Pending', value: pending, color: '#f59e0b' },
    { name: 'Failed / Return', value: failed, color: '#dc2626' },
  ];

  const dailySeries = analytics?.dailySeries ?? [];

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Reports & Analytics
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Live logistics metrics from the last 7 days and CSV data export
          </p>
        </div>
        <Button leftIcon={<Download size={16} />} onPress={handleExportCSV}>
          Export Delivery CSV
        </Button>
      </div>

      <div className="grid-cards">
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">7-Day Success Rate</span>
            <CheckCircle size={18} color="var(--success)" />
          </div>
          <div className="card-value" style={{ color: 'var(--success)' }}>{successRate}%</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Based on {analytics?.totalDeliveries ?? 0} deliveries in last 7 days
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Completed Orders</span>
            <TrendingUp size={18} color="var(--primary)" />
          </div>
          <div className="card-value">{completed}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Total delivered across all time
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="card-title">Exceptions & Returns</span>
            <AlertTriangle size={18} color="var(--danger)" />
          </div>
          <div className="card-value" style={{ color: 'var(--danger)' }}>{failed}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Failed, unavailable, address issue, or returned
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        <Card title="7-Day Delivery Trend" subtitle="Actual daily delivered vs. exception volume">
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={dailySeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }} />
                <Bar dataKey="delivered" fill="#2563eb" name="Delivered" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" fill="#ef4444" name="Failed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Delivery State Allocation" subtitle="Proportion of shipments by current status">
          <div style={{ width: '100%', height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0f172a', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
