import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { getPalette, RADII } from '@shared/theme/tokens';
import { validators } from '@shared/utils/validators';
import { mobileApi, saveTokens } from '../../api/client';
import { setUser } from '../../store/authSlice';
import { toggleTheme } from '../../store/themeSlice';
import type { RootState } from '../../store';
import type { AuthResponse } from '../../types';
import { Badge, Button, Card, Modal, TextField, useToast } from '../../components/customs';

const IS_DEV = typeof __DEV__ !== 'undefined' && __DEV__;

export function LoginScreen() {
  const [email, setEmail] = useState(IS_DEV ? 'driver@deliverypro.dev' : '');
  const [password, setPassword] = useState(IS_DEV ? 'Demo@12345!' : '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [forgotLoading, setForgotLoading] = useState(false);

  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const handleFillDemo = () => {
    if (!IS_DEV) return;
    setEmail('driver@deliverypro.dev');
    setPassword('Demo@12345!');
    setError('');
    setEmailError(null);
    setPasswordError(null);
  };

  const handleLogin = async () => {
    setError('');
    const eErr = validators.compose(validators.required('Email'), validators.email)(email);
    const pErr = validators.compose(validators.required('Password'), validators.minLength(6, 'Password'))(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;

    setLoading(true);
    try {
      const { data } = await mobileApi.post<AuthResponse>('/auth/login', { email, password });
      if (!data.user.roles.includes('DeliveryDriver')) {
        setError('Access denied: this mobile application is reserved for Delivery Drivers.');
        return;
      }
      await saveTokens(data.accessToken, data.refreshToken);
      dispatch(setUser(data.user));
      showToast(`Signed in as ${data.user.fullName}`, 'success');
    } catch {
      setError('Login failed. Check driver credentials or server connectivity.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async () => {
    if (validators.email(forgotEmail)) {
      showToast('Please enter a valid email address.', 'warning');
      return;
    }
    setForgotLoading(true);
    try {
      const { data } = await mobileApi.post<{ message: string; devResetToken?: string }>(
        '/auth/forgot-password',
        { email: forgotEmail },
      );
      if (IS_DEV && data.devResetToken) {
        setResetToken(data.devResetToken);
      }
      showToast(data.message, 'success');
      setResetStep('confirm');
    } catch {
      showToast('Could not reach server for password reset.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetConfirm = async () => {
    if (!resetToken.trim() || newPassword.length < 8) {
      showToast('Enter reset token and new password (min 8 chars).', 'warning');
      return;
    }
    setForgotLoading(true);
    try {
      await mobileApi.post('/auth/reset-password', {
        email: forgotEmail,
        token: resetToken.trim(),
        newPassword,
      });
      showToast('Password reset successfully. Please sign in.', 'success');
      setShowForgot(false);
      setResetStep('request');
      setForgotEmail('');
      setResetToken('');
      setNewPassword('');
    } catch {
      showToast('Invalid or expired reset token.', 'error');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.keyboardContainer, { backgroundColor: palette.sidebarBg }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={() => dispatch(toggleTheme())}
            style={styles.themeChip}
            activeOpacity={0.75}
          >
            <Text style={styles.themeChipText}>{isDark ? '☀️ Light' : '🌙 Dark'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroSection}>
          <Badge label="DRIVER FLEET PORTAL" variant="info" />
          <Text style={styles.brandTitle}>DeliveryPro</Text>
          <Text style={styles.brandSubtitle}>
            Mobile driver console for route execution, barcode scanning, and proof of delivery.
          </Text>
        </View>

        <Card style={styles.formCard}>
          <Text style={[styles.formTitle, { color: palette.text }]}>Driver Sign In</Text>

          {IS_DEV && (
            <Button
              title="⚡ Tap to Fill Demo Driver Account"
              variant="outline"
              size="sm"
              fullWidth
              onPress={handleFillDemo}
              style={{ marginBottom: 16 }}
            />
          )}

          <TextField
            label="Driver Email"
            required
            placeholder="driver@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={(v) => { setEmail(v); setEmailError(null); }}
            error={emailError}
            clearable
          />

          <TextField
            label="Password"
            required
            secureTextEntry
            placeholder="Enter password"
            value={password}
            onChangeText={(v) => { setPassword(v); setPasswordError(null); }}
            error={passwordError}
          />

          <TouchableOpacity onPress={() => { setResetStep('request'); setShowForgot(true); }} style={styles.forgotLink}>
            <Text style={{ color: palette.primary, fontSize: 13, fontWeight: '700' }}>
              Forgot password?
            </Text>
          </TouchableOpacity>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: palette.dangerSubtle, borderColor: palette.danger }]}>
              <Text style={[styles.errorText, { color: palette.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Button
            title="Sign In to Workstation"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleLogin}
          />

          <Text style={[styles.securityFootnote, { color: palette.textMuted }]}>
            Encrypted Keychain storage • SQLite offline sync ready
          </Text>
        </Card>
      </ScrollView>

      <Modal
        visible={showForgot}
        onClose={() => setShowForgot(false)}
        title={resetStep === 'request' ? 'Reset Password' : 'Enter Reset Token'}
        subtitle={
          resetStep === 'request'
            ? 'Enter your registered driver email to request a reset token.'
            : 'Provide the reset token and choose a new password.'
        }
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button
                title={resetStep === 'request' ? 'Cancel' : 'Back'}
                variant="secondary"
                fullWidth
                onPress={() => (resetStep === 'request' ? setShowForgot(false) : setResetStep('request'))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title={resetStep === 'request' ? 'Request Token' : 'Reset Password'}
                variant="primary"
                fullWidth
                loading={forgotLoading}
                onPress={resetStep === 'request' ? handleForgotSubmit : handleResetConfirm}
              />
            </View>
          </View>
        }
      >
        {resetStep === 'request' ? (
          <TextField
            label="Driver Email"
            required
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="driver@company.com"
            value={forgotEmail}
            onChangeText={setForgotEmail}
          />
        ) : (
          <>
            <TextField
              label="Reset Token"
              required
              placeholder="Paste reset token"
              value={resetToken}
              onChangeText={setResetToken}
            />
            <TextField
              label="New Password"
              required
              secureTextEntry
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChangeText={setNewPassword}
            />
          </>
        )}
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  topRow: { alignItems: 'flex-end', marginBottom: 8 },
  themeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  themeChipText: { color: '#f8fafc', fontSize: 12, fontWeight: '700' },
  heroSection: { alignItems: 'center', marginBottom: 22 },
  brandTitle: { fontSize: 32, fontWeight: '800', color: '#f8fafc', letterSpacing: -0.5, marginTop: 8 },
  brandSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 6,
    lineHeight: 18,
  },
  formCard: { borderRadius: RADII.xl, padding: 20 },
  formTitle: { fontSize: 19, fontWeight: '800', marginBottom: 14 },
  forgotLink: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 14 },
  errorBox: { borderWidth: 1, borderRadius: RADII.sm, padding: 10, marginBottom: 14 },
  errorText: { fontSize: 12, fontWeight: '600' },
  securityFootnote: { textAlign: 'center', fontSize: 11, marginTop: 16, fontWeight: '500' },
});
