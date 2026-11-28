import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { createTrackingConnection } from '../services/signalrService';
import type { DeliveryDto, DriverLocationDto, PagedResult } from '../types';

export function DeliveriesAndTrackingPage() {
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [locations, setLocations] = useState<Record<string, DriverLocationDto>>({});
  const [signalrStatus, setSignalrStatus] = useState('Connecting...');

  useEffect(() => {
    apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params: { page: 1, pageSize: 25 } })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => {});

    const conn = createTrackingConnection();
    conn.on('DriverLocationUpdated', (loc: DriverLocationDto) => {
      setLocations((prev) => ({ ...prev, [loc.driverId]: loc }));
    });
    conn.onreconnecting(() => setSignalrStatus('Reconnecting...'));
    conn.onreconnected(() => setSignalrStatus('Connected (Live)'));

    conn.start()
      .then(() => setSignalrStatus('Connected (Live)'))
      .catch(() => setSignalrStatus('Polling Fallback'));

    return () => { void conn.stop(); };
  }, []);

  const mapKey = import.meta.env.VITE_MAPTILER_API_KEY;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Deliveries & Live Tracking</h2>
        <span className="badge badge-info">SignalR: {signalrStatus}</span>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Live Driver Coordinates</h3>
        {!mapKey && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
            MapTiler API key not configured — displaying live coordinate fallback view.
          </p>
        )}
        {Object.values(locations).length === 0 ? (
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Waiting for active driver location updates...</p>
        ) : (
          <ul>
            {Object.values(locations).map((l) => (
              <li key={l.driverId} style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                <strong>{l.driverName}</strong>: {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)} (Updated {new Date(l.recordedAtUtc).toLocaleTimeString()})
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Driver</th>
              <th>Vehicle</th>
              <th>Destination</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.map((d) => (
              <tr key={d.id}>
                <td style={{ fontWeight: 600 }}>{d.orderNumber}</td>
                <td>{d.customerName}</td>
                <td>{d.driverName || 'Unassigned'}</td>
                <td>{d.vehicleRegistration || '-'}</td>
                <td>{d.deliveryAddress}</td>
                <td><span className="badge badge-warning">{d.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
