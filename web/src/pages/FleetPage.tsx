import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import type { DriverDto, VehicleDto } from '../types';

export function FleetPage() {
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);

  useEffect(() => {
    apiClient.get<DriverDto[]>('/drivers').then((r) => setDrivers(r.data)).catch(() => {});
    apiClient.get<VehicleDto[]>('/vehicles').then((r) => setVehicles(r.data)).catch(() => {});
  }, []);

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="card table-wrap">
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem' }}>Drivers</h3>
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>License</th><th>Vehicle</th><th>Availability</th></tr>
          </thead>
          <tbody>
            {drivers.map((d) => (
              <tr key={d.id}>
                <td style={{ fontWeight: 600 }}>{d.fullName}</td>
                <td>{d.email}</td>
                <td>{d.licenseNumber}</td>
                <td>{d.assignedVehicleReg || 'None'}</td>
                <td><span className={`badge ${d.isAvailable ? 'badge-success' : 'badge-warning'}`}>{d.isAvailable ? 'Available' : 'On Delivery'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card table-wrap">
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.75rem' }}>Vehicles</h3>
        <table>
          <thead>
            <tr><th>Registration</th><th>Make & Model</th><th>Type</th><th>Capacity (kg)</th><th>Status</th></tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td style={{ fontWeight: 600 }}>{v.registrationNumber}</td>
                <td>{v.make} {v.model}</td>
                <td>{v.vehicleType}</td>
                <td>{v.capacityKg}</td>
                <td><span className="badge badge-info">{v.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
