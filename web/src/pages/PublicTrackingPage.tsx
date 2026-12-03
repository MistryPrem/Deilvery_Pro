import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, PackageCheck, MapPin, Clock, ArrowLeft, Truck } from 'lucide-react';
import { getDeliveryStatusMeta } from '@shared/constants/enums';
import { apiClient } from '../api/client';
import { Badge, Button, Card, EmptyState, Skeleton, TextField } from '../components/customs';
import type { PublicTrackingDto } from '../types';

export function PublicTrackingPage() {
  const { trackingNumber: paramTracking } = useParams<{ trackingNumber?: string }>();
  const navigate = useNavigate();

  const [query, setQuery] = useState(paramTracking ?? '');
  const [tracking, setTracking] = useState<PublicTrackingDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const lookup = async (trk: string) => {
    const clean = trk.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');
    setTracking(null);
    try {
      const res = await apiClient.get<PublicTrackingDto>(`/public/track/${encodeURIComponent(clean)}`);
      setTracking(res.data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMsg(msg || 'No shipment matched that tracking number.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramTracking) {
      setQuery(paramTracking);
      void lookup(paramTracking);
    }
  }, [paramTracking]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    navigate(`/track/${encodeURIComponent(clean)}`);
  };

  const statusMeta = tracking ? getDeliveryStatusMeta(tracking.status) : null;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at top, #1e293b, #0f172a)',
      padding: '2rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    }}>
      <div style={{ width: '100%', maxWidth: '720px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', color: '#f8fafc' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Truck size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>DeliveryPro Tracking</div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Live Public Shipment Lookup</div>
            </div>
          </div>
          <Link to="/login" style={{ textDecoration: 'none' }}>
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft size={14} />}>
              Console Sign In
            </Button>
          </Link>
        </div>

        <Card style={{ marginBottom: '1.25rem', padding: '1.5rem' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 260px' }}>
              <TextField
                label="Tracking Number"
                placeholder="e.g. TRK-DP-261202-A1B2C3D4"
                value={query}
                onChangeText={setQuery}
                leftIcon={<Search size={15} />}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <Button type="submit" loading={loading} leftIcon={<PackageCheck size={16} />}>
                Track Shipment
              </Button>
            </div>
          </form>
        </Card>

        {loading && (
          <Card><Skeleton rows={5} /></Card>
        )}

        {!loading && errorMsg && (
          <Card>
            <EmptyState
              title="Shipment Not Found"
              description={errorMsg}
            />
          </Card>
        )}

        {!loading && tracking && statusMeta && (
          <Card
            title={`Tracking ${tracking.trackingNumber}`}
            subtitle={`Order ${tracking.orderNumber}`}
            headerAction={<Badge label={statusMeta.label} variant={statusMeta.variant} dot />}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPin size={13} /> Origin Area
                </div>
                <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>{tracking.pickupArea}</div>
              </div>
              <div style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPin size={13} /> Destination Area
                </div>
                <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>{tracking.dropoffArea}</div>
              </div>
              <div style={{ padding: '0.85rem', borderRadius: '8px', background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Clock size={13} /> Scheduled Date
                </div>
                <div style={{ fontWeight: 700, marginTop: '0.25rem' }}>
                  {new Date(tracking.scheduledDateUtc).toLocaleDateString()}
                </div>
              </div>
            </div>

            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>Shipment Timeline</div>
            {tracking.events.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Order confirmed and awaiting courier scan at origin facility.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {tracking.events.map((ev, idx) => {
                  const evMeta = getDeliveryStatusMeta(ev.status);
                  return (
                    <div
                      key={`${ev.status}-${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '8px',
                        borderLeft: '3px solid var(--primary)',
                        background: 'var(--surface-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <Badge label={evMeta.label} variant={evMeta.variant} dot />
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ev.milestoneLabel}</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {new Date(ev.createdAtUtc).toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
