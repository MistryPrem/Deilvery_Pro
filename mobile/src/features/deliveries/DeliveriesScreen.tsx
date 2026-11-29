import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, RefreshControl,
} from 'react-native';
import { useSelector } from 'react-redux';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { mobileApi } from '../../api/client';
import { getTheme } from '../../theme/colors';
import type { RootState } from '../../store';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Deliveries'> };

export function DeliveriesScreen({ navigation }: Props) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const colors = getTheme(isDark);

  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'transit' | 'delivered'>('all');

  const fetchDeliveries = () => {
    mobileApi.get<{ items: DeliveryDto[] }>('/deliveries', { params: { page: 1, pageSize: 50 } })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => {})
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDeliveries();
  };

  const getStatusMeta = (status: number) => {
    switch (status) {
      case 1: return { label: 'Assigned', bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' };
      case 2: return { label: 'Accepted', bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' };
      case 3: return { label: 'At Pickup', bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' };
      case 4: return { label: 'Picked Up', bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' };
      case 5: return { label: 'In Transit', bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' };
      case 6: return { label: 'At Destination', bg: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' };
      case 7: return { label: 'Delivered', bg: 'rgba(34, 197, 94, 0.15)', color: '#22c55e' };
      default: return { label: 'Failed/Return', bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' };
    }
  };

  const filtered = deliveries.filter((item) => {
    const query = search.toLowerCase();
    const matchSearch =
      item.orderNumber.toLowerCase().includes(query) ||
      item.trackingNumber.toLowerCase().includes(query) ||
      item.customerName.toLowerCase().includes(query) ||
      item.deliveryAddress.toLowerCase().includes(query);

    if (!matchSearch) return false;

    if (filterTab === 'pending') return item.status === 1 || item.status === 2;
    if (filterTab === 'transit') return item.status >= 3 && item.status <= 6;
    if (filterTab === 'delivered') return item.status === 7;
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Input */}
      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
          placeholder="Search by tracking #, order, customer..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Filter Tabs */}
      <View style={[styles.tabRow, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {[
          { key: 'all', label: 'All' },
          { key: 'pending', label: 'Pending' },
          { key: 'transit', label: 'In Transit' },
          { key: 'delivered', label: 'Completed' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[
              styles.tabBtn,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
              filterTab === t.key && styles.tabBtnActive,
            ]}
            onPress={() => setFilterTab(t.key as any)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabBtnText, { color: colors.textMuted }, filterTab === t.key && styles.tabBtnTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={{ marginTop: 10, color: colors.textMuted, fontSize: 13 }}>Loading assigned routes...</Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={{ fontSize: 36, marginBottom: 8 }}>📭</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Deliveries Found</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>No delivery tasks match your active filter.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = getStatusMeta(item.status);
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => navigation.navigate('DeliveryDetail', { delivery: item })}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.orderNumber, { color: colors.text }]}>{item.orderNumber}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>

                <Text style={[styles.trackingNumber, { color: colors.textMuted }]}>{item.trackingNumber}</Text>

                <View style={[styles.divider, { backgroundColor: colors.divider }]} />

                <View style={styles.infoRow}>
                  <Text style={styles.infoIcon}>👤</Text>
                  <Text style={[styles.customerName, { color: colors.text }]}>{item.customerName}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoIcon}>📍</Text>
                  <Text style={[styles.addressText, { color: colors.textMuted }]} numberOfLines={2}>
                    {item.deliveryAddress}
                  </Text>
                </View>

                <View style={[styles.cardFooter, { borderTopColor: colors.divider }]}>
                  <Text style={styles.actionHint}>Tap to view milestone details ›</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchBox: { padding: 14, paddingBottom: 8, borderBottomWidth: 1 },
  searchInput: {
    borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14,
  },
  tabRow: {
    flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, gap: 6,
  },
  tabBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1,
  },
  tabBtnActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  tabBtnText: { fontSize: 12, fontWeight: '600' },
  tabBtnTextActive: { color: '#ffffff', fontWeight: '700' },
  list: { flex: 1, padding: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, marginTop: 4 },
  card: {
    borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  orderNumber: { fontSize: 16, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '800' },
  trackingNumber: { fontSize: 12, fontFamily: 'monospace', marginBottom: 10 },
  divider: { height: 1, marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  infoIcon: { fontSize: 13, marginRight: 8, marginTop: 1 },
  customerName: { fontSize: 14, fontWeight: '700', flex: 1 },
  addressText: { fontSize: 13, flex: 1, lineHeight: 18 },
  cardFooter: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, alignItems: 'flex-end' },
  actionHint: { fontSize: 12, fontWeight: '600', color: '#3b82f6' },
});
