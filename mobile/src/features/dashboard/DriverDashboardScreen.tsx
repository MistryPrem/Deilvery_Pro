import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import NetInfo from '@react-native-community/netinfo';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { clearTokens, mobileApi } from '../../api/client';
import { flushOfflineQueue, getPendingQueueCount } from '../../database/offlineQueue';
import { signOut } from '../../store/authSlice';
import { toggleTheme } from '../../store/themeSlice';
import { getTheme } from '../../theme/colors';
import type { RootState } from '../../store';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'> };

export function DriverDashboardScreen({ navigation }: Props) {
  const user = useSelector((s: RootState) => s.auth.user);
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const colors = getTheme(isDark);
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
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header Profile Card */}
      <View style={[styles.headerCard, { backgroundColor: colors.cardHeader }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.roleLabel}>ACTIVE DRIVER</Text>
            <Text style={styles.driverName}>{user?.fullName || 'Driver'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* Dark Mode Button */}
            <TouchableOpacity
              style={styles.themeToggleBtn}
              onPress={() => dispatch(toggleTheme())}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 13 }}>{isDark ? '☀️ Light' : '🌙 Dark'}</Text>
            </TouchableOpacity>

            <View style={[styles.networkBadge, isOnline ? styles.badgeOnline : styles.badgeOffline]}>
              <View style={[styles.dot, isOnline ? styles.dotOnline : styles.dotOffline]} />
              <Text style={[styles.networkText, isOnline ? styles.textOnline : styles.textOffline]}>
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </Text>
            </View>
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
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statNumber, { color: colors.text }]}>{pendingCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Pending</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: '#3b82f6' }]}>
          <Text style={[styles.statNumber, { color: '#3b82f6' }]}>{inTransitCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>In Transit</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: '#22c55e' }]}>
          <Text style={[styles.statNumber, { color: '#22c55e' }]}>{completedCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Delivered</Text>
        </View>
      </View>

      {/* Action Tiles */}
      <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>WORKSTATION ACTIONS</Text>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => navigation.navigate('Deliveries')}
        activeOpacity={0.7}
      >
        <View style={[styles.actionIconBox, { backgroundColor: colors.primaryLight }]}>
          <Text style={{ fontSize: 20 }}>📦</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.actionTitle, { color: colors.text }]}>My Assigned Deliveries</Text>
          <Text style={[styles.actionSub, { color: colors.textMuted }]}>View route addresses, customer info, and package details</Text>
        </View>
        <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>›</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => {
          Alert.alert(
            'Barcode Scanner Simulation',
            'Point camera at parcel QR/Barcode (e.g. PKG-DP-100001-A). Barcode scanner component is active.',
            [{ text: 'Simulate Verified Scan', onPress: () => Alert.alert('Barcode Verified', 'Package PKG-DP-100001-A scanned successfully!') }]
          );
        }}
        activeOpacity={0.7}
      >
        <View style={[styles.actionIconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
          <Text style={{ fontSize: 20 }}>📷</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.actionTitle, { color: colors.text }]}>Scan Package Barcode</Text>
          <Text style={[styles.actionSub, { color: colors.textMuted }]}>Verify package pickup or destination arrival</Text>
        </View>
        <Text style={[styles.arrowIcon, { color: colors.textMuted }]}>›</Text>
      </TouchableOpacity>

      {/* Sign out */}
      <TouchableOpacity
        style={[styles.signOutBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Text style={styles.signOutText}>Sign Out of Workstation</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  headerCard: {
    borderRadius: 16, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10, elevation: 4,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  roleLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 2 },
  driverName: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
  themeToggleBtn: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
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
    flex: 1, borderRadius: 12, padding: 14,
    borderWidth: 1, alignItems: 'center',
  },
  statNumber: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginBottom: 10 },
  actionCard: {
    borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  actionIconBox: {
    width: 44, height: 44, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  actionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  actionSub: { fontSize: 12, lineHeight: 16 },
  arrowIcon: { fontSize: 24, fontWeight: '300' },
  signOutBtn: {
    marginTop: 20, padding: 14, borderRadius: 12,
    borderWidth: 1, alignItems: 'center',
  },
  signOutText: { color: '#ef4444', fontWeight: '700', fontSize: 14 },
});
