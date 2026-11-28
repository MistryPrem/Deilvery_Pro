import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import type { OrderDto, PagedResult } from '../types';

export function OrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    apiClient.get<PagedResult<OrderDto>>('/orders', { params: { search, page: 1, pageSize: 25 } })
      .then((res) => setOrders(res.data.items))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadOrders(); }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '1rem', flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Orders</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input className="input" placeholder="Search order # or tracking #" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '240px' }} />
          <button className="btn btn-primary" onClick={loadOrders}>Search</button>
        </div>
      </div>

      <div className="card table-wrap">
        {loading ? <p>Loading orders...</p> : orders.length === 0 ? <p>No orders found.</p> : (
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Tracking #</th>
                <th>Customer</th>
                <th>Delivery Address</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 600 }}>{o.orderNumber}</td>
                  <td>{o.trackingNumber}</td>
                  <td>{o.customerName}</td>
                  <td>{o.deliveryAddress}</td>
                  <td>${o.totalAmount.toFixed(2)}</td>
                  <td><span className="badge badge-info">{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
