import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { mobileApi } from '../../api/client';
import type { DeliveryDto } from '../../types';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { navigation: NativeStackNavigationProp<RootStackParamList, 'Deliveries'> };

export function DeliveriesScreen({ navigation }: Props) {
  const [deliveries, setDeliveries] = useState<DeliveryDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mobileApi.get<{ items: DeliveryDto[] }>('/deliveries', { params: { page: 1, pageSize: 25 } })
      .then((res) => setDeliveries(res.data.items))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#2563eb" /></View>;
  }

  return (
    <FlatList
      style={styles.list}
      data={deliveries}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={<Text style={styles.empty}>No assigned deliveries found.</Text>}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('DeliveryDetail', { delivery: item })}>
          <Text style={styles.orderNum}>{item.orderNumber} • {item.trackingNumber}</Text>
          <Text style={styles.customer}>{item.customerName}</Text>
          <Text style={styles.address}>{item.deliveryAddress}</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { flex: 1, padding: 16, backgroundColor: '#f8fafc' },
  empty: { textAlign: 'center', marginTop: 40, color: '#64748b' },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  orderNum: { fontSize: 14, fontWeight: '700', color: '#2563eb', marginBottom: 4 },
  customer: { fontSize: 16, fontWeight: '600', color: '#0f172a', marginBottom: 2 },
  address: { fontSize: 13, color: '#475569' },
});
