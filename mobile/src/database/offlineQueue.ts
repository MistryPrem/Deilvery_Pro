import { mobileApi } from '../api/client';
import type { OfflineSyncEvent } from '../types';

const pendingQueue: OfflineSyncEvent[] = [];

export function enqueueStatusUpdate(event: OfflineSyncEvent): void {
  pendingQueue.push(event);
}

export function getPendingQueueCount(): number {
  return pendingQueue.length;
}

export async function flushOfflineQueue(): Promise<{ synced: number; failed: number }> {
  let synced = 0;
  let failed = 0;

  while (pendingQueue.length > 0) {
    const item = pendingQueue[0];
    try {
      await mobileApi.patch(`/deliveries/${item.deliveryId}/status`, {
        status: item.status,
        notes: item.notes,
        latitude: item.latitude,
        longitude: item.longitude,
        idempotencyKey: item.idempotencyKey,
      });
      pendingQueue.shift();
      synced++;
    } catch {
      failed++;
      break;
    }
  }

  return { synced, failed };
}
