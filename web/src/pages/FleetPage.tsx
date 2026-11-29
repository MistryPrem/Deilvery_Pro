import { type FormEvent, useEffect, useState } from 'react';
import { Users, Truck, Plus, X } from 'lucide-react';
import { apiClient } from '../api/client';
import type { DriverDto, VehicleDto } from '../types';

export function FleetPage() {
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [activeTab, setActiveTab] = useState<'drivers' | 'vehicles'>('drivers');
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form states for vehicle registration
  const [regNum, setRegNum] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vehicleType, setVehicleType] = useState('Cargo Van');
  const [capacityKg, setCapacityKg] = useState('1200');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadFleet = () => {
    setLoading(true);
    Promise.all([
      apiClient.get<DriverDto[]>('/drivers'),
      apiClient.get<VehicleDto[]>('/vehicles'),
    ])
      .then(([dRes, vRes]) => {
        setDrivers(dRes.data);
        setVehicles(vRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadFleet(); }, []);

  const toggleDriverAvailability = async (driver: DriverDto) => {
    try {
      await apiClient.patch(`/drivers/${driver.id}/availability`, !driver.isAvailable);
      setDrivers((prev) =>
        prev.map((d) => (d.id === driver.id ? { ...d, isAvailable: !d.isAvailable } : d))
      );
    } catch {
      // Revert if error
    }
  };

  const handleAddVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await apiClient.post('/vehicles', {
        registrationNumber: regNum.trim().toUpperCase(),
        make,
        model,
        vehicleType,
        capacityKg: Number(capacityKg),
      });
      setShowVehicleModal(false);
      setRegNum('');
      setMake('');
      setModel('');
      loadFleet();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to add vehicle.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const availableDriversCount = drivers.filter((d) => d.isAvailable).length;
  const availableVehiclesCount = vehicles.filter((v) => v.status === 1).length;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Fleet & Driver Operations
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Manage delivery driver personnel, licenses, and motorized commercial vehicle fleet
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {activeTab === 'vehicles' && (
            <button className="btn btn-primary" onClick={() => setShowVehicleModal(true)}>
              <Plus size={16} /> Register Vehicle
            </button>
          )}
        </div>
      </div>

      {/* KPI bar */}
      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="card">
          <div className="card-title">Total Drivers</div>
          <div className="card-value">{drivers.length}</div>
          <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600, marginTop: '0.2rem' }}>
            {availableDriversCount} Available Now
          </div>
        </div>
        <div className="card">
          <div className="card-title">Total Vehicles</div>
          <div className="card-value">{vehicles.length}</div>
          <div style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 600, marginTop: '0.2rem' }}>
            {availableVehiclesCount} Ready for dispatch
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card" style={{ padding: '0.5rem', display: 'flex', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={() => setActiveTab('drivers')}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700,
            border: 'none', cursor: 'pointer', transition: 'all 0.15s',
            background: activeTab === 'drivers' ? '#2563eb' : 'transparent',
            color: activeTab === 'drivers' ? '#ffffff' : '#64748b',
          }}
        >
          <Users size={16} /> Drivers ({drivers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('vehicles')}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700,
            border: 'none', cursor: 'pointer', transition: 'all 0.15s',
            background: activeTab === 'vehicles' ? '#2563eb' : 'transparent',
            color: activeTab === 'vehicles' ? '#ffffff' : '#64748b',
          }}
        >
          <Truck size={16} /> Vehicles ({vehicles.length})
        </button>
      </div>

      {/* Drivers Tab Content */}
      {activeTab === 'drivers' && (
        <div className="card table-wrap">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading drivers...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Driver Name</th>
                  <th>Work Email</th>
                  <th>License Number</th>
                  <th>Assigned Vehicle</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Availability Action</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 700 }}>{d.fullName}</td>
                    <td style={{ color: '#64748b' }}>{d.email}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{d.licenseNumber}</td>
                    <td>
                      {d.assignedVehicleReg ? (
                        <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, padding: '0.2rem 0.5rem', background: '#f1f5f9', borderRadius: '4px' }}>
                          {d.assignedVehicleReg}
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>None</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${d.isAvailable ? 'badge-success' : 'badge-warning'}`}>
                        {d.isAvailable ? 'Available' : 'On Delivery'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                        onClick={() => toggleDriverAvailability(d)}
                      >
                        Toggle to {d.isAvailable ? 'On Delivery' : 'Available'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Vehicles Tab Content */}
      {activeTab === 'vehicles' && (
        <div className="card table-wrap">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading fleet...</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Make & Model</th>
                  <th>Type</th>
                  <th>Payload Capacity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{v.registrationNumber}</td>
                    <td>{v.make} {v.model}</td>
                    <td>{v.vehicleType}</td>
                    <td style={{ fontWeight: 600 }}>{v.capacityKg} kg</td>
                    <td>
                      <span className={`badge ${v.status === 1 ? 'badge-success' : v.status === 2 ? 'badge-warning' : 'badge-danger'}`}>
                        {v.status === 1 ? 'Available' : v.status === 2 ? 'In Use' : 'Maintenance'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Add Vehicle Modal */}
      {showVehicleModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem',
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px', padding: '1.75rem', position: 'relative' }}>
            <button
              onClick={() => setShowVehicleModal(false)}
              style={{ position: 'absolute', right: '1.25rem', top: '1.25rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.25rem' }}>Register New Vehicle</h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Add a delivery van or freight truck to your commercial fleet pool.
            </p>

            <form onSubmit={handleAddVehicle}>
              <div className="form-group">
                <label className="form-label">Registration Plate #</label>
                <input
                  className="input"
                  placeholder="e.g. DP-VAN-303"
                  value={regNum}
                  onChange={(e) => setRegNum(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Vehicle Make</label>
                  <input
                    className="input"
                    placeholder="e.g. Ford, Mercedes"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Vehicle Model</label>
                  <input
                    className="input"
                    placeholder="e.g. Transit 250"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Type</label>
                  <select className="input" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                    <option value="Cargo Van">Cargo Van</option>
                    <option value="Box Truck">Box Truck</option>
                    <option value="Electric Delivery Van">Electric Delivery Van</option>
                    <option value="Motorcycle / Scooter">Motorcycle / Scooter</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Payload Capacity (kg)</label>
                  <input
                    className="input"
                    type="number"
                    value={capacityKg}
                    onChange={(e) => setCapacityKg(e.target.value)}
                    required
                  />
                </div>
              </div>

              {errorMsg && (
                <div style={{ padding: '0.75rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', fontSize: '0.825rem', marginBottom: '1rem' }}>
                  {errorMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowVehicleModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Registering...' : 'Save Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
