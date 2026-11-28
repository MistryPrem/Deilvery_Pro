import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { apiClient } from '../api/client';
import type { DashboardReportDto } from '../types';

export function DashboardPage() {
  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get<DashboardReportDto>('/reports/dashboard')
      .then((res) => setReport(res.data))
      .catch(() => setError('Failed to load dashboard statistics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card">Loading dashboard metrics...</div>;
  if (error) return <div className="card error-text">{error}</div>;
  if (!report) return null;

  const chartData = [
    { name: 'Pending', count: report.pendingDeliveries },
    { name: 'Active', count: report.activeDeliveries },
    { name: 'Completed', count: report.completedDeliveries },
    { name: 'Failed', count: report.failedDeliveries },
  ];

  return (
    <div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Operations Overview</h2>
      <div className="grid-cards">
        <div className="card"><div className="card-title">Total Orders</div><div className="card-value">{report.totalOrders}</div></div>
        <div className="card"><div className="card-title">Active Deliveries</div><div className="card-value" style={{ color: 'var(--primary)' }}>{report.activeDeliveries}</div></div>
        <div className="card"><div className="card-title">Completed</div><div className="card-value" style={{ color: 'var(--success)' }}>{report.completedDeliveries}</div></div>
        <div className="card"><div className="card-title">Failed</div><div className="card-value" style={{ color: 'var(--danger)' }}>{report.failedDeliveries}</div></div>
        <div className="card"><div className="card-title">Available Drivers</div><div className="card-value">{report.availableDrivers}</div></div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Delivery Status Breakdown</h3>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
