import { type FormEvent, useEffect, useState } from 'react';
import { Package, Search, Plus, X, MapPin, Eye } from 'lucide-react';
import { apiClient } from '../api/client';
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

  // Form states
  const [customerId, setCustomerId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('100 Warehouse Blvd, Austin, TX 78701');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [priority, setPriority] = useState(2);
  const [totalAmount, setTotalAmount] = useState('120.00');
  const [packageDesc, setPackageDesc] = useState('Electronics Equipment');
  const [weightKg, setWeightKg] = useState('3.5');
  const [isFragile, setIsFragile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadOrders = (statusVal = statusFilter) => {
    setLoading(true);
    const params: Record<string, string | number> = { page: 1, pageSize: 50 };
    if (search.trim()) params.search = search.trim();
    if (statusVal !== null) params.status = statusVal;

    apiClient.get<PagedResult<OrderDto>>('/orders', { params })
      .then((res) => setOrders(res.data.items))
      .catch(() => {})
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
    setSubmitting(true);
    setErrorMsg('');
    try {
      await apiClient.post('/orders', {
        customerId,
        pickupAddress,
        deliveryAddress,
        priority: Number(priority),
        expectedDeliveryDateUtc: new Date(Date.now() + 86400000).toISOString(),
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
      case 1: return <span className="badge badge-info">Pending</span>;
      case 2: return <span className="badge badge-info">Confirmed</span>;
      case 3: return <span className="badge badge-warning">Assigned</span>;
      case 4: return <span className="badge badge-warning">In Transit</span>;
      case 5: return <span className="badge badge-success">Delivered</span>;
      case 6: return <span className="badge badge-danger">Cancelled</span>;
      default: return <span className="badge badge-danger">Failed</span>;
    }
  };

  const getPriorityBadge = (p: number) => {
    switch (p) {
      case 4: return <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '0.75rem' }}>● Urgent</span>;
      case 3: return <span style={{ color: '#ea580c', fontWeight: 700, fontSize: '0.75rem' }}>● High</span>;
      case 2: return <span style={{ color: '#2563eb', fontWeight: 600, fontSize: '0.75rem' }}>● Normal</span>;
      default: return <span style={{ color: '#64748b', fontWeight: 500, fontSize: '0.75rem' }}>● Low</span>;
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Order Management
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Create, track, and inspect customer logistics orders and packages
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={16} /> Create Order
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[
              { label: 'All Orders', val: null },
              { label: 'Confirmed', val: 2 },
              { label: 'Assigned', val: 3 },
              { label: 'In Transit', val: 4 },
              { label: 'Delivered', val: 5 },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setStatusFilter(tab.val)}
                style={{
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  border: '1px solid',
                  borderColor: statusFilter === tab.val ? '#2563eb' : '#e2e8f0',
                  background: statusFilter === tab.val ? '#eff6ff' : '#ffffff',
                  color: statusFilter === tab.val ? '#1d4ed8' : '#475569',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div style={{ display: 'flex', gap: '0.4rem', width: '100%', maxWidth: '340px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
              <input
                className="input"
                style={{ paddingLeft: '32px' }}
                placeholder="Search order # or tracking #"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') loadOrders(); }}
              />
            </div>
            <button className="btn btn-secondary" onClick={() => loadOrders()} style={{ padding: '0.5rem 0.85rem' }}>
              Search
            </button>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="card table-wrap">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
            <Package size={40} color="#cbd5e1" style={{ margin: '0 auto 0.75rem' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#334155' }}>No Orders Found</h3>
            <p style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '0.25rem' }}>
              No orders matched the current filter criteria or query.
            </p>
          </div>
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
                  <td style={{ fontWeight: 700, color: '#0f172a' }}>{o.orderNumber}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#64748b' }}>{o.trackingNumber}</td>
                  <td style={{ fontWeight: 600 }}>{o.customerName}</td>
                  <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {o.deliveryAddress}
                  </td>
                  <td>{getPriorityBadge(o.priority)}</td>
                  <td style={{ fontWeight: 700 }}>${o.totalAmount.toFixed(2)}</td>
                  <td>{getStatusBadge(o.status)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                      onClick={() => setSelectedOrder(o)}
                    >
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem',
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', padding: '1.75rem', position: 'relative' }}>
            <button
              onClick={() => setSelectedOrder(null)}
              style={{ position: 'absolute', right: '1.25rem', top: '1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <Package size={20} color="#2563eb" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>{selectedOrder.orderNumber}</h2>
              {getStatusBadge(selectedOrder.status)}
            </div>
            <p style={{ fontSize: '0.825rem', fontFamily: 'monospace', color: '#64748b', marginBottom: '1.25rem' }}>
              Tracking: {selectedOrder.trackingNumber}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '10px', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Customer</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{selectedOrder.customerName}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>Total Order Value</span>
                <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#16a34a', marginTop: '0.2rem' }}>${selectedOrder.totalAmount.toFixed(2)}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <MapPin size={16} color="#64748b" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>Pickup Address:</span>
                  <div style={{ fontSize: '0.85rem' }}>{selectedOrder.pickupAddress}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <MapPin size={16} color="#2563eb" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563eb' }}>Destination Delivery Address:</span>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{selectedOrder.deliveryAddress}</div>
                </div>
              </div>
              {selectedOrder.specialInstructions && (
                <div style={{ padding: '0.75rem', background: '#fffbeb', borderRadius: '8px', border: '1px solid #fef3c7', fontSize: '0.8rem', color: '#92400e' }}>
                  <strong>Delivery Instructions:</strong> {selectedOrder.specialInstructions}
                </div>
              )}
            </div>

            <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setSelectedOrder(null)}>
              Close Details
            </button>
          </div>
        </div>
      )}

      {/* Create Order Modal */}
      {showCreateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem',
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '640px', padding: '1.75rem', position: 'relative' }}>
            <button
              onClick={() => setShowCreateModal(false)}
              style={{ position: 'absolute', right: '1.25rem', top: '1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.25rem' }}>Create New Order</h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Define shipment destination, customer, package weights, and delivery instructions.
            </p>

            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Customer Organization</label>
                  <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.companyName} ({c.contactName})</option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Priority Level</label>
                  <select className="input" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
                    <option value={1}>Low</option>
                    <option value={2}>Normal</option>
                    <option value={3}>High</option>
                    <option value={4}>Urgent</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Pickup Location</label>
                <input className="input" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">Destination Delivery Address</label>
                <input
                  className="input"
                  placeholder="e.g. 742 Evergreen Terrace, Springfield"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.85rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Package Description</label>
                  <input className="input" value={packageDesc} onChange={(e) => setPackageDesc(e.target.value)} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Weight (kg)</label>
                  <input className="input" type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Total Amount ($)</label>
                  <input className="input" type="number" step="0.01" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} required />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <input
                  type="checkbox"
                  id="fragileCheck"
                  checked={isFragile}
                  onChange={(e) => setIsFragile(e.target.checked)}
                />
                <label htmlFor="fragileCheck" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                  Mark Package as Fragile (Special Handling)
                </label>
              </div>

              {errorMsg && (
                <div style={{ padding: '0.75rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '0.825rem', marginBottom: '1rem' }}>
                  {errorMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating Order...' : 'Confirm & Save Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
