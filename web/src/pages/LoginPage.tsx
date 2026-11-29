import { type FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Truck, ShieldCheck, ArrowRight, UserCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import { setCredentials } from '../store/authSlice';
import type { AuthResponse } from '../types';

export function LoginPage() {
  const [email, setEmail] = useState('admin@deliverypro.dev');
  const [password, setPassword] = useState('Demo@12345!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleRoleSelect = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword('Demo@12345!');
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@') || password.length < 6) {
      setError('Please enter a valid email and password.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      dispatch(setCredentials({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken }));
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to reach API. Please check if backend is running.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at top, #1e293b, #0f172a)',
      padding: '1.5rem',
    }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            color: '#fff',
            marginBottom: '1rem',
            boxShadow: '0 8px 24px rgba(37, 99, 235, 0.35)',
          }}>
            <Truck size={30} />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.03em' }}>
            DeliveryPro
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Enterprise Logistics & Dispatch Platform
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{
          background: '#ffffff',
          borderRadius: '1.25rem',
          padding: '2rem',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.25rem' }}>
            Sign In to Console
          </h2>
          <p style={{ fontSize: '0.825rem', color: '#64748b', marginBottom: '1.25rem' }}>
            Select a preset demo role or enter your credentials.
          </p>

          {/* Quick Demo Role Chips */}
          <div style={{ marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Quick Demo Accounts:
            </span>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
              {[
                { label: 'Admin', email: 'admin@deliverypro.dev' },
                { label: 'Dispatcher', email: 'dispatcher@deliverypro.dev' },
                { label: 'SuperAdmin', email: 'superadmin@deliverypro.dev' },
                { label: 'Customer', email: 'customer@deliverypro.dev' },
              ].map((role) => (
                <button
                  key={role.label}
                  type="button"
                  onClick={() => handleRoleSelect(role.email)}
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.3rem 0.6rem',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: email === role.email ? '#2563eb' : '#e2e8f0',
                    background: email === role.email ? '#eff6ff' : '#f8fafc',
                    color: email === role.email ? '#1d4ed8' : '#475569',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Work Email</label>
              <input
                id="email"
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                padding: '0.75rem',
                color: '#b91c1c',
                fontSize: '0.825rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}>
                <ShieldCheck size={16} />
                <span>{error}</span>
              </div>
            )}

            <button
              className="btn btn-primary"
              type="submit"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '0.75rem', fontSize: '0.95rem' }}
            >
              {loading ? 'Authenticating...' : (
                <>Sign In to DeliveryPro <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <div style={{
            marginTop: '1.5rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            color: '#64748b',
            fontSize: '0.775rem',
          }}>
            <UserCheck size={14} color="#16a34a" />
            <span>Role-Based Access Control enforced on backend API</span>
          </div>
        </div>
      </div>
    </div>
  );
}
