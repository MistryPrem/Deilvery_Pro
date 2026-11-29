import { type FormEvent, useEffect, useState } from 'react';
import {
  MapPin, Navigation, Truck, User, X, Plus,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { createTrackingConnection } from '../services/signalrService';
import type { DeliveryDto, DriverDto, DriverLocationDto, OrderDto, PagedResult, VehicleDto } from '../types';

export function DeliveriesAndTrackingPage() {
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [locations, setLocations] = useState<Record<string, DriverLocationDto>>({});
  const [signalrStatus, setSignalrStatus] = useState('Connecting...');
  const [statusFilter, setStatusFilter] = useState<number | null>(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryDto | null>(null);

  // Assignment form states
  const [orderId, setOrderId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadData = () => {
    const params: Record<string, string | number> = { page: 1, pageSize: 50 };
    if (statusFilter !== null) params.status = statusFilter;

    apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => {});

    apiClient.get<PagedResult<OrderDto>>('/orders', { params: { page: 1, pageSize: 50 } })
      .then((res) => {
        setOrders(res.data.items);
        if (res.data.items.length > 0 && !orderId) setOrderId(res.data.items[0].id);
      })
      .catch(() => {});

    apiClient.get<DriverDto[]>('/drivers')
      .then((res) => {
        setDrivers(res.data);
        if (res.data.length > 0 && !driverId) setDriverId(res.data[0].id);
      })
      .catch(() => {});

    apiClient.get<VehicleDto[]>('/vehicles')
      .then((res) => {
        const avail = res.data.filter((v) => v.status === 1);
        setVehicles(avail);
        if (avail.length > 0 && !vehicleId) setVehicleId(avail[0].id);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();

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
  }, [statusFilter]);

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    setAssignError('');
    setAssigning(true);
    try {
      await apiClient.post('/deliveries/assign', { orderId, driverId, vehicleId, instructions });
      setShowAssignModal(false);
      setInstructions('');
      loadData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to assign delivery.';
      setAssignError(msg);
    } finally {
      setAssigning(false);
    }
  };

  const getStatusBadge = (st: number) => {
    switch (st) {
      case 1: return <span className="badge badge-info">Assigned</span>;
      case 2: return <span className="badge badge-info">Accepted</span>;
      case 3: return <span className="badge badge-warning">Reached Pickup</span>;
      case 4: return <span className="badge badge-warning">Picked Up</span>;
      case 5: return <span className="badge badge-warning">In Transit</span>;
      case 6: return <span className="badge badge-warning">Reached Destination</span>;
      case 7: return <span className="badge badge-success">Delivered</span>;
      default: return <span className="badge badge-danger">Failed / Return</span>;
    }
  };

  const mapKey = import.meta.env.VITE_MAPTILER_API_KEY;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Dispatch & Live GPS Telemetry
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Real-time driver location updates, active assignments, and delivery execution
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.75rem',
            borderRadius: '999px', background: signalrStatus.includes('Live') ? '#dcfce7' : '#f1f5f9',
            fontSize: '0.8rem', fontWeight: 700, color: signalrStatus.includes('Live') ? '#166534' : '#475569',
          }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: signalrStatus.includes('Live') ? '#16a34a' : '#94a3b8',
              boxShadow: signalrStatus.includes('Live') ? '0 0 0 3px rgba(22, 163, 74, 0.25)' : 'none',
            }} />
            SignalR: {signalrStatus}
          </div>
          <button className="btn btn-primary" onClick={() => setShowAssignModal(true)}>
            <Plus size={16} /> Assign Delivery
          </button>
        </div>
      </div>

      {/* Live Map / Telemetry Hub Card */}
      <div className="card" style={{ padding: '1.5rem', background: '#0f172a', color: '#ffffff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Navigation size={20} color="#60a5fa" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
              Live Driver Coordinates Stream
            </h2>
          </div>
          <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.1)', color: '#cbd5e1' }}>
            {Object.keys(locations).length} Active GPS Transmitters
          </span>
        </div>

        {!mapKey && (
          <div style={{ padding: '0.75rem 1rem', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '1rem' }}>
            MapTiler API key not configured in environment — streaming live coordinate radar feed with real-time timestamps.
          </div>
        )}

        {Object.values(locations).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#94a3b8' }}>
            <MapPin size={32} color="#475569" style={{ margin: '0 auto 0.5rem' }} />
            <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Awaiting driver GPS transmission events...</p>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
              When a driver starts navigation in the DeliveryPro Mobile app, live coordinates broadcast here via SignalR.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
            {Object.values(locations).map((l) => (
              <div key={l.driverId} style={{
                background: 'rgba(255, 255, 255, 0.05)', borderRadius: '10px', padding: '0.85rem 1rem',
                border: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', gap: '0.75rem',
              }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Truck size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f8fafc' }}>{l.driverName}</div>
                  <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#60a5fa' }}>
                    {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                    Updated: {new Date(l.recordedAtUtc).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="card" style={{ padding: '0.85rem 1rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        {[
          { label: 'All Deliveries', val: null },
          { label: 'Assigned', val: 1 },
          { label: 'In Transit', val: 5 },
          { label: 'Delivered', val: 7 },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setStatusFilter(tab.val)}
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              border: '1px solid',
              borderColor: statusFilter === tab.val ? '#2563eb' : '#e2e8f0',
              background: statusFilter === tab.val ? '#eff6ff' : '#ffffff',
              color: statusFilter === tab.val ? '#1d4ed8' : '#475569',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Deliveries Table */}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order Number</th>
              <th>Customer</th>
              <th>Assigned Driver</th>
              <th>Vehicle</th>
              <th>Destination Address</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Inspection</th>
            </tr>
          </thead>
          <tbody>
            {deliveries.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No deliveries found matching current filter.
                </td>
              </tr>
            ) : deliveries.map((d) => (
              <tr key={d.id}>
                <td style={{ fontWeight: 700 }}>{d.orderNumber}</td>
                <td>{d.customerName}</td>
                <td>
                  {d.driverName ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <User size={14} color="#2563eb" />
                      <span>{d.driverName}</span>
                    </div>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>Unassigned</span>
                  )}
                </td>
                <td>
                  {d.vehicleRegistration ? (
                    <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, padding: '0.2rem 0.4rem', background: '#f1f5f9', borderRadius: '4px' }}>
                      {d.vehicleRegistration}
                    </span>
                  ) : '-'}
                </td>
                <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {d.deliveryAddress}
                </td>
                <td>{getStatusBadge(d.status)}</td>
                <td style={{ textAlign: 'right' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                    onClick={() => setSelectedDelivery(d)}
                  >
                    View Timeline
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delivery Inspection Timeline Modal */}
      {selectedDelivery && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem',
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', padding: '1.75rem', position: 'relative' }}>
            <button
              onClick={() => setSelectedDelivery(null)}
              style={{ position: 'absolute', right: '1.25rem', top: '1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              Delivery Timeline & Status
            </h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              {selectedDelivery.orderNumber} • Tracking: {selectedDelivery.trackingNumber}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', padding: '1rem', background: '#f8fafc', borderRadius: '10px', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Driver</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>{selectedDelivery.driverName || 'Unassigned'}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Vehicle</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>{selectedDelivery.vehicleRegistration || 'None'}</div>
              </div>
            </div>

            {/* Stepper */}
            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569', fontWeight: 700, display: 'block', marginBottom: '0.75rem' }}>
                Delivery Workflow Milestones:
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {[
                  { step: 1, label: 'Assigned' },
                  { step: 2, label: 'Accepted by Driver' },
                  { step: 3, label: 'Reached Pickup Location' },
                  { step: 4, label: 'Packages Picked Up' },
                  { step: 5, label: 'In Transit' },
                  { step: 6, label: 'Reached Destination' },
                  { step: 7, label: 'Delivered (Proof Captured)' },
                ].map((item) => {
                  const isDone = selectedDelivery.status >= item.step;
                  const isCurrent = selectedDelivery.status === item.step;
                  return (
                    <div key={item.step} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '50%',
                        background: isDone ? '#16a34a' : '#e2e8f0', color: isDone ? '#fff' : '#64748b',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700,
                      }}>
                        {isDone ? '✓' : item.step}
                      </div>
                      <span style={{
                        fontSize: '0.85rem',
                        fontWeight: isCurrent ? 700 : 500,
                        color: isCurrent ? '#1d4ed8' : isDone ? '#0f172a' : '#94a3b8',
                      }}>
                        {item.label} {isCurrent && '(Current Phase)'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setSelectedDelivery(null)}>
              Close Timeline
            </button>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showAssignModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem',
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '600px', padding: '1.75rem', position: 'relative' }}>
            <button
              onClick={() => setShowAssignModal(false)}
              style={{ position: 'absolute', right: '1.25rem', top: '1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.25rem' }}>Assign Delivery Route</h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Pair an active order with an available delivery driver and suitable fleet vehicle.
            </p>

            <form onSubmit={handleAssign}>
              <div className="form-group">
                <label className="form-label">Order to Dispatch</label>
                <select className="input" value={orderId} onChange={(e) => setOrderId(e.target.value)} required>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>{o.orderNumber} — {o.customerName} ({o.deliveryAddress})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Assign Driver</label>
                  <select className="input" value={driverId} onChange={(e) => setDriverId(e.target.value)} required>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} {d.isAvailable ? '(Available)' : '(On Route)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Assign Vehicle</label>
                  <select className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} required>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.registrationNumber} ({v.vehicleType} — {v.capacityKg}kg)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Driver Instructions & Dispatch Notes</label>
                <input
                  className="input"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Call recipient upon arrival at loading dock"
                />
              </div>

              {assignError && (
                <div style={{ padding: '0.75rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '0.825rem', marginBottom: '1rem' }}>
                  {assignError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={assigning}>
                  {assigning ? 'Dispatching...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
