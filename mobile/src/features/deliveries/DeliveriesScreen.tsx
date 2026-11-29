import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, TextInput, RefreshControl,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { mobileApi } from '../../api/client';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Deliveries'> };

export function DeliveriesScreen({ navigation }: Props) {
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
      case 1: return { label: 'Assigned', bg: '#eff6ff', color: '#1d4ed8' };
      case 2: return { label: 'Accepted', bg: '#eff6ff', color: '#1d4ed8' };
      case 3: return { label: 'At Pickup', bg: '#fef3c7', color: '#b45309' };
      case 4: return { label: 'Picked Up', bg: '#fef3c7', color: '#b45309' };
      case 5: return { label: 'In Transit', bg: '#fef3c7', color: '#b45309' };
      case 6: return { label: 'At Destination', bg: '#fef3c7', color: '#b45309' };
      case 7: return { label: 'Delivered', bg: '#f0fdf4', color: '#15803d' };
      default: return { label: 'Failed/Return', bg: '#fef2f2', color: '#b91c1c' };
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
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by tracking #, order, customer..."
          placeholderTextColor="#94a3b8"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabRow}>
        {[
          { key: 'all', label: 'All' },
          { key: 'pending', label: 'Pending' },
          { key: 'transit', label: 'In Transit' },
          { key: 'delivered', label: 'Completed' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabBtn, filterTab === t.key && styles.tabBtnActive]}
            onPress={() => setFilterTab(t.key as any)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabBtnText, filterTab === t.key && styles.tabBtnTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={{ marginTop: 10, color: '#64748b', fontSize: 13 }}>Loading assigned routes...</Text>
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
              <Text style={styles.emptyTitle}>No Deliveries Found</Text>
              <Text style={styles.emptySub}>No delivery tasks match your active filter.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = getStatusMeta(item.status);
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('DeliveryDetail', { delivery: item })}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.orderNumber}>{item.orderNumber}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
                  </View>
                </View>

                <Text style={styles.trackingNumber}>{item.trackingNumber}</Text>

                <View style={styles.divider} />

                <View style={styles.infoRow}>
                  <Text style={styles.infoIcon}>👤</Text>
                  <Text style={styles.customerName}>{item.customerName}</Text>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.infoIcon}>📍</Text>
                  <Text style={styles.addressText} numberOfLines={2}>
                    {item.deliveryAddress}
                  </Text>
                </View>

                <View style={styles.cardFooter}>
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
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  searchBox: { padding: 14, paddingBottom: 8, backgroundColor: '#ffffff', borderBottomWidth: 1, borderColor: '#e2e8f0' },
  searchInput: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: '#0f172a',
  },
  tabRow: {
    flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#ffffff', gap: 6,
  },
  tabBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f8fafc',
    borderWidth: 1, borderColor: '#e2e8f0',
  },
  tabBtnActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  tabBtnText: { fontSize: 12, fontWeight: '600', color: '#64748b' },
  tabBtnTextActive: { color: '#ffffff', fontWeight: '700' },
  list: { flex: 1, padding: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  emptySub: { fontSize: 13, color: '#64748b', marginTop: 4 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  orderNumber: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '800' },
  trackingNumber: { fontSize: 12, fontFamily: 'monospace', color: '#64748b', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  infoIcon: { fontSize: 13, marginRight: 8, marginTop: 1 },
  customerName: { fontSize: 14, fontWeight: '700', color: '#0f172a', flex: 1 },
  addressText: { fontSize: 13, color: '#475569', flex: 1, lineHeight: 18 },
  cardFooter: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f8fafc', alignItems: 'flex-end' },
  actionHint: { fontSize: 12, fontWeight: '600', color: '#2563eb' },
});
