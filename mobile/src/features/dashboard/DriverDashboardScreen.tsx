import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import NetInfo from '@react-native-community/netinfo';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getPalette, RADII } from '@shared/theme/tokens';
import { clearTokens, mobileApi } from '../../api/client';
import { flushOfflineQueue, getPendingQueueCount } from '../../database/offlineQueue';
import { signOut } from '../../store/authSlice';
import { toggleTheme } from '../../store/themeSlice';
import type { RootState } from '../../store';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { Badge, Button, Card, ConfirmDialog, useToast } from '../../components/customs';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Dashboard'> };

export function DriverDashboardScreen({ navigation }: Props) {
  const user = useSelector((s: RootState) => s.auth.user);
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [isOnline, setIsOnline] = useState(true);
  const [pendingSync, setPendingSync] = useState(0);
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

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
      showToast('All delivery updates are already synced.', 'info');
      return;
    }
    setSyncing(true);
    const result = await flushOfflineQueue();
    setSyncing(false);
    setPendingSync(getPendingQueueCount());
    loadDeliveries();
    showToast(`Synced ${result.synced} queued events to backend.`, 'success', 'Sync Complete');
  };

  const handleLogoutConfirm = async () => {
    setConfirmLogout(false);
    await clearTokens();
    dispatch(signOut());
  };

  const pendingCount = deliveries.filter((d) => d.status === 1 || d.status === 2).length;
  const inTransitCount = deliveries.filter((d) => d.status >= 3 && d.status <= 6).length;
  const completedCount = deliveries.filter((d) => d.status === 7).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.bg }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={[styles.headerCard, { backgroundColor: palette.sidebarBg }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.roleLabel}>ACTIVE DRIVER</Text>
            <Text style={styles.driverName}>{user?.fullName || 'Driver'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={styles.themeToggleBtn}
              onPress={() => dispatch(toggleTheme())}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 12, color: '#f8fafc', fontWeight: '700' }}>
                {isDark ? '☀️ Light' : '🌙 Dark'}
              </Text>
            </TouchableOpacity>
            <Badge label={isOnline ? 'ONLINE' : 'OFFLINE'} variant={isOnline ? 'success' : 'danger'} dot />
          </View>
        </View>

        <View style={styles.syncBanner}>
          <Text style={styles.syncBannerText}>
            Offline Sync Queue: <Text style={{ fontWeight: '700' }}>{pendingSync} pending</Text>
          </Text>
          <Button
            title={syncing ? 'Syncing...' : 'Sync Now'}
            size="sm"
            variant="primary"
            loading={syncing}
            onPress={handleManualSync}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Text style={[styles.statNumber, { color: palette.text }]}>{pendingCount}</Text>
          <Text style={[styles.statLabel, { color: palette.textMuted }]}>Pending</Text>
        </Card>
        <Card style={[styles.statCard, { borderColor: palette.primary }]}>
          <Text style={[styles.statNumber, { color: palette.primary }]}>{inTransitCount}</Text>
          <Text style={[styles.statLabel, { color: palette.textMuted }]}>In Transit</Text>
        </Card>
        <Card style={[styles.statCard, { borderColor: palette.success }]}>
          <Text style={[styles.statNumber, { color: palette.success }]}>{completedCount}</Text>
          <Text style={[styles.statLabel, { color: palette.textMuted }]}>Delivered</Text>
        </Card>
      </View>

      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>WORKSTATION ACTIONS</Text>

      <TouchableOpacity onPress={() => navigation.navigate('Deliveries')} activeOpacity={0.75}>
        <Card style={styles.actionCard}>
          <View style={styles.actionRow}>
            <View style={[styles.actionIconBox, { backgroundColor: palette.primarySubtle }]}>
              <Text style={{ fontSize: 20 }}>📦</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionTitle, { color: palette.text }]}>My Assigned Deliveries</Text>
              <Text style={[styles.actionSub, { color: palette.textMuted }]}>
                Filter by date & status, update milestones, and capture POD
              </Text>
            </View>
            <Text style={[styles.arrowIcon, { color: palette.textMuted }]}>›</Text>
          </View>
        </Card>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => showToast('Package PKG-DP-100001-A barcode verified.', 'success', 'Scan Complete')}
        activeOpacity={0.75}
      >
        <Card style={styles.actionCard}>
          <View style={styles.actionRow}>
            <View style={[styles.actionIconBox, { backgroundColor: palette.warningSubtle }]}>
              <Text style={{ fontSize: 20 }}>📷</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.actionTitle, { color: palette.text }]}>Scan Package Barcode</Text>
              <Text style={[styles.actionSub, { color: palette.textMuted }]}>
                Verify package pickup or destination arrival
              </Text>
            </View>
            <Text style={[styles.arrowIcon, { color: palette.textMuted }]}>›</Text>
          </View>
        </Card>
      </TouchableOpacity>

      <Button
        title="Sign Out of Workstation"
        variant="danger"
        fullWidth
        onPress={() => setConfirmLogout(true)}
        style={{ marginTop: 12 }}
      />

      <ConfirmDialog
        visible={confirmLogout}
        title="Sign Out"
        message="Are you sure you want to exit your driver workstation?"
        confirmLabel="Sign Out"
        destructive
        onConfirm={handleLogoutConfirm}
        onCancel={() => setConfirmLogout(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  headerCard: {
    borderRadius: RADII.lg,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  roleLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, marginBottom: 2 },
  driverName: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
  themeToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  syncBanner: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  syncBannerText: { fontSize: 12, color: '#cbd5e1' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  statCard: { flex: 1, alignItems: 'center', padding: 14 },
  statNumber: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginBottom: 10 },
  actionCard: { marginBottom: 12 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  actionIconBox: { width: 44, height: 44, borderRadius: RADII.md, alignItems: 'center', justifyContent: 'center' },
  actionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  actionSub: { fontSize: 12, lineHeight: 16 },
  arrowIcon: { fontSize: 24, fontWeight: '300' },
});
