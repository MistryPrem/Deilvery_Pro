import { type FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Truck, ShieldCheck, ArrowRight, UserCheck, Mail, Lock } from 'lucide-react';
import { validators } from '@shared/utils/validators';
import { apiClient } from '../api/client';
import { setCredentials } from '../store/authSlice';
import { Button, Modal, TextField, useToast } from '../components/customs';
import type { AuthResponse } from '../types';

export function LoginPage() {
  const [email, setEmail] = useState('admin@deliverypro.dev');
  const [password, setPassword] = useState('Demo@12345!');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleRoleSelect = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword('Demo@12345!');
    setError('');
    setEmailError(null);
    setPasswordError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const eErr = validators.compose(validators.required('Email'), validators.email)(email);
    const pErr = validators.compose(validators.required('Password'), validators.minLength(6, 'Password'))(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;

    setLoading(true);
    try {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', { email, password });
      dispatch(setCredentials({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken }));
      showToast(`Welcome back, ${data.user.fullName}`, 'success', 'Signed In');
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
        || 'Unable to reach API. Please check if backend is running.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (validators.email(forgotEmail)) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }
    setForgotLoading(true);
    try {
      await apiClient.post('/auth/forgot-password', { email: forgotEmail });
      showToast('If an account exists for that email, reset instructions were sent.', 'success');
      setShowForgot(false);
      setForgotEmail('');
    } catch {
      showToast('Unable to process password reset right now.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at top, #1e293b, #0f172a)', padding: '1.5rem',
    }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: '56px', height: '56px', borderRadius: '16px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            color: '#fff', marginBottom: '1rem', boxShadow: '0 8px 24px rgba(37, 99, 235, 0.35)',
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

        <div className="card" style={{ borderRadius: '1.25rem', padding: '2rem', boxShadow: '0 20px 40px rgba(0, 0, 0, 0.28)' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Sign In to Console
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.15rem' }}>
            Select a preset demo role or enter your credentials.
          </p>

          <div style={{ marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Quick Demo Accounts:
            </span>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
              {[
                { label: 'Admin', email: 'admin@deliverypro.dev' },
                { label: 'Dispatcher', email: 'dispatcher@deliverypro.dev' },
                { label: 'SuperAdmin', email: 'superadmin@deliverypro.dev' },
                { label: 'Customer', email: 'customer@deliverypro.dev' },
              ].map((role) => (
                <Button
                  key={role.label}
                  size="sm"
                  variant={email === role.email ? 'primary' : 'secondary'}
                  onPress={() => handleRoleSelect(role.email)}
                >
                  {role.label}
                </Button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <TextField
              label="Work Email"
              type="email"
              required
              value={email}
              onChangeText={(v) => { setEmail(v); setEmailError(null); }}
              error={emailError}
              placeholder="name@company.com"
              leftIcon={<Mail size={15} />}
            />

            <TextField
              label="Password"
              type="password"
              secureTextEntry
              required
              value={password}
              onChangeText={(v) => { setPassword(v); setPasswordError(null); }}
              error={passwordError}
              leftIcon={<Lock size={15} />}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '-0.35rem', marginBottom: '1rem' }}>
              <button type="button" className="dp-link-btn" onClick={() => setShowForgot(true)}>
                Forgot password?
              </button>
            </div>

            {error && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: '8px', padding: '0.75rem', color: 'var(--danger)',
                fontSize: '0.825rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
              }}>
                <ShieldCheck size={16} />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              rightIcon={<ArrowRight size={16} />}
            >
              Sign In to DeliveryPro
            </Button>
          </form>

          <div style={{
            marginTop: '1.35rem', paddingTop: '1rem', borderTop: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.775rem',
          }}>
            <UserCheck size={14} color="var(--success)" />
            <span>Role-Based Access Control enforced on backend API</span>
          </div>
        </div>
      </div>

      <Modal
        visible={showForgot}
        onClose={() => setShowForgot(false)}
        title="Reset Password"
        subtitle="Enter your account email and we will queue password reset instructions."
        maxWidth="440px"
      >
        <form onSubmit={handleForgotSubmit}>
          <TextField
            label="Account Email"
            type="email"
            required
            value={forgotEmail}
            onChangeText={setForgotEmail}
            placeholder="name@company.com"
            leftIcon={<Mail size={15} />}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button variant="secondary" onPress={() => setShowForgot(false)}>Cancel</Button>
            <Button type="submit" loading={forgotLoading}>Send Reset Link</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
