import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import NetInfo from '@react-native-community/netinfo';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { clearTokens } from '../../api/client';
import { flushOfflineQueue, getPendingQueueCount } from '../../database/offlineQueue';
import { signOut } from '../../store/authSlice';
import type { RootState } from '../../store';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'> };

export function DriverDashboardScreen({ navigation }: Props) {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected);
      setIsOnline(online);
      if (online && getPendingQueueCount() > 0) {
        void flushOfflineQueue().then(() => setPendingSync(getPendingQueueCount()));
      }
    });
    setPendingSync(getPendingQueueCount());
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await clearTokens();
    dispatch(signOut());
  };

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Hello, {user?.fullName || 'Driver'}</Text>
      <View style={styles.statusRow}>
        <Text style={[styles.badge, isOnline ? styles.online : styles.offline]}>
          {isOnline ? 'Online' : 'Offline Mode'}
        </Text>
        <Text style={styles.syncText}>Pending Sync: {pendingSync}</Text>
      </View>

      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('Deliveries')}>
        <Text style={styles.cardTitle}>My Assigned Deliveries</Text>
        <Text style={styles.cardSub}>View routes, scan packages, and submit Proof of Delivery</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8fafc' },
  greeting: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 10 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, fontSize: 12, fontWeight: '600', overflow: 'hidden' },
  online: { backgroundColor: '#dcfce7', color: '#166534' },
  offline: { backgroundColor: '#fee2e2', color: '#991b1b' },
  syncText: { fontSize: 13, color: '#475569' },
  card: { backgroundColor: '#fff', padding: 18, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: '#2563eb', marginBottom: 4 },
  cardSub: { fontSize: 13, color: '#64748b' },
  logoutBtn: { marginTop: 'auto', padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center' },
  logoutText: { color: '#334155', fontWeight: '600' },
});
