import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { mobileApi } from '../../api/client';
import { enqueueStatusUpdate } from '../../database/offlineQueue';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { route: RouteProp<RootStackParamList, 'DeliveryDetail'> };

export function DeliveryDetailScreen({ route }: Props) {
  const { delivery } = route.params;
  const [status, setStatus] = useState(delivery.status);

  const updateStatus = async (nextStatus: number, label: string) => {
    const idempotencyKey = `${delivery.id}-${nextStatus}-${Date.now()}`;
    try {
      await mobileApi.patch(`/deliveries/${delivery.id}/status`, { status: nextStatus, idempotencyKey });
      setStatus(nextStatus);
      Alert.alert('Updated', `Delivery marked as ${label}`);
    } catch {
      enqueueStatusUpdate({
        id: idempotencyKey,
        deliveryId: delivery.id,
        status: nextStatus,
        idempotencyKey,
        createdAtUtc: new Date().toISOString(),
      });
      Alert.alert('Queued Offline', `Network unavailable. "${label}" queued for sync.`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{delivery.orderNumber}</Text>
      <Text style={styles.meta}>Tracking: {delivery.trackingNumber}</Text>
      <Text style={styles.meta}>Customer: {delivery.customerName}</Text>
      <Text style={styles.meta}>Pickup: {delivery.pickupAddress}</Text>
      <Text style={styles.meta}>Dropoff: {delivery.deliveryAddress}</Text>
      <Text style={styles.status}>Current Status Code: {status}</Text>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.btn} onPress={() => updateStatus(2, 'Accepted')}>
          <Text style={styles.btnText}>Accept</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => updateStatus(4, 'Picked Up')}>
          <Text style={styles.btnText}>Picked Up</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => updateStatus(5, 'In Transit')}>
          <Text style={styles.btnText}>In Transit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnSuccess]} onPress={() => updateStatus(7, 'Delivered')}>
          <Text style={styles.btnText}>Complete Delivery</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f8fafc' },
  title: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  meta: { fontSize: 14, color: '#334155', marginBottom: 6 },
  status: { fontSize: 15, fontWeight: '700', color: '#2563eb', marginVertical: 14 },
  actions: { gap: 10 },
  btn: { backgroundColor: '#2563eb', padding: 14, borderRadius: 8, alignItems: 'center' },
  btnSuccess: { backgroundColor: '#16a34a' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
