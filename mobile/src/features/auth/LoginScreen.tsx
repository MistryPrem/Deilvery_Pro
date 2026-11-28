import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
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

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const { data } = await mobileApi.post<AuthResponse>('/auth/login', { email, password });
      await saveTokens(data.accessToken, data.refreshToken);
      dispatch(setUser(data.user));
    } catch {
      setError('Login failed. Check credentials or API connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>DeliveryPro Driver</Text>
      <Text style={styles.subtitle}>Sign in to view your assigned deliveries</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f8fafc' },
  title: { fontSize: 28, fontWeight: '700', color: '#0f172a', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 24 },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8,
    padding: 12, marginBottom: 14, fontSize: 16,
  },
  error: { color: '#dc2626', marginBottom: 12, fontSize: 13 },
  button: {
    backgroundColor: '#2563eb', padding: 14, borderRadius: 8, alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
