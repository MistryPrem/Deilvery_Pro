import { type FormEvent, useEffect, useState } from 'react';
import { Users, Truck, Plus, Building2, KeyRound } from 'lucide-react';
import { validators } from '@shared/utils/validators';
import { getVehicleStatusMeta } from '@shared/constants/enums';
import { apiClient } from '../api/client';
import {
  Badge, Button, Card, DatePicker, Modal, SelectField, Skeleton, TextField, useToast,
} from '../components/customs';
import type { CustomerDto, DriverDto, VehicleDto } from '../types';

export function FleetPage() {
  const [drivers, setDrivers] = useState<DriverDto[]>([]);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [activeTab, setActiveTab] = useState<'drivers' | 'vehicles' | 'customers'>('drivers');
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [portalCustomer, setPortalCustomer] = useState<CustomerDto | null>(null);
  const [portalPassword, setPortalPassword] = useState('');
  const [loading, setLoading] = useState(true);

  const [regNum, setRegNum] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vehicleType, setVehicleType] = useState('Cargo Van');
  const [capacityKg, setCapacityKg] = useState('1200');

  const [driverName, setDriverName] = useState('');
  const [driverEmail, setDriverEmail] = useState('');
  const [driverPassword, setDriverPassword] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState<Date | null>(() => new Date(Date.now() + 365 * 86400000));
  const [assignedVehicleId, setAssignedVehicleId] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { showToast } = useToast();

  const loadFleet = () => {
    setLoading(true);
    Promise.all([
      apiClient.get<DriverDto[]>('/drivers'),
      apiClient.get<VehicleDto[]>('/vehicles'),
      apiClient.get<CustomerDto[]>('/customers'),
    ])
      .then(([dRes, vRes, cRes]) => {
        setDrivers(dRes.data);
        setVehicles(vRes.data);
        setCustomers(cRes.data);
      })
      .catch(() => showToast('Failed to load fleet records.', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadFleet(); }, []);

  const toggleDriverAvailability = async (driver: DriverDto) => {
    try {
      await apiClient.patch(`/drivers/${driver.id}/availability`, !driver.isAvailable);
      setDrivers((prev) =>
        prev.map((d) => (d.id === driver.id ? { ...d, isAvailable: !d.isAvailable } : d))
      );
      showToast(`${driver.fullName} marked as ${!driver.isAvailable ? 'Available' : 'On Delivery'}.`, 'success');
    } catch {
      showToast('Could not update driver availability.', 'error');
    }
  };

  const handleAddVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const plateErr = validators.required('Registration Plate #')(regNum);
    const capErr = validators.positiveNumber('Payload Capacity')(capacityKg);
    if (plateErr || capErr) {
      setErrorMsg(plateErr || capErr || '');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/vehicles', {
        registrationNumber: regNum.trim().toUpperCase(),
        make,
        model,
        vehicleType,
        capacityKg: Number(capacityKg),
      });
      showToast('Vehicle registered successfully.', 'success');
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

  const handleAddDriver = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const nameErr = validators.required('Full Name')(driverName);
    const emailErr = validators.email(driverEmail);
    const passErr = validators.minLength(8, 'Initial Password')(driverPassword);
    const licErr = validators.required('License Number')(licenseNumber);
    if (nameErr || emailErr || passErr || licErr || !licenseExpiry) {
      setErrorMsg(nameErr || emailErr || passErr || licErr || 'Please select a license expiry date.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/drivers', {
        fullName: driverName.trim(),
        email: driverEmail.trim(),
        password: driverPassword,
        phoneNumber: driverPhone.trim() || undefined,
        licenseNumber: licenseNumber.trim().toUpperCase(),
        licenseExpiryUtc: licenseExpiry.toISOString(),
        assignedVehicleId: assignedVehicleId || null,
      });
      showToast('Driver registered successfully.', 'success');
      setShowDriverModal(false);
      setDriverName('');
      setDriverEmail('');
      setDriverPhone('');
      setLicenseNumber('');
      loadFleet();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to register driver.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVehicleStatusChange = async (vehicleId: string, newStatus: number) => {
    try {
      await apiClient.patch(`/vehicles/${vehicleId}/status`, newStatus);
      setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? { ...v, status: newStatus } : v)));
      showToast('Vehicle status updated.', 'success');
    } catch {
      showToast('Failed to update vehicle status.', 'error');
    }
  };

  const handleAddCustomer = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const coErr = validators.required('Company Name')(companyName);
    const ctErr = validators.required('Contact Name')(contactName);
    const emErr = validators.email(customerEmail);
    const phErr = validators.required('Phone Number')(customerPhone);
    if (coErr || ctErr || emErr || phErr) {
      setErrorMsg(coErr || ctErr || emErr || phErr || '');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/customers', {
        companyName: companyName.trim(),
        contactName: contactName.trim(),
        email: customerEmail.trim(),
        phoneNumber: customerPhone.trim(),
      });
      showToast('Customer profile created.', 'success');
      setShowCustomerModal(false);
      setCompanyName('');
      setContactName('');
      setCustomerEmail('');
      setCustomerPhone('');
      loadFleet();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create customer.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatePortalAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!portalCustomer) return;
    setErrorMsg('');
    const passErr = validators.minLength(8, 'Portal Password')(portalPassword);
    if (passErr) {
      setErrorMsg(passErr);
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post<CustomerDto>(`/customers/${portalCustomer.id}/account`, { password: portalPassword });
      setCustomers((prev) => prev.map((c) => (c.id === portalCustomer.id ? res.data : c)));
      showToast(`Customer Portal login enabled for ${portalCustomer.companyName}.`, 'success');
      setPortalCustomer(null);
      setPortalPassword('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not enable customer login.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const availableDriversCount = drivers.filter((d) => d.isAvailable).length;
  const availableVehiclesCount = vehicles.filter((v) => v.status === 1).length;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
            Fleet & Driver Operations
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Manage delivery driver personnel, licenses, and motorized commercial vehicle fleet
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" leftIcon={<Plus size={16} />} onPress={() => { setErrorMsg(''); setShowCustomerModal(true); }}>
            Add Customer
          </Button>
          <Button variant="secondary" leftIcon={<Plus size={16} />} onPress={() => { setErrorMsg(''); setShowDriverModal(true); }}>
            Register Driver
          </Button>
          <Button leftIcon={<Plus size={16} />} onPress={() => { setErrorMsg(''); setShowVehicleModal(true); }}>
            Register Vehicle
          </Button>
        </div>
      </div>

      <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <Card>
          <div className="card-title">Total Drivers</div>
          <div className="card-value">{drivers.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 600, marginTop: '0.2rem' }}>
            {availableDriversCount} Available Now
          </div>
        </Card>
        <Card>
          <div className="card-title">Total Vehicles</div>
          <div className="card-value">{vehicles.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600, marginTop: '0.2rem' }}>
            {availableVehiclesCount} Ready for dispatch
          </div>
        </Card>
      </div>

      <Card style={{ padding: '0.5rem', display: 'flex', gap: '0.5rem' }}>
        <Button
          variant={activeTab === 'drivers' ? 'primary' : 'ghost'}
          leftIcon={<Users size={16} />}
          onPress={() => setActiveTab('drivers')}
        >
          Drivers ({drivers.length})
        </Button>
        <Button
          variant={activeTab === 'vehicles' ? 'primary' : 'ghost'}
          leftIcon={<Truck size={16} />}
          onPress={() => setActiveTab('vehicles')}
        >
          Vehicles ({vehicles.length})
        </Button>
        <Button
          variant={activeTab === 'customers' ? 'primary' : 'ghost'}
          leftIcon={<Building2 size={16} />}
          onPress={() => setActiveTab('customers')}
        >
          Customers ({customers.length})
        </Button>
      </Card>

      {activeTab === 'drivers' && (
        <Card className="table-wrap">
          {loading ? (
            <Skeleton rows={4} />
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
                    <td style={{ color: 'var(--text-muted)' }}>{d.email}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{d.licenseNumber}</td>
                    <td>
                      {d.assignedVehicleReg ? (
                        <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, padding: '0.2rem 0.5rem', background: 'var(--surface-subtle)', borderRadius: '4px' }}>
                          {d.assignedVehicleReg}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>None</span>
                      )}
                    </td>
                    <td>
                      <Badge label={d.isAvailable ? 'Available' : 'On Delivery'} variant={d.isAvailable ? 'success' : 'warning'} dot />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Button size="sm" variant="secondary" onPress={() => toggleDriverAvailability(d)}>
                        Set {d.isAvailable ? 'On Delivery' : 'Available'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {activeTab === 'vehicles' && (
        <Card className="table-wrap">
          {loading ? (
            <Skeleton rows={4} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Registration</th>
                  <th>Make & Model</th>
                  <th>Type</th>
                  <th>Payload Capacity</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => {
                  const vMeta = getVehicleStatusMeta(v.status);
                  return (
                    <tr key={v.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{v.registrationNumber}</td>
                      <td>{v.make} {v.model}</td>
                      <td>{v.vehicleType}</td>
                      <td style={{ fontWeight: 600 }}>{v.capacityKg} kg</td>
                      <td>
                        <Badge label={vMeta.label} variant={vMeta.variant} dot />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                          {v.status !== 1 && (
                            <Button size="sm" variant="secondary" onPress={() => handleVehicleStatusChange(v.id, 1)}>
                              Available
                            </Button>
                          )}
                          {v.status !== 3 && (
                            <Button size="sm" variant="secondary" onPress={() => handleVehicleStatusChange(v.id, 3)}>
                              Maintenance
                            </Button>
                          )}
                          {v.status !== 4 && (
                            <Button size="sm" variant="danger" onPress={() => handleVehicleStatusChange(v.id, 4)}>
                              Out of Service
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {activeTab === 'customers' && (
        <Card className="table-wrap">
          {loading ? (
            <Skeleton rows={4} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Portal Access</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 700 }}>{c.companyName}</td>
                    <td>{c.contactName}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{c.email}</td>
                    <td>{c.phoneNumber}</td>
                    <td>
                      <Badge
                        label={c.userId ? 'Portal Enabled' : 'No Login'}
                        variant={c.userId ? 'success' : 'neutral'}
                        dot
                      />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {!c.userId && (
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<KeyRound size={14} />}
                          onPress={() => { setErrorMsg(''); setPortalPassword(''); setPortalCustomer(c); }}
                        >
                          Enable Portal
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      <Modal
        visible={showVehicleModal}
        onClose={() => setShowVehicleModal(false)}
        title="Register New Vehicle"
        subtitle="Add a delivery van or freight truck to your commercial fleet pool."
        maxWidth="520px"
      >
        <form onSubmit={handleAddVehicle}>
          <TextField label="Registration Plate #" required placeholder="e.g. DP-VAN-303" value={regNum} onChangeText={setRegNum} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <TextField label="Vehicle Make" required placeholder="e.g. Ford" value={make} onChangeText={setMake} />
            <TextField label="Vehicle Model" required placeholder="e.g. Transit 250" value={model} onChangeText={setModel} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <SelectField
              label="Vehicle Type"
              value={vehicleType}
              onChange={setVehicleType}
              options={[
                { label: 'Cargo Van', value: 'Cargo Van' },
                { label: 'Box Truck', value: 'Box Truck' },
                { label: 'Electric Delivery Van', value: 'Electric Delivery Van' },
                { label: 'Motorcycle / Scooter', value: 'Motorcycle / Scooter' },
              ]}
            />
            <TextField label="Payload Capacity (kg)" type="number" required value={capacityKg} onChangeText={setCapacityKg} />
          </div>
          {errorMsg && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{errorMsg}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setShowVehicleModal(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save Vehicle</Button>
          </div>
        </form>
      </Modal>

      <Modal
        visible={showDriverModal}
        onClose={() => setShowDriverModal(false)}
        title="Register Delivery Driver"
        subtitle="Create a driver account with license details and optional vehicle assignment."
        maxWidth="560px"
      >
        <form onSubmit={handleAddDriver}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <TextField label="Full Name" required placeholder="e.g. Elena Vance" value={driverName} onChangeText={setDriverName} />
            <TextField label="Work Email" type="email" required placeholder="driver2@deliverypro.dev" value={driverEmail} onChangeText={setDriverEmail} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <TextField label="Initial Password" type="password" secureTextEntry required value={driverPassword} onChangeText={setDriverPassword} />
            <TextField label="Phone Number" type="tel" placeholder="+1-555-0188" value={driverPhone} onChangeText={setDriverPhone} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <TextField label="License Number" required placeholder="DL-8834201" value={licenseNumber} onChangeText={setLicenseNumber} />
            <DatePicker
              label="License Expiry Date"
              required
              value={licenseExpiry}
              onChange={setLicenseExpiry}
              minDate={new Date()}
            />
          </div>
          <SelectField
            label="Assigned Vehicle (Optional)"
            value={assignedVehicleId}
            onChange={setAssignedVehicleId}
            placeholder="None selected"
            options={[
              { label: 'No Vehicle Assigned', value: '' },
              ...vehicles.map((v) => ({
                label: `${v.registrationNumber} (${v.make} ${v.model})`,
                value: v.id,
              })),
            ]}
          />
          {errorMsg && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{errorMsg}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setShowDriverModal(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save Driver</Button>
          </div>
        </form>
      </Modal>

      <Modal
        visible={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        title="Add Customer Profile"
        subtitle="Create a business customer record for dispatch and tracking portal access."
        maxWidth="520px"
      >
        <form onSubmit={handleAddCustomer}>
          <TextField label="Company Name" required placeholder="e.g. Acme Retail LLC" value={companyName} onChangeText={setCompanyName} />
          <TextField label="Primary Contact Name" required placeholder="e.g. Morgan Reed" value={contactName} onChangeText={setContactName} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <TextField label="Email" type="email" required placeholder="logistics@acme.com" value={customerEmail} onChangeText={setCustomerEmail} />
            <TextField label="Phone" type="tel" required placeholder="+1-555-0192" value={customerPhone} onChangeText={setCustomerPhone} />
          </div>
          {errorMsg && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{errorMsg}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setShowCustomerModal(false)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save Customer</Button>
          </div>
        </form>
      </Modal>

      <Modal
        visible={Boolean(portalCustomer)}
        onClose={() => setPortalCustomer(null)}
        title="Enable Customer Portal Login"
        subtitle={portalCustomer ? `Provision Customer role access for ${portalCustomer.companyName} (${portalCustomer.email})` : ''}
        maxWidth="460px"
      >
        <form onSubmit={handleCreatePortalAccount}>
          <TextField
            label="Initial Portal Password"
            type="password"
            secureTextEntry
            required
            placeholder="Minimum 8 characters"
            value={portalPassword}
            onChangeText={setPortalPassword}
          />
          {errorMsg && <p className="error-text" style={{ marginBottom: '0.85rem' }}>{errorMsg}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <Button variant="secondary" onPress={() => setPortalCustomer(null)}>Cancel</Button>
            <Button type="submit" loading={submitting}>Enable Login</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
