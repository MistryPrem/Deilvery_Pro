import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSelector } from 'react-redux';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getPalette } from '@shared/theme/tokens';
import { isSameDay, parseIsoDate } from '@shared/utils/dateUtils';
import { mobileApi } from '../../api/client';
import type { RootState } from '../../store';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { Badge, Button, Card, DatePicker, EmptyState, Skeleton, TextField } from '../../components/customs';
import type { BadgeVariant } from '@shared/components/customs/types';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Deliveries'> };

export function DeliveriesScreen({ navigation }: Props) {
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);

  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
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

  const getStatusMeta = (status: number): { label: string; variant: BadgeVariant } => {
    switch (status) {
      case 1: return { label: 'Assigned', variant: 'info' };
      case 2: return { label: 'Accepted', variant: 'info' };
      case 3: return { label: 'At Pickup', variant: 'warning' };
      case 4: return { label: 'Picked Up', variant: 'warning' };
      case 5: return { label: 'In Transit', variant: 'warning' };
      case 6: return { label: 'At Destination', variant: 'warning' };
      case 7: return { label: 'Delivered', variant: 'success' };
      default: return { label: 'Failed/Return', variant: 'danger' };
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
    if (selectedDate && !isSameDay(parseIsoDate(item.scheduledDateUtc), selectedDate)) return false;
    if (filterTab === 'pending') return item.status === 1 || item.status === 2;
    if (filterTab === 'transit') return item.status >= 3 && item.status <= 6;
    if (filterTab === 'delivered') return item.status === 7;
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={[styles.filtersPanel, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <TextField
          value={search}
          onChangeText={setSearch}
          placeholder="Search tracking #, order, customer..."
          clearable
        />

        <DatePicker
          value={selectedDate}
          onChange={setSelectedDate}
          placeholder="Filter by scheduled date"
          clearable
        />

        <View style={styles.tabRow}>
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'transit', label: 'In Transit' },
            { key: 'delivered', label: 'Completed' },
          ].map((t) => (
            <Button
              key={t.key}
              title={t.label}
              size="sm"
              variant={filterTab === t.key ? 'primary' : 'secondary'}
              onPress={() => setFilterTab(t.key as 'all' | 'pending' | 'transit' | 'delivered')}
            />
          ))}
        </View>
      </View>

      {loading ? (
        <View style={{ padding: 16 }}>
          <Skeleton rows={6} />
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <EmptyState
              title="No Deliveries Found"
              description="No assigned deliveries match your active search or date filter."
              action={
                (search || selectedDate || filterTab !== 'all') ? (
                  <Button
                    title="Reset Filters"
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      setSearch('');
                      setSelectedDate(null);
                      setFilterTab('all');
                    }}
                  />
                ) : undefined
              }
            />
          }
          renderItem={({ item }) => {
            const meta = getStatusMeta(item.status);
            return (
              <TouchableOpacity
                onPress={() => navigation.navigate('DeliveryDetail', { delivery: item })}
                activeOpacity={0.8}
              >
                <Card>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.orderNumber, { color: palette.text }]}>{item.orderNumber}</Text>
                    <Badge label={meta.label} variant={meta.variant} dot />
                  </View>

                  <Text style={[styles.trackingNumber, { color: palette.textMuted }]}>{item.trackingNumber}</Text>

                  <View style={[styles.divider, { backgroundColor: palette.border }]} />

                  <View style={styles.infoRow}>
                    <Text style={styles.infoIcon}>👤</Text>
                    <Text style={[styles.customerName, { color: palette.text }]}>{item.customerName}</Text>
                  </View>

                  <View style={styles.infoRow}>
                    <Text style={styles.infoIcon}>📍</Text>
                    <Text style={[styles.addressText, { color: palette.textMuted }]} numberOfLines={2}>
                      {item.deliveryAddress}
                    </Text>
                  </View>

                  <View style={[styles.cardFooter, { borderTopColor: palette.border }]}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: palette.primary }}>
                      Tap to view milestone details ›
                    </Text>
                  </View>
                </Card>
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
  filtersPanel: { padding: 14, paddingBottom: 10, borderBottomWidth: 1 },
  tabRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  list: { flex: 1, padding: 14 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  orderNumber: { fontSize: 16, fontWeight: '800' },
  trackingNumber: { fontSize: 12, fontFamily: 'monospace', marginBottom: 10 },
  divider: { height: 1, marginBottom: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  infoIcon: { fontSize: 13, marginRight: 8, marginTop: 1 },
  customerName: { fontSize: 14, fontWeight: '700', flex: 1 },
  addressText: { fontSize: 13, flex: 1, lineHeight: 18 },
  cardFooter: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, alignItems: 'flex-end' },
});
