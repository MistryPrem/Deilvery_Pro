import { type FormEvent, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Truck, ShieldCheck, ArrowRight, UserCheck, Mail, Lock } from 'lucide-react';
import { validators } from '@shared/utils/validators';
import { apiClient } from '../api/client';
import { setCredentials } from '../store/authSlice';
import { Button, Modal, TextField, useToast } from '../components/customs';
import type { AuthResponse } from '../types';

const IS_DEV = import.meta.env.DEV;

export function LoginPage() {
  const [email, setEmail] = useState(IS_DEV ? 'admin@deliverypro.dev' : '');
  const [password, setPassword] = useState(IS_DEV ? 'Demo@12345!' : '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [forgotLoading, setForgotLoading] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleRoleSelect = (roleEmail: string) => {
    if (!IS_DEV) return;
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
      const { data } = await apiClient.post<{ message: string; devResetToken?: string }>(
        '/auth/forgot-password',
        { email: forgotEmail },
      );
      if (IS_DEV && data.devResetToken) {
        setResetToken(data.devResetToken);
      }
      showToast(data.message, 'success');
      setResetStep('confirm');
    } catch {
      showToast('Unable to process password reset right now.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetToken.trim() || newPassword.length < 8) {
      showToast('Enter the reset token and a new password (min 8 characters).', 'warning');
      return;
    }
    setForgotLoading(true);
    try {
      await apiClient.post('/auth/reset-password', {
        email: forgotEmail,
        token: resetToken.trim(),
        newPassword,
      });
      showToast('Password has been reset. You can now sign in.', 'success');
      setShowForgot(false);
      setResetStep('request');
      setForgotEmail('');
      setResetToken('');
      setNewPassword('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Invalid or expired reset token.';
      showToast(msg, 'error');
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
            {IS_DEV ? 'Select a preset demo role or enter your credentials.' : 'Enter your work credentials to continue.'}
          </p>

          {IS_DEV && (
            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Quick Demo Accounts (Dev Only):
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
          )}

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
              <button type="button" className="dp-link-btn" onClick={() => { setResetStep('request'); setShowForgot(true); }}>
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
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.775rem',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <UserCheck size={14} color="var(--success)" />
              <span>RBAC enforced on API</span>
            </span>
            <Link to="/track" style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
              Track a Shipment &rarr;
            </Link>
          </div>
        </div>
      </div>

      <Modal
        visible={showForgot}
        onClose={() => setShowForgot(false)}
        title={resetStep === 'request' ? 'Reset Password' : 'Enter Reset Token'}
        subtitle={
          resetStep === 'request'
            ? 'Enter your account email to generate a single-use password reset token.'
            : 'Provide the reset token and choose a new password (min 8 characters).'
        }
        maxWidth="440px"
      >
        {resetStep === 'request' ? (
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
              <Button type="submit" loading={forgotLoading}>Request Token</Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetConfirm}>
            <TextField
              label="Reset Token"
              required
              value={resetToken}
              onChangeText={setResetToken}
              placeholder="Paste reset token"
            />
            <TextField
              label="New Password"
              type="password"
              secureTextEntry
              required
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 8 characters"
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button variant="secondary" onPress={() => setResetStep('request')}>Back</Button>
              <Button type="submit" loading={forgotLoading}>Reset Password</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
