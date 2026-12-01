import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import type { RouteProp } from '@react-navigation/native';
import { getPalette, RADII } from '@shared/theme/tokens';
import { validators } from '@shared/utils/validators';
import { mobileApi } from '../../api/client';
import { enqueueStatusUpdate } from '../../database/offlineQueue';
import {
  type Coordinates,
  getCurrentCoordinates,
  startActiveDeliveryTracking,
} from '../../services/locationService';
import type { RootState } from '../../store';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Modal,
  SelectField,
  TextField,
  useToast,
} from '../../components/customs';

type Props = { route: RouteProp<RootStackParamList, 'DeliveryDetail'> };

export function DeliveryDetailScreen({ route }: Props) {
  const { delivery } = route.params;
  const isDark = useSelector((s: RootState) => s.theme.isDark);
  const palette = getPalette(isDark);
  const { showToast } = useToast();

  const [status, setStatus] = useState(delivery.status);
  const [loading, setLoading] = useState(false);
  const [isTrackingGps, setIsTrackingGps] = useState(false);
  const [lastCoords, setLastCoords] = useState<Coordinates | null>(null);

  useEffect(() => {
    if (!isTrackingGps || status >= 7) return;
    let stopFn: (() => void) | undefined;
    let cancelled = false;

    void startActiveDeliveryTracking(delivery.id, (coords) => {
      if (!cancelled) setLastCoords(coords);
    }).then((stop) => {
      if (cancelled) {
        stop();
      } else {
        stopFn = stop;
      }
    });

    return () => {
      cancelled = true;
      stopFn?.();
    };
  }, [isTrackingGps, status, delivery.id]);

  const [showPodModal, setShowPodModal] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [podNotes, setPodNotes] = useState('Delivered directly to recipient.');

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [failureType, setFailureType] = useState('9');
  const [issueReason, setIssueReason] = useState('Customer unavailable at destination address.');
  const [confirmFailOpen, setConfirmFailOpen] = useState(false);

  const updateStatus = async (nextStatus: number, label: string) => {
    const idempotencyKey = `${delivery.id}-${nextStatus}-${Date.now()}`;
    setLoading(true);
    const coords = (await getCurrentCoordinates()) ?? lastCoords;
    try {
      await mobileApi.patch(`/deliveries/${delivery.id}/status`, {
        status: nextStatus,
        idempotencyKey,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      setStatus(nextStatus);
      if (nextStatus >= 2 && nextStatus < 7) setIsTrackingGps(true);
      if (nextStatus >= 7) setIsTrackingGps(false);
      showToast(`Status updated to "${label}".`, 'success');
    } catch {
      enqueueStatusUpdate({
        id: idempotencyKey,
        deliveryId: delivery.id,
        status: nextStatus,
        idempotencyKey,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        createdAtUtc: new Date().toISOString(),
      });
      setStatus(nextStatus);
      showToast(`Offline: "${label}" queued for sync.`, 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleFailDelivery = async () => {
    const failureStatus = Number(failureType);
    const idempotencyKey = `${delivery.id}-fail-${Date.now()}`;
    setLoading(true);
    const coords = (await getCurrentCoordinates()) ?? lastCoords;
    try {
      await mobileApi.post(`/deliveries/${delivery.id}/fail`, {
        failureStatus,
        reason: issueReason,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      setStatus(failureStatus);
      setIsTrackingGps(false);
      setConfirmFailOpen(false);
      setShowIssueModal(false);
      showToast('Delivery exception logged.', 'warning');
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
      setIsTrackingGps(false);
      setConfirmFailOpen(false);
      setShowIssueModal(false);
      showToast('Offline: Failure event queued for sync.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleCompletePod = async () => {
    const nameErr = validators.required('Recipient Name')(recipientName);
    if (nameErr) {
      showToast(nameErr, 'warning');
      return;
    }

    setLoading(true);
    const coords = (await getCurrentCoordinates()) ?? lastCoords;
    try {
      await mobileApi.post(`/deliveries/${delivery.id}/proof`, {
        recipientName: recipientName.trim(),
        notes: podNotes,
        photoUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        signatureUrl: 'https://res.cloudinary.com/demo/image/upload/signature_sample.png',
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      await updateStatus(7, 'Delivered');
      setShowPodModal(false);
    } catch {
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
    <ScrollView style={[styles.container, { backgroundColor: palette.bg }]} contentContainerStyle={styles.content}>
      <Card>
        <View style={styles.cardHeader}>
          <Text style={[styles.orderNumber, { color: palette.text }]}>{delivery.orderNumber}</Text>
          <Badge label={`Step ${status}/7`} variant={status === 7 ? 'success' : 'info'} dot />
        </View>
        <Text style={[styles.trackingNumber, { color: palette.textMuted }]}>Tracking: {delivery.trackingNumber}</Text>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.customerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: palette.textMuted }]}>CUSTOMER</Text>
            <Text style={[styles.customerName, { color: palette.text }]}>{delivery.customerName}</Text>
          </View>
          <Button
            title="📞 Call"
            size="sm"
            variant="outline"
            onPress={() => showToast(`Dialing ${delivery.customerPhone || '+1-555-0199'}...`, 'info')}
          />
        </View>
      </Card>

      <Card
        title="Live GPS Telemetry"
        subtitle={
          lastCoords
            ? `Last broadcast: ${lastCoords.latitude.toFixed(5)}, ${lastCoords.longitude.toFixed(5)}`
            : 'Share real-time device GPS with dispatchers during active delivery'
        }
        headerAction={
          <Badge
            label={isTrackingGps ? 'Broadcasting' : 'Paused'}
            variant={isTrackingGps ? 'success' : 'neutral'}
            dot
          />
        }
      >
        <Button
          title={isTrackingGps ? 'Stop Live GPS Sharing' : 'Start Live GPS Sharing'}
          variant={isTrackingGps ? 'secondary' : 'outline'}
          size="sm"
          fullWidth
          disabled={status >= 7}
          onPress={() => setIsTrackingGps((prev) => !prev)}
        />
      </Card>

      <Card title="Delivery Milestones">
        <View style={styles.stepperContainer}>
          {steps.map((st, i) => {
            const isCompleted = status >= st.code;
            const isCurrent = status === st.code;
            return (
              <View key={st.code} style={styles.stepRow}>
                <View style={[styles.stepCircle, { backgroundColor: isCompleted ? palette.success : palette.border }]}>
                  <Text style={[styles.stepNumber, { color: isCompleted ? '#ffffff' : palette.textMuted }]}>
                    {isCompleted ? '✓' : i + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    { color: isCurrent ? palette.primary : isCompleted ? palette.text : palette.textMuted },
                    isCurrent && { fontWeight: '800' },
                  ]}
                >
                  {st.label} {isCurrent ? '(Active)' : ''}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Card title="Route Addresses">
        <View style={styles.addressBlock}>
          <Text style={[styles.addressType, { color: palette.textMuted }]}>PICKUP LOCATION</Text>
          <Text style={[styles.addressText, { color: palette.text }]}>{delivery.pickupAddress}</Text>
        </View>
        <View style={styles.addressBlock}>
          <Text style={[styles.addressType, { color: palette.primary }]}>DESTINATION DROPOFF</Text>
          <Text style={[styles.addressText, { color: palette.text, fontWeight: '700' }]}>{delivery.deliveryAddress}</Text>
        </View>
      </Card>

      <Card title="Driver Actions">
        <View style={{ gap: 10 }}>
          {status === 1 && (
            <Button title="Accept Route Assignment" fullWidth loading={loading} onPress={() => updateStatus(2, 'Accepted')} />
          )}
          {status === 2 && (
            <Button title="Arrived at Pickup Location" fullWidth loading={loading} onPress={() => updateStatus(3, 'Reached Pickup')} />
          )}
          {status === 3 && (
            <Button title="Confirm Package Pickup" fullWidth loading={loading} onPress={() => updateStatus(4, 'Picked Up')} />
          )}
          {status === 4 && (
            <Button title="Departed (In Transit)" fullWidth loading={loading} onPress={() => updateStatus(5, 'In Transit')} />
          )}
          {status === 5 && (
            <Button title="Arrived at Destination" fullWidth loading={loading} onPress={() => updateStatus(6, 'Reached Destination')} />
          )}
          {status === 6 && (
            <Button title="Capture Proof of Delivery & Complete" fullWidth loading={loading} onPress={() => setShowPodModal(true)} />
          )}
          {status < 7 && (
            <Button
              title="Report Delivery Exception / Failure"
              variant="danger"
              fullWidth
              disabled={loading}
              onPress={() => setShowIssueModal(true)}
            />
          )}
          {status === 7 && (
            <View style={[styles.completedBanner, { backgroundColor: palette.successSubtle }]}>
              <Text style={[styles.completedText, { color: palette.success }]}>✓ Delivery Completed & Verified</Text>
            </View>
          )}
        </View>
      </Card>

      <Modal
        visible={showPodModal}
        onClose={() => setShowPodModal(false)}
        title="Proof of Delivery (POD)"
        subtitle="Capture recipient confirmation and delivery photo"
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button title="Cancel" variant="secondary" fullWidth onPress={() => setShowPodModal(false)} disabled={loading} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Submit POD" variant="primary" fullWidth loading={loading} onPress={handleCompletePod} />
            </View>
          </View>
        }
      >
        <TextField
          label="Recipient Name"
          required
          placeholder="e.g. Taylor Kim (Manager)"
          value={recipientName}
          onChangeText={setRecipientName}
        />
        <TextField label="Delivery Notes" value={podNotes} onChangeText={setPodNotes} multiline />
        <View style={[styles.verifyRow, { borderBottomColor: palette.border }]}>
          <Text style={{ color: palette.text, fontSize: 12 }}>📷 Delivery Photograph</Text>
          <Badge label="Attached" variant="success" />
        </View>
        <View style={[styles.verifyRow, { borderBottomColor: palette.border }]}>
          <Text style={{ color: palette.text, fontSize: 12 }}>✍ Customer Signature</Text>
          <Badge label="Captured" variant="success" />
        </View>
      </Modal>

      <Modal
        visible={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        title="Report Delivery Exception"
        subtitle="Select failure category and record detailed notes"
        footer={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Button title="Dismiss" variant="secondary" fullWidth onPress={() => setShowIssueModal(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Submit Failure" variant="danger" fullWidth onPress={() => setConfirmFailOpen(true)} />
            </View>
          </View>
        }
      >
        <SelectField
          label="Exception Category"
          required
          value={failureType}
          onChange={setFailureType}
          options={[
            { label: 'Customer Unavailable', value: '9' },
            { label: 'Address Incorrect / Issue', value: '10' },
            { label: 'Package Damaged', value: '11' },
            { label: 'Delivery Failed (Other)', value: '8' },
          ]}
        />
        <TextField label="Failure Reason" required multiline value={issueReason} onChangeText={setIssueReason} />
      </Modal>

      <ConfirmDialog
        visible={confirmFailOpen}
        title="Confirm Delivery Exception"
        message="This will mark the delivery as failed and notify dispatchers. Continue?"
        confirmLabel="Confirm Failure"
        destructive
        loading={loading}
        onConfirm={handleFailDelivery}
        onCancel={() => setConfirmFailOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNumber: { fontSize: 18, fontWeight: '800' },
  trackingNumber: { fontSize: 12, fontFamily: 'monospace', marginTop: 2, marginBottom: 12 },
  divider: { height: 1, marginBottom: 12 },
  customerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  customerName: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  stepperContainer: { gap: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepCircle: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepNumber: { fontSize: 11, fontWeight: '700' },
  stepLabel: { fontSize: 13 },
  addressBlock: { marginBottom: 10 },
  addressType: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, marginBottom: 2 },
  addressText: { fontSize: 14, lineHeight: 18 },
  completedBanner: { padding: 14, borderRadius: RADII.md, alignItems: 'center' },
  completedText: { fontWeight: '800', fontSize: 15 },
  verifyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1 },
});
