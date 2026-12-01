import { type FormEvent, useEffect, useState } from 'react';
import { Package, Search, Plus, MapPin, Eye } from 'lucide-react';
import { combineDateAndTimeToIsoUtc } from '@shared/utils/dateUtils';
import { validators } from '@shared/utils/validators';
import { apiClient } from '../api/client';
import {
  Badge, Button, Card, DateTimePicker, EmptyState, Modal, SelectField, Skeleton, TextField, useToast,
} from '../components/customs';
import type { OrderDto, PagedResult } from '../types';

interface CustomerOption {
  id: string;
  companyName: string;
  contactName: string;
}

export function OrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('100 Warehouse Blvd, Austin, TX 78701');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [priority, setPriority] = useState('2');
  const [expectedDate, setExpectedDate] = useState<Date | null>(() => new Date(Date.now() + 86400000));
  const [expectedTime, setExpectedTime] = useState('14:00');
  const [totalAmount, setTotalAmount] = useState('120.00');
  const [packageDesc, setPackageDesc] = useState('Electronics Equipment');
  const [weightKg, setWeightKg] = useState('3.5');
  const [isFragile, setIsFragile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { showToast } = useToast();

  const loadOrders = (statusVal = statusFilter) => {
    setLoading(true);
    const params: Record<string, string | number> = { page: 1, pageSize: 50 };
    if (search.trim()) params.search = search.trim();
    if (statusVal !== null) params.status = statusVal;

    apiClient.get<PagedResult<OrderDto>>('/orders', { params })
      .then((res) => setOrders(res.data.items))
      .catch(() => showToast('Could not load orders from server.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders(statusFilter);
    apiClient.get<CustomerOption[]>('/customers')
      .then((res) => {
        setCustomers(res.data);
        if (res.data.length > 0) setCustomerId(res.data[0].id);
      })
      .catch(() => {});
  }, [statusFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const addrErr = validators.required('Destination Delivery Address')(deliveryAddress);
    const amountErr = validators.positiveNumber('Total Amount')(totalAmount);
    if (addrErr || amountErr || !expectedDate) {
      setErrorMsg(addrErr || amountErr || 'Please select an expected delivery date.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/orders', {
        customerId,
        pickupAddress,
        deliveryAddress,
        priority: Number(priority),
        expectedDeliveryDateUtc: combineDateAndTimeToIsoUtc(expectedDate, expectedTime),
        totalAmount: Number(totalAmount),
        packages: [
          {
            description: packageDesc,
            weightKg: Number(weightKg),
            lengthCm: 25,
            widthCm: 20,
            heightCm: 15,
            isFragile,
          },
        ],
      });
      showToast('Order created successfully.', 'success');
      setShowCreateModal(false);
      setDeliveryAddress('');
      loadOrders();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create order.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (st: number) => {
    switch (st) {
      case 1: return <Badge label="Pending" variant="info" dot />;
      case 2: return <Badge label="Confirmed" variant="info" dot />;
      case 3: return <Badge label="Assigned" variant="warning" dot />;
      case 4: return <Badge label="In Transit" variant="warning" dot />;
      case 5: return <Badge label="Delivered" variant="success" dot />;
      case 6: return <Badge label="Cancelled" variant="danger" dot />;
      default: return <Badge label="Failed" variant="danger" dot />;
    }
  };

  const getPriorityBadge = (p: number) => {
    switch (p) {
      case 4: return <Badge label="Urgent" variant="danger" />;
      case 3: return <Badge label="High" variant="warning" />;
      case 2: return <Badge label="Normal" variant="info" />;
      default: return <Badge label="Low" variant="neutral" />;
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Order Management
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Create, schedule, track, and inspect customer logistics orders and packages
          </p>
        </div>
        <Button leftIcon={<Plus size={16} />} onPress={() => setShowCreateModal(true)}>
          Create Order
        </Button>
      </div>

      <Card style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[
              { label: 'All Orders', val: null },
              { label: 'Confirmed', val: 2 },
              { label: 'Assigned', val: 3 },
              { label: 'In Transit', val: 4 },
              { label: 'Delivered', val: 5 },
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

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', width: '100%', maxWidth: '360px' }}>
            <div style={{ flex: 1, marginBottom: '-0.95rem' }}>
              <TextField
                value={search}
                onChangeText={setSearch}
                placeholder="Search order # or tracking #"
                leftIcon={<Search size={15} />}
                clearable
                onEnter={() => loadOrders()}
              />
            </div>
            <Button variant="secondary" onPress={() => loadOrders()}>Search</Button>
          </div>
        </div>
      </Card>

      <Card className="table-wrap">
        {loading ? (
          <Skeleton rows={5} />
        ) : orders.length === 0 ? (
          <EmptyState
            title="No Orders Found"
            description="No orders matched the current filter criteria or query."
            icon={<Package size={40} />}
            action={<Button onPress={() => setShowCreateModal(true)}>Create First Order</Button>}
          />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Tracking Reference</th>
                <th>Customer</th>
                <th>Delivery Address</th>
                <th>Priority</th>
                <th>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700 }}>{o.orderNumber}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{o.trackingNumber}</td>
                  <td style={{ fontWeight: 600 }}>{o.customerName}</td>
                  <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {o.deliveryAddress}
                  </td>
                  <td>{getPriorityBadge(o.priority)}</td>
                  <td style={{ fontWeight: 700 }}>${o.totalAmount.toFixed(2)}</td>
                  <td>{getStatusBadge(o.status)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Button size="sm" variant="secondary" leftIcon={<Eye size={13} />} onPress={() => setSelectedOrder(o)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal
        visible={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder?.orderNumber}
        subtitle={selectedOrder ? `Tracking: ${selectedOrder.trackingNumber}` : undefined}
        footer={<Button variant="secondary" fullWidth onPress={() => setSelectedOrder(null)}>Close Details</Button>}
      >
        {selectedOrder && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: '10px' }}>
              <div>
                <span className="card-title">Customer</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, marginTop: '0.25rem' }}>{selectedOrder.customerName}</div>
              </div>
              <div>
                <span className="card-title">Total Order Value</span>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--success)', marginTop: '0.25rem' }}>${selectedOrder.totalAmount.toFixed(2)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <MapPin size={16} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Pickup Address</span>
                <div style={{ fontSize: '0.88rem' }}>{selectedOrder.pickupAddress}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <MapPin size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>Destination Address</span>
                <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{selectedOrder.deliveryAddress}</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Order"
        subtitle="Define customer, addresses, scheduled delivery window, and package details."
        maxWidth="640px"
      >
        <form onSubmit={handleCreate}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <SelectField
              label="Customer Organization"
              required
              searchable
              value={customerId}
              onChange={setCustomerId}
              options={customers.map((c) => ({ label: c.companyName, subtitle: c.contactName, value: c.id }))}
            />
            <SelectField
              label="Priority Level"
              value={priority}
              onChange={setPriority}
              options={[
                { label: 'Low', value: '1' },
                { label: 'Normal', value: '2' },
                { label: 'High', value: '3' },
                { label: 'Urgent', value: '4' },
              ]}
            />
          </div>

          <TextField label="Pickup Location" required value={pickupAddress} onChangeText={setPickupAddress} />
          <TextField
            label="Destination Delivery Address"
            required
            placeholder="e.g. 742 Evergreen Terrace, Springfield"
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
          />

          <DateTimePicker
            label="Expected Delivery Window"
            required
            dateValue={expectedDate}
            timeValue={expectedTime}
            onDateChange={setExpectedDate}
            onTimeChange={setExpectedTime}
            minDate={new Date()}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.85rem' }}>
            <TextField label="Package Description" required value={packageDesc} onChangeText={setPackageDesc} />
            <TextField label="Weight (kg)" type="number" step="0.1" required value={weightKg} onChangeText={setWeightKg} />
            <TextField label="Amount ($)" type="number" step="0.01" required value={totalAmount} onChangeText={setTotalAmount} />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
            <input type="checkbox" checked={isFragile} onChange={(e) => setIsFragile(e.target.checked)} />
            Mark Package as Fragile (Special Handling)
          </label>

          {errorMsg && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{errorMsg}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setShowCreateModal(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Confirm & Save Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
