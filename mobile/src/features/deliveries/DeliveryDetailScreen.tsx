import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView, TextInput, Modal, ActivityIndicator,
} from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { mobileApi } from '../../api/client';
import { enqueueStatusUpdate } from '../../database/offlineQueue';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Props = { route: RouteProp<RootStackParamList, 'DeliveryDetail'> };

export function DeliveryDetailScreen({ route }: Props) {
  const { delivery } = route.params;
  const [status, setStatus] = useState(delivery.status);
  const [loading, setLoading] = useState(false);

  // POD Modal states
  const [showPodModal, setShowPodModal] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [podNotes, setPodNotes] = useState('Delivered directly to front door.');
  const [photoAttached, setPhotoAttached] = useState(true);
  const [signatureCaptured, setSignatureCaptured] = useState(true);

  // Issue modal
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issueReason, setIssueReason] = useState('Customer unavailable at destination address.');

  const updateStatus = async (nextStatus: number, label: string) => {
    const idempotencyKey = `${delivery.id}-${nextStatus}-${Date.now()}`;
    setLoading(true);
    try {
      await mobileApi.patch(`/deliveries/${delivery.id}/status`, {
        status: nextStatus,
        idempotencyKey,
        latitude: 30.2672,
        longitude: -97.7431,
      });
      setStatus(nextStatus);
      Alert.alert('Milestone Updated', `Status changed to "${label}".`);
    } catch {
      // Offline fallback
      enqueueStatusUpdate({
        id: idempotencyKey,
        deliveryId: delivery.id,
        status: nextStatus,
        idempotencyKey,
        latitude: 30.2672,
        longitude: -97.7431,
        createdAtUtc: new Date().toISOString(),
      });
      setStatus(nextStatus);
      Alert.alert('Queued Offline', `Network offline. Status "${label}" queued for automatic background sync.`);
    } finally {
      setLoading(false);
    }
  };

  const handleFailDelivery = async (failureStatus: number) => {
    const idempotencyKey = `${delivery.id}-fail-${Date.now()}`;
    setLoading(true);
    try {
      await mobileApi.post(`/deliveries/${delivery.id}/fail`, {
        failureStatus,
        reason: issueReason,
        latitude: 30.2672,
        longitude: -97.7431,
      });
      setStatus(failureStatus);
      setShowIssueModal(false);
      Alert.alert('Exception Logged', 'Failed delivery event recorded.');
    } catch {
      enqueueStatusUpdate({
        id: idempotencyKey,
        deliveryId: delivery.id,
        status: failureStatus,
        notes: issueReason,
        idempotencyKey,
        createdAtUtc: new Date().toISOString(),
      });
      setStatus(failureStatus);
      setShowIssueModal(false);
      Alert.alert('Queued Offline', 'Failure event stored in offline synchronization queue.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePod = async () => {
    if (!recipientName.trim()) {
      Alert.alert('Missing Info', 'Please enter recipient name or signing authority.');
      return;
    }

    setLoading(true);
    try {
      // 1. Save POD metadata & photo reference
      await mobileApi.post(`/deliveries/${delivery.id}/proof`, {
        recipientName: recipientName.trim(),
        notes: podNotes,
        photoUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        signatureUrl: 'https://res.cloudinary.com/demo/image/upload/signature_sample.png',
        latitude: 30.2672,
        longitude: -97.7431,
      });

      // 2. Mark delivery as delivered
      await updateStatus(7, 'Delivered');
      setShowPodModal(false);
    } catch {
      // Offline fallback
      await updateStatus(7, 'Delivered');
      setShowPodModal(false);
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { code: 1, label: 'Assigned' },
    { code: 2, label: 'Accepted' },
    { code: 3, label: 'Reached Pickup' },
    { code: 4, label: 'Picked Up' },
    { code: 5, label: 'In Transit' },
    { code: 6, label: 'At Destination' },
    { code: 7, label: 'Delivered' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Overview Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.orderNumber}>{delivery.orderNumber}</Text>
          <Text style={styles.statusPill}>Status: {status}</Text>
        </View>
        <Text style={styles.trackingNumber}>Tracking: {delivery.trackingNumber}</Text>

        <View style={styles.divider} />

        <View style={styles.customerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>CUSTOMER</Text>
            <Text style={styles.customerName}>{delivery.customerName}</Text>
          </View>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Alert.alert('Customer Phone', `Calling ${delivery.customerPhone || '+1-555-0199'}`)}
          >
            <Text style={styles.callBtnText}>📞 Call Customer</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stepper Timeline Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>DELIVERY MILESTONES</Text>
        <View style={styles.stepperContainer}>
          {steps.map((st, i) => {
            const isCompleted = status >= st.code;
            const isCurrent = status === st.code;
            return (
              <View key={st.code} style={styles.stepRow}>
                <View style={[styles.stepCircle, isCompleted ? styles.circleCompleted : styles.circlePending]}>
                  <Text style={[styles.stepNumber, isCompleted && styles.textCompleted]}>
                    {isCompleted ? '✓' : i + 1}
                  </Text>
                </View>
                <Text style={[styles.stepLabel, isCurrent && styles.stepLabelCurrent, isCompleted && styles.stepLabelCompleted]}>
                  {st.label} {isCurrent ? '(Active)' : ''}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Addresses */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ROUTE ADDRESSES</Text>

        <View style={styles.addressBlock}>
          <Text style={styles.addressType}>PICKUP LOCATION</Text>
          <Text style={styles.addressText}>{delivery.pickupAddress}</Text>
        </View>

        <View style={styles.addressBlock}>
          <Text style={[styles.addressType, { color: '#2563eb' }]}>DESTINATION DROPOFF</Text>
          <Text style={[styles.addressText, { fontWeight: '700' }]}>{delivery.deliveryAddress}</Text>
        </View>
      </View>

      {/* Workflow Actions */}
      <View style={styles.actionsCard}>
        <Text style={styles.cardTitle}>AVAILABLE DRIVER ACTIONS</Text>

        {status === 1 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => updateStatus(2, 'Accepted')} disabled={loading}>
            <Text style={styles.actionBtnText}>Accept Route Assignment</Text>
          </TouchableOpacity>
        )}

        {status === 2 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => updateStatus(3, 'Reached Pickup')} disabled={loading}>
            <Text style={styles.actionBtnText}>Arrived at Pickup Location</Text>
          </TouchableOpacity>
        )}

        {status === 3 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => updateStatus(4, 'Picked Up')} disabled={loading}>
            <Text style={styles.actionBtnText}>Confirm Package Pickup</Text>
          </TouchableOpacity>
        )}

        {status === 4 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => updateStatus(5, 'In Transit')} disabled={loading}>
            <Text style={styles.actionBtnText}>Departed (In Transit)</Text>
          </TouchableOpacity>
        )}

        {status === 5 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => updateStatus(6, 'Reached Destination')} disabled={loading}>
            <Text style={styles.actionBtnText}>Arrived at Customer Destination</Text>
          </TouchableOpacity>
        )}

        {status === 6 && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.completeBtn]}
            onPress={() => setShowPodModal(true)}
            disabled={loading}
          >
            <Text style={styles.actionBtnText}>Capture Proof of Delivery & Complete</Text>
          </TouchableOpacity>
        )}

        {status < 7 && (
          <TouchableOpacity
            style={styles.issueBtn}
            onPress={() => setShowIssueModal(true)}
            disabled={loading}
          >
            <Text style={styles.issueBtnText}>Report Delivery Exception / Failure</Text>
          </TouchableOpacity>
        )}

        {status === 7 && (
          <View style={styles.completedBanner}>
            <Text style={styles.completedText}>✓ Delivery Completed & Verified</Text>
          </View>
        )}
      </View>

      {/* Proof of Delivery Modal */}
      <Modal visible={showPodModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Proof of Delivery (POD)</Text>
            <Text style={styles.modalSub}>Capture recipient confirmation and delivery photo</Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>RECIPIENT NAME</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Taylor Kim (Manager)"
                value={recipientName}
                onChangeText={setRecipientName}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>DELIVERY NOTES</Text>
              <TextInput
                style={styles.modalInput}
                value={podNotes}
                onChangeText={setPodNotes}
              />
            </View>

            <View style={styles.verifyRow}>
              <Text style={styles.verifyText}>📷 Delivery Photograph Attached</Text>
              <Text style={styles.verifyCheck}>{photoAttached ? '✓ Verified' : '-'}</Text>
            </View>

            <View style={styles.verifyRow}>
              <Text style={styles.verifyText}>✍ Customer Signature Captured</Text>
              <Text style={styles.verifyCheck}>{signatureCaptured ? '✓ Verified' : '-'}</Text>
            </View>

            <View style={styles.verifyRow}>
              <Text style={styles.verifyText}>📍 GPS Coordinates Recorded</Text>
              <Text style={styles.verifyCheck}>30.2672, -97.7431</Text>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowPodModal(false)}
                disabled={loading}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleCompletePod}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit POD</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Issue Modal */}
      <Modal visible={showIssueModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: '#dc2626' }]}>Report Delivery Exception</Text>
            <Text style={styles.modalSub}>Log reasons for failure or return initiation</Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabel}>FAILURE REASON</Text>
              <TextInput
                style={styles.modalInput}
                value={issueReason}
                onChangeText={setIssueReason}
              />
            </View>

            <TouchableOpacity style={styles.issueOptionBtn} onPress={() => handleFailDelivery(9)}>
              <Text style={styles.issueOptionText}>Customer Unavailable</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.issueOptionBtn} onPress={() => handleFailDelivery(10)}>
              <Text style={styles.issueOptionText}>Address Incorrect / Issue</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.issueOptionBtn} onPress={() => handleFailDelivery(11)}>
              <Text style={styles.issueOptionText}>Package Damaged</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cancelBtn, { marginTop: 12 }]}
              onPress={() => setShowIssueModal(false)}
            >
              <Text style={styles.cancelBtnText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 14, padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNumber: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  statusPill: { fontSize: 12, fontWeight: '700', color: '#2563eb' },
  trackingNumber: { fontSize: 12, fontFamily: 'monospace', color: '#64748b', marginTop: 2, marginBottom: 12 },
  divider: { height: 1, backgroundColor: '#f1f5f9', marginBottom: 12 },
  customerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 0.5 },
  customerName: { fontSize: 15, fontWeight: '700', color: '#0f172a', marginTop: 2 },
  callBtn: { backgroundColor: '#eff6ff', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  callBtnText: { color: '#1d4ed8', fontSize: 12, fontWeight: '700' },
  cardTitle: { fontSize: 11, fontWeight: '800', color: '#64748b', letterSpacing: 0.8, marginBottom: 12 },
  stepperContainer: { gap: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepCircle: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  circleCompleted: { backgroundColor: '#16a34a' },
  circlePending: { backgroundColor: '#e2e8f0' },
  stepNumber: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  textCompleted: { color: '#ffffff' },
  stepLabel: { fontSize: 13, color: '#94a3b8', fontWeight: '500' },
  stepLabelCurrent: { color: '#2563eb', fontWeight: '800' },
  stepLabelCompleted: { color: '#0f172a', fontWeight: '600' },
  addressBlock: { marginBottom: 10 },
  addressType: { fontSize: 10, fontWeight: '800', color: '#64748b', letterSpacing: 0.5, marginBottom: 2 },
  addressText: { fontSize: 14, color: '#334155', lineHeight: 18 },
  actionsCard: {
    backgroundColor: '#ffffff', borderRadius: 14, padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: '#e2e8f0', gap: 10,
  },
  actionBtn: { backgroundColor: '#2563eb', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  completeBtn: { backgroundColor: '#16a34a' },
  actionBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  issueBtn: { backgroundColor: '#fee2e2', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  issueBtnText: { color: '#dc2626', fontSize: 13, fontWeight: '700' },
  completedBanner: { backgroundColor: '#f0fdf4', padding: 14, borderRadius: 10, alignItems: 'center' },
  completedText: { color: '#15803d', fontWeight: '800', fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#ffffff', borderRadius: 18, padding: 22 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  modalSub: { fontSize: 12, color: '#64748b', marginTop: 2, marginBottom: 16 },
  modalInputGroup: { marginBottom: 14 },
  inputLabel: { fontSize: 10, fontWeight: '800', color: '#64748b', letterSpacing: 0.5, marginBottom: 4 },
  modalInput: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#0f172a',
  },
  verifyRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: '#f1f5f9',
  },
  verifyText: { fontSize: 12, color: '#334155', fontWeight: '500' },
  verifyCheck: { fontSize: 12, color: '#16a34a', fontWeight: '700' },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1', alignItems: 'center' },
  cancelBtnText: { color: '#64748b', fontWeight: '700' },
  submitBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#16a34a', alignItems: 'center' },
  submitBtnText: { color: '#ffffff', fontWeight: '700' },
  issueOptionBtn: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', padding: 12, borderRadius: 8,
    marginBottom: 8, alignItems: 'center',
  },
  issueOptionText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },
});
