import { type FormEvent, useEffect, useState } from 'react';
import { MapPin, Navigation, Truck, User, Plus, Sparkles } from 'lucide-react';
import { combineDateAndTimeToIsoUtc } from '@shared/utils/dateUtils';
import { getDeliveryStatusMeta } from '@shared/constants/enums';
import { apiClient } from '../api/client';
import { createTrackingConnection } from '../services/signalrService';
import {
  Badge, Button, Card, DateTimePicker, EmptyState, LiveTrackingMap, Modal, SelectField, TextField, useToast,
} from '../components/customs';
import type {
  DeliveryDto,
  DeliveryEventDto,
  DriverDto,
  DriverLocationDto,
  OrderDto,
  PagedResult,
  ProofOfDeliveryDto,
  SuggestedAssignmentDto,
  VehicleDto,
} from '../types';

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
  const [historyEvents, setHistoryEvents] = useState<DeliveryEventDto[]>([]);
  const [deliveryPod, setDeliveryPod] = useState<ProofOfDeliveryDto | null>(null);

  const [orderId, setOrderId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [scheduledDate, setScheduledDate] = useState<Date | null>(() => new Date());
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [instructions, setInstructions] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [suggestReason, setSuggestReason] = useState('');
  const [suggesting, setSuggesting] = useState(false);

  const { showToast } = useToast();

  const handleAutoSuggest = async () => {
    if (!orderId) return;
    setSuggesting(true);
    setSuggestReason('');
    setAssignError('');
    try {
      const res = await apiClient.get<SuggestedAssignmentDto>(`/deliveries/orders/${orderId}/suggested-assignment`);
      setDriverId(res.data.driverId);
      setVehicleId(res.data.vehicleId);
      setSuggestReason(res.data.reason);
      showToast(`Matched ${res.data.driverName} + ${res.data.vehicleRegistration}`, 'success');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'No suitable match available right now.';
      showToast(msg, 'warning');
    } finally {
      setSuggesting(false);
    }
  };

  const loadDeliveries = () => {
    const params: Record<string, string | number> = { page: 1, pageSize: 50 };
    if (statusFilter !== null) params.status = statusFilter;

    apiClient.get<PagedResult<DeliveryDto>>('/deliveries', { params })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => showToast('Failed to load deliveries.', 'error'));
  };

  const loadReferenceData = () => {
    apiClient.get<PagedResult<OrderDto>>('/orders', { params: { page: 1, pageSize: 50 } })
      .then((res) => {
        const assignable = res.data.items.filter((o) => o.status <= 2);
        setOrders(assignable);
        if (assignable.length > 0 && !orderId) setOrderId(assignable[0].id);
      })
      .catch(() => {});

    apiClient.get<DriverDto[]>('/drivers')
      .then((res) => {
        const now = Date.now();
        const eligible = res.data.filter((d) => d.isAvailable && new Date(d.licenseExpiryUtc).getTime() > now);
        setDrivers(eligible);
        if (eligible.length > 0 && !driverId) {
          setDriverId(eligible[0].id);
          if (eligible[0].assignedVehicleId) setVehicleId(eligible[0].assignedVehicleId);
        }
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
    loadDeliveries();
  }, [statusFilter]);

  useEffect(() => {
    loadReferenceData();

    apiClient.get<DriverLocationDto[]>('/tracking/active')
      .then((res) => {
        const initial: Record<string, DriverLocationDto> = {};
        res.data.forEach((loc) => { initial[loc.driverId] = loc; });
        setLocations(initial);
      })
      .catch(() => {});

    const conn = createTrackingConnection();
    conn.on('DriverLocationUpdated', (loc: DriverLocationDto) => {
      setLocations((prev) => ({ ...prev, [loc.driverId]: loc }));
    });
    conn.on('DeliveryStatusChanged', (updated: DeliveryDto) => {
      setDeliveries((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    });
    conn.onreconnecting(() => setSignalrStatus('Reconnecting...'));
    conn.onreconnected(() => setSignalrStatus('Connected (Live)'));

    conn.start()
      .then(() => setSignalrStatus('Connected (Live)'))
      .catch(() => setSignalrStatus('Disconnected'));

    return () => { void conn.stop(); };
  }, []);

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    setAssignError('');
    if (!orderId || !driverId || !vehicleId) {
      setAssignError('Please select an order, driver, and available vehicle.');
      return;
    }

    setAssigning(true);
    try {
      await apiClient.post('/deliveries/assign', {
        orderId,
        driverId,
        vehicleId,
        scheduledDateUtc: scheduledDate ? combineDateAndTimeToIsoUtc(scheduledDate, scheduledTime) : undefined,
        instructions,
      });
      showToast('Delivery assigned and driver notified.', 'success');
      setShowAssignModal(false);
      setInstructions('');
      loadDeliveries();
      loadReferenceData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to assign delivery.';
      setAssignError(msg);
    } finally {
      setAssigning(false);
    }
  };

  const openDeliveryTimeline = (delivery: DeliveryDto) => {
    setSelectedDelivery(delivery);
    setHistoryEvents([]);
    setDeliveryPod(null);
    apiClient.get<DeliveryEventDto[]>(`/deliveries/${delivery.id}/history`)
      .then((res) => setHistoryEvents(res.data))
      .catch(() => {});
    apiClient.get<ProofOfDeliveryDto>(`/deliveries/${delivery.id}/proof`)
      .then((res) => setDeliveryPod(res.data))
      .catch(() => {});
  };

  const getStatusBadge = (st: number) => {
    const meta = getDeliveryStatusMeta(st);
    return <Badge label={meta.label} variant={meta.variant} dot />;
  };

  const driverLocationList = Object.values(locations);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Dispatch & Live GPS Telemetry
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Real-time driver location updates, active assignments, and delivery execution
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Badge
            label={`SignalR: ${signalrStatus}`}
            variant={signalrStatus.includes('Live') ? 'success' : 'neutral'}
            dot
          />
          <Button leftIcon={<Plus size={16} />} onPress={() => setShowAssignModal(true)}>
            Assign Delivery
          </Button>
        </div>
      </div>

      <Card style={{ padding: '1.5rem', background: '#0f172a', color: '#ffffff', borderColor: '#1e293b' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Navigation size={20} color="#60a5fa" />
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
              Live Driver Coordinates Stream
            </h2>
          </div>
          <Badge label={`${Object.keys(locations).length} Active Transmitters`} variant="info" />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <LiveTrackingMap locations={driverLocationList} />
        </div>

        {driverLocationList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '1.75rem 1rem', color: '#94a3b8' }}>
            <MapPin size={32} color="#475569" style={{ margin: '0 auto 0.5rem' }} />
            <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Awaiting driver GPS transmission events...</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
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
      </Card>

      <Card style={{ padding: '0.85rem 1rem' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { label: 'All Deliveries', val: null },
            { label: 'Assigned', val: 1 },
            { label: 'In Transit', val: 5 },
            { label: 'Delivered', val: 7 },
          ].map((tab) => (
            <Button
              key={tab.label}
              size="sm"
              variant={statusFilter === tab.val ? 'primary' : 'secondary'}
              onPress={() => setStatusFilter(tab.val)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="table-wrap">
        {deliveries.length === 0 ? (
          <EmptyState
            title="No Deliveries Found"
            description="No deliveries match the selected status filter."
            action={<Button onPress={() => setShowAssignModal(true)}>Assign New Delivery</Button>}
          />
        ) : (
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
              {deliveries.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 700 }}>{d.orderNumber}</td>
                  <td>{d.customerName}</td>
                  <td>
                    {d.driverName ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <User size={14} color="var(--primary)" />
                        <span>{d.driverName}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
                    )}
                  </td>
                  <td>
                    {d.vehicleRegistration ? (
                      <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, padding: '0.2rem 0.4rem', background: 'var(--surface-subtle)', borderRadius: '4px' }}>
                        {d.vehicleRegistration}
                      </span>
                    ) : '-'}
                  </td>
                  <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.deliveryAddress}
                  </td>
                  <td>{getStatusBadge(d.status)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Button size="sm" variant="secondary" onPress={() => openDeliveryTimeline(d)}>
                      View Timeline
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal
        visible={Boolean(selectedDelivery)}
        onClose={() => setSelectedDelivery(null)}
        title="Delivery Timeline & Status"
        subtitle={selectedDelivery ? `${selectedDelivery.orderNumber} • Tracking: ${selectedDelivery.trackingNumber}` : undefined}
        footer={<Button variant="secondary" fullWidth onPress={() => setSelectedDelivery(null)}>Close Timeline</Button>}
      >
        {selectedDelivery && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: '10px', marginBottom: '1.25rem' }}>
              <div>
                <span className="card-title">Driver</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: '0.2rem' }}>{selectedDelivery.driverName || 'Unassigned'}</div>
              </div>
              <div>
                <span className="card-title">Vehicle</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, marginTop: '0.2rem' }}>{selectedDelivery.vehicleRegistration || 'None'}</div>
              </div>
            </div>

            {selectedDelivery.failureReason && (
              <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.12)', color: 'var(--danger)', fontSize: '0.84rem', marginBottom: '1rem' }}>
                <strong>Exception Reason:</strong> {selectedDelivery.failureReason}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {historyEvents.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No event history recorded.</p>
              ) : (
                historyEvents.map((ev) => (
                  <div key={ev.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                    <div style={{
                      width: '10px', height: '10px', borderRadius: '50%', marginTop: '5px',
                      background: ev.status >= 8 ? 'var(--danger)' : ev.status === 7 ? 'var(--success)' : 'var(--primary)',
                    }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        {getStatusBadge(ev.status)}
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {new Date(ev.createdAtUtc).toLocaleString()}
                        </span>
                      </div>
                      {ev.notes && <p style={{ fontSize: '0.82rem', color: 'var(--text)', marginTop: '0.25rem' }}>{ev.notes}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>

            {deliveryPod && (
              <div style={{ marginTop: '1rem', padding: '0.85rem', borderRadius: '10px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.35rem' }}>Proof of Delivery</div>
                {deliveryPod.recipientName && <div style={{ fontSize: '0.82rem' }}>Recipient: <strong>{deliveryPod.recipientName}</strong></div>}
                {deliveryPod.notes && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{deliveryPod.notes}</div>}
                {deliveryPod.photoUrl && (
                  <a href={deliveryPod.photoUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.8rem', color: 'var(--primary)', display: 'inline-block', marginTop: '0.35rem' }}>
                    View Uploaded POD Photo
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        visible={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Assign Delivery Route"
        subtitle="Pair an active order with an available driver, vehicle, and scheduled dispatch time."
        maxWidth="600px"
      >
        <form onSubmit={handleAssign}>
          <SelectField
            label="Order to Dispatch"
            required
            searchable
            value={orderId}
            onChange={(val) => { setOrderId(val); setSuggestReason(''); }}
            options={orders.map((o) => ({
              label: `${o.orderNumber} — ${o.customerName}`,
              subtitle: o.deliveryAddress,
              value: o.id,
            }))}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Sparkles size={14} />}
              loading={suggesting}
              disabled={!orderId}
              onPress={handleAutoSuggest}
            >
              Auto-Suggest Best Match
            </Button>
            {suggestReason && (
              <span style={{ fontSize: '0.76rem', color: 'var(--success)', fontWeight: 600 }}>
                {suggestReason}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <SelectField
              label="Assign Driver"
              required
              searchable
              value={driverId}
              onChange={(val) => {
                setDriverId(val);
                const chosen = drivers.find((d) => d.id === val);
                if (chosen?.assignedVehicleId && vehicles.some((v) => v.id === chosen.assignedVehicleId)) {
                  setVehicleId(chosen.assignedVehicleId);
                }
              }}
              options={drivers.map((d) => ({
                label: d.fullName,
                subtitle: 'Available',
                value: d.id,
              }))}
            />
            <SelectField
              label="Assign Vehicle"
              required
              value={vehicleId}
              onChange={setVehicleId}
              options={vehicles.map((v) => ({
                label: v.registrationNumber,
                subtitle: `${v.vehicleType} — ${v.capacityKg}kg`,
                value: v.id,
              }))}
            />
          </div>

          <DateTimePicker
            label="Scheduled Dispatch Date & Time"
            dateValue={scheduledDate}
            timeValue={scheduledTime}
            onDateChange={setScheduledDate}
            onTimeChange={setScheduledTime}
            minDate={new Date()}
          />

          <TextField
            label="Driver Instructions"
            value={instructions}
            onChangeText={setInstructions}
            placeholder="e.g. Call recipient upon arrival at loading dock"
            multiline
          />

          {assignError && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{assignError}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setShowAssignModal(false)}>Cancel</Button>
            <Button type="submit" loading={assigning}>Confirm Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
