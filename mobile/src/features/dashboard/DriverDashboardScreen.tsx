import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import NetInfo from '@react-native-community/netinfo';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { clearTokens, mobileApi } from '../../api/client';
import { flushOfflineQueue, getPendingQueueCount } from '../../database/offlineQueue';
import { signOut } from '../../store/authSlice';
import type { RootState } from '../../store';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'> };

export function DriverDashboardScreen({ navigation }: Props) {
  const user = useSelector((s: RootState) => s.auth.user);
  const dispatch = useDispatch();

  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadDeliveries = () => {
    mobileApi.get<{ items: DeliveryDto[] }>('/deliveries', { params: { page: 1, pageSize: 20 } })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => {});
  };

  useEffect(() => {
    loadDeliveries();

    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected);
      setIsOnline(online);
      if (online && getPendingQueueCount() > 0) {
        void handleManualSync();
      }
    });

    setPendingSync(getPendingQueueCount());
    return () => unsub();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPendingSync(getPendingQueueCount());
    loadDeliveries();
    setRefreshing(false);
  };

  const handleManualSync = async () => {
    if (getPendingQueueCount() === 0) {
      Alert.alert('Queue Empty', 'All delivery milestone updates are synced with the server.');
      return;
    }
    setSyncing(true);
    const result = await flushOfflineQueue();
    setSyncing(false);
    setPendingSync(getPendingQueueCount());
    loadDeliveries();
    Alert.alert('Sync Result', `Successfully synchronized ${result.synced} events to backend.`);
  };

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to exit your driver workstation?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await clearTokens();
          dispatch(signOut());
        },
      },
    ]);
  };

  const pendingCount = deliveries.filter((d) => d.status === 1 || d.status === 2).length;
  const inTransitCount = deliveries.filter((d) => d.status >= 3 && d.status <= 6).length;
  const completedCount = deliveries.filter((d) => d.status === 7).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header Profile Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.roleLabel}>ACTIVE DRIVER</Text>
            <Text style={styles.driverName}>{user?.fullName || 'Driver'}</Text>
          </View>
          <View style={[styles.networkBadge, isOnline ? styles.badgeOnline : styles.badgeOffline]}>
            <View style={[styles.dot, isOnline ? styles.dotOnline : styles.dotOffline]} />
            <Text style={[styles.networkText, isOnline ? styles.textOnline : styles.textOffline]}>
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        {/* Sync Status Banner */}
        <View style={styles.syncBanner}>
          <Text style={styles.syncBannerText}>
            Offline Sync Queue: <Text style={{ fontWeight: '700' }}>{pendingSync} pending events</Text>
          </Text>
          {pendingSync > 0 && (
            <TouchableOpacity style={styles.syncNowBtn} onPress={handleManualSync} disabled={syncing}>
              <Text style={styles.syncNowText}>{syncing ? 'Syncing...' : 'Sync Now'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* KPI Stats Grid */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{pendingCount}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={[styles.statCard, { borderColor: '#bfdbfe' }]}>
          <Text style={[styles.statNumber, { color: '#2563eb' }]}>{inTransitCount}</Text>
          <Text style={styles.statLabel}>In Transit</Text>
        </View>
        <View style={[styles.statCard, { borderColor: '#bbf7d0' }]}>
          <Text style={[styles.statNumber, { color: '#16a34a' }]}>{completedCount}</Text>
          <Text style={styles.statLabel}>Delivered</Text>
        </View>
      </View>

      {/* Action Tiles */}
      <Text style={styles.sectionTitle}>WORKSTATION ACTIONS</Text>

      <TouchableOpacity
        style={styles.actionCard}
        onPress={() => navigation.navigate('Deliveries')}
        activeOpacity={0.7}
      >
        <View style={styles.actionIconBox}>
          <Text style={{ fontSize: 20 }}>📦</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>My Assigned Deliveries</Text>
          <Text style={styles.actionSub}>View route addresses, customer info, and package details</Text>
        </View>
        <Text style={styles.arrowIcon}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.actionCard}
        onPress={() => {
          Alert.alert(
            'Barcode Scanner Simulation',
            'Point camera at parcel QR/Barcode (e.g. PKG-DP-100001-A). Barcode scanner component is active.',
            [{ text: 'Simulate Verified Scan', onPress: () => Alert.alert('Barcode Verified', 'Package PKG-DP-100001-A scanned successfully!') }]
          );
        }}
        activeOpacity={0.7}
      >
        <View style={[styles.actionIconBox, { backgroundColor: '#fef3c7' }]}>
          <Text style={{ fontSize: 20 }}>📷</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.actionTitle}>Scan Package Barcode</Text>
          <Text style={styles.actionSub}>Verify package pickup or destination arrival</Text>
        </View>
        <Text style={styles.arrowIcon}>›</Text>
      </TouchableOpacity>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Text style={styles.signOutText}>Sign Out of Workstation</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: '#0f172a', borderRadius: 16, padding: 20, marginBottom: 16,
    shadowColor: '#0f172a', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  roleLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 2 },
  driverName: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
  networkBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeOnline: { backgroundColor: 'rgba(22, 163, 74, 0.2)' },
  badgeOffline: { backgroundColor: 'rgba(220, 38, 38, 0.2)' },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  dotOnline: { backgroundColor: '#4ade80' },
  dotOffline: { backgroundColor: '#f87171' },
  networkText: { fontSize: 11, fontWeight: '800' },
  textOnline: { color: '#4ade80' },
  textOffline: { color: '#f87171' },
  syncBanner: {
    marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  syncBannerText: { fontSize: 12, color: '#cbd5e1' },
  syncNowBtn: { backgroundColor: '#2563eb', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  syncNowText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center',
  },
  statNumber: { fontSize: 24, fontWeight: '800', color: '#0f172a' },
  statLabel: { fontSize: 12, fontWeight: '600', color: '#64748b', marginTop: 2 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: '#64748b', letterSpacing: 0.8, marginBottom: 10 },
  actionCard: {
    backgroundColor: '#ffffff', borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#e2e8f0', flexDirection: 'row', alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  actionIconBox: {
    width: 44, height: 44, borderRadius: 10, backgroundColor: '#eff6ff',
    alignItems: 'center', justifyContent: 'center',
  },
  actionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginBottom: 2 },
  actionSub: { fontSize: 12, color: '#64748b', lineHeight: 16 },
  arrowIcon: { fontSize: 24, color: '#cbd5e1', fontWeight: '300' },
  signOutBtn: {
    marginTop: 20, padding: 14, borderRadius: 12, backgroundColor: '#ffffff',
    borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center',
  },
  signOutText: { color: '#dc2626', fontWeight: '700', fontSize: 14 },
});
