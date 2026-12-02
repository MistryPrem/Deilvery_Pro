import SQLite, { type SQLiteDatabase } from 'react-native-sqlite-storage';
import { AxiosError } from 'axios';
import { mobileApi } from '../api/client';
import type { OfflineSyncEvent } from '../types';

SQLite.enablePromise(true);

let dbInstance: SQLiteDatabase | null = null;
const memoryFallback: OfflineSyncEvent[] = [];

async function getDb(): Promise<SQLiteDatabase | null> {
  if (dbInstance) return dbInstance;
  try {
    dbInstance = await SQLite.openDatabase({ name: 'deliverypro_offline.db', location: 'default' });
    await dbInstance.executeSql(`
      CREATE TABLE IF NOT EXISTS offline_sync_queue (
        id TEXT PRIMARY KEY,
        deliveryId TEXT NOT NULL,
        status INTEGER NOT NULL,
        notes TEXT,
        latitude REAL,
        longitude REAL,
        idempotencyKey TEXT NOT NULL UNIQUE,
        createdAtUtc TEXT NOT NULL
      );
    `);
    return dbInstance;
  } catch {
    return null;
  }
}

export async function initOfflineDb(): Promise<void> {
  await getDb();
}

export async function enqueueStatusUpdate(event: OfflineSyncEvent): Promise<void> {
  const db = await getDb();
  if (!db) {
    memoryFallback.push(event);
    return;
  }

  await db.executeSql(
    `INSERT OR IGNORE INTO offline_sync_queue
     (id, deliveryId, status, notes, latitude, longitude, idempotencyKey, createdAtUtc)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      event.id,
      event.deliveryId,
      event.status,
      event.notes ?? null,
      event.latitude ?? null,
      event.longitude ?? null,
      event.idempotencyKey,
      event.createdAtUtc,
    ],
  );
}

export async function getPendingQueueCount(): Promise<number> {
  const db = await getDb();
  if (!db) return memoryFallback.length;

  const [res] = await db.executeSql('SELECT COUNT(*) as cnt FROM offline_sync_queue');
  return Number(res.rows.item(0)?.cnt ?? 0);
}

async function listPendingEvents(): Promise<OfflineSyncEvent[]> {
  const db = await getDb();
  if (!db) return [...memoryFallback];

  const [res] = await db.executeSql('SELECT * FROM offline_sync_queue ORDER BY createdAtUtc ASC');
  const rows: OfflineSyncEvent[] = [];
  for (let i = 0; i < res.rows.length; i++) {
    rows.push(res.rows.item(i) as OfflineSyncEvent);
  }
  return rows;
}

async function removeEvent(id: string): Promise<void> {
  const db = await getDb();
  if (!db) {
    const idx = memoryFallback.findIndex((e) => e.id === id);
    if (idx >= 0) memoryFallback.splice(idx, 1);
    return;
  }
  await db.executeSql('DELETE FROM offline_sync_queue WHERE id = ?', [id]);
}

export async function flushOfflineQueue(): Promise<{ synced: number; dropped: number; failed: number }> {
  let synced = 0;
  let dropped = 0;
  let failed = 0;

  const items = await listPendingEvents();
  for (const item of items) {
    try {
      await mobileApi.patch(`/deliveries/${item.deliveryId}/status`, {
        status: item.status,
        notes: item.notes,
        latitude: item.latitude,
        longitude: item.longitude,
        idempotencyKey: item.idempotencyKey,
      });
      await removeEvent(item.id);
      synced++;
    } catch (err) {
      const status = (err as AxiosError)?.response?.status;
      // Drop permanently rejected 4xx items so one invalid event does not block the queue
      if (status && status >= 400 && status < 500 && status !== 401 && status !== 429) {
        await removeEvent(item.id);
        dropped++;
      } else {
        failed++;
        break;
      }
    }
  }

  return { synced, dropped, failed };
}
