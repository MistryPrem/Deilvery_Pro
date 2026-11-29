import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { mobileApi, saveTokens } from '../../api/client';
import { setUser } from '../../store/authSlice';
import type { AuthResponse } from '../../types';

export function LoginScreen() {
  const [email, setEmail] = useState('driver@deliverypro.dev');
  const [password, setPassword] = useState('Demo@12345!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const dispatch = useDispatch();

  const handleFillDemo = () => {
    setEmail('driver@deliverypro.dev');
    setPassword('Demo@12345!');
    setError('');
  };

  const handleLogin = async () => {
    setError('');
    if (!email.includes('@') || password.length < 6) {
      setError('Please provide a valid email and password.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await mobileApi.post<AuthResponse>('/auth/login', { email, password });
      if (!data.user.roles.includes('DeliveryDriver')) {
        setError('Access denied: this mobile application is reserved for Delivery Drivers.');
        return;
      }
      await saveTokens(data.accessToken, data.refreshToken);
      dispatch(setUser(data.user));
    } catch {
      setError('Login failed. Check driver credentials or server connectivity.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
        {/* Hero Branding Header */}
        <View style={styles.heroSection}>
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>DRIVER FLEET PORTAL</Text>
          </View>
          <Text style={styles.brandTitle}>DeliveryPro</Text>
          <Text style={styles.brandSubtitle}>
            Mobile driver console for route execution, barcode scanning, and proof of delivery.
          </Text>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Driver Sign In</Text>

          {/* Quick Demo Fill Button */}
          <TouchableOpacity style={styles.demoFillBtn} onPress={handleFillDemo} activeOpacity={0.7}>
            <Text style={styles.demoFillText}>⚡ Tap to Fill Demo Driver Account</Text>
          </TouchableOpacity>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>DRIVER EMAIL</Text>
            <TextInput
              style={styles.input}
              placeholder="driver@deliverypro.dev"
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PASSWORD</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••••••"
              placeholderTextColor="#94a3b8"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.loginBtnText}>Sign In to Workstation</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.securityFootnote}>
            Encrypted Keychain storage • Offline sync ready
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { flex: 1, backgroundColor: '#0f172a' },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  heroSection: { alignItems: 'center', marginBottom: 24 },
  badgePill: {
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999,
    backgroundColor: 'rgba(59, 130, 246, 0.15)', marginBottom: 8,
  },
  badgeText: { color: '#60a5fa', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  brandTitle: { fontSize: 32, fontWeight: '800', color: '#f8fafc', letterSpacing: -0.5 },
  brandSubtitle: {
    fontSize: 13, color: '#94a3b8', textAlign: 'center', maxWidth: 300, marginTop: 6, lineHeight: 18,
  },
  formCard: {
    backgroundColor: '#ffffff', borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 16, elevation: 5,
  },
  formTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  demoFillBtn: {
    backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#bbf7d0',
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, marginBottom: 18, alignItems: 'center',
  },
  demoFillText: { color: '#166534', fontSize: 12, fontWeight: '700' },
  inputGroup: { marginBottom: 14 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: '#64748b', letterSpacing: 0.5, marginBottom: 6 },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#0f172a',
  },
  errorBox: {
    backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 8,
    padding: 10, marginBottom: 14,
  },
  errorText: { color: '#b91c1c', fontSize: 12, fontWeight: '600' },
  loginBtn: {
    backgroundColor: '#2563eb', paddingVertical: 15, borderRadius: 12, alignItems: 'center',
    shadowColor: '#2563eb', shadowOpacity: 0.3, shadowRadius: 8, elevation: 3, marginTop: 4,
  },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  securityFootnote: {
    textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 16, fontWeight: '500',
  },
});
