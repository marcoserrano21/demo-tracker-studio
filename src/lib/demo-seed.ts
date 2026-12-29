import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  Timestamp,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { DriveLog, FsdOrderRecord } from './types';
import { stripUndefined } from './utils';
import { DEMO_STORE_CODE } from './demo-store';
import { buildLocalDemoFixture } from './demo-fixture';

export { DEMO_STORE_CODE } from './demo-store';
const MIN_DEMO_DRIVE_LOGS = 20;

function generateDemoFsdOrders(
  driveLogs: DriveLog[],
  storeCode: string,
): Array<Omit<FsdOrderRecord, 'id'> & { id: string }> {
  const now = Date.now();
  const records: Array<Omit<FsdOrderRecord, 'id'> & { id: string }> = [];
  const advisors = [...new Set(driveLogs.map((log) => log.coPilot))];

  for (let i = 0; i < 18; i++) {
    const advisorName = advisors[i % advisors.length] ?? 'Alice Johnson';
    const daysAgo = i * 2;
    const orderedAt = Timestamp.fromDate(new Date(now - daysAgo * 24 * 60 * 60 * 1000));
    const source =
      i % 3 === 0 ? 'order_placement' : i % 3 === 1 ? 'follow_up_call' : 'demo_checkin';
    const fsdSubscribed = i % 4 !== 0 || source === 'demo_checkin';
    records.push({
      id: `demo-fsd-${String(i + 1).padStart(3, '0')}`,
      storeId: storeCode,
      customerLabel: `Cust ${String.fromCharCode(65 + (i % 26))}.${i + 1}`,
      orderedAt,
      fsdSubscribed,
      source,
      advisorName,
      createdAt: orderedAt,
      createdBy: advisorName,
      ...(source === 'follow_up_call' && fsdSubscribed ? { convertedAt: orderedAt } : {}),
    });
  }

  driveLogs
    .filter((log) => log.fsdSubscribed && log.endTime)
    .slice(0, 6)
    .forEach((log, idx) => {
      records.push({
        id: `demo-fsd-checkin-${String(idx + 1).padStart(3, '0')}`,
        storeId: storeCode,
        customerLabel: `Demo · ${log.vehicleModel} ···${log.vehicleVin.slice(-4)}`,
        orderedAt: log.endTime as Timestamp,
        fsdSubscribed: true,
        source: 'demo_checkin',
        advisorName: log.coPilot,
        driveLogId: log.id,
        notes: log.feedback,
        createdAt: log.endTime as Timestamp,
        createdBy: log.coPilot,
      });
    });

  return records;
}

async function writeDemoFixture(firestore: Firestore, storeCode: string): Promise<void> {
  const fixture = buildLocalDemoFixture(storeCode);
  const fsdOrders = generateDemoFsdOrders(fixture.driveLogs, storeCode);
  const batch = writeBatch(firestore);

  for (const advisor of fixture.advisors) {
    const { id, ...data } = advisor;
    batch.set(doc(firestore, `stores/${storeCode}/advisors`, id), stripUndefined(data), { merge: true });
  }
  for (const vehicle of fixture.vehicles) {
    const { id, ...data } = vehicle;
    batch.set(doc(firestore, `stores/${storeCode}/vehicles`, id), stripUndefined(data), { merge: true });
  }
  for (const log of fixture.driveLogs) {
    const { id, ...data } = log;
    batch.set(doc(firestore, `stores/${storeCode}/demo_drives`, id), stripUndefined(data), { merge: true });
  }
  for (const order of fsdOrders) {
    const { id, ...data } = order;
    batch.set(doc(firestore, `stores/${storeCode}/fsd_orders`, id), stripUndefined(data), { merge: true });
  }

  await batch.commit();
}

/**
 * Seeds the demo store from the single shared sample fixture when data is sparse.
 * Idempotent: stable document IDs and merge writes.
 */
export async function seedDemoStoreIfNeeded(
  firestore: Firestore,
  storeCode: string,
): Promise<boolean> {
  if (storeCode !== DEMO_STORE_CODE) return false;

  const logsSnap = await getDocs(
    query(collection(firestore, `stores/${storeCode}/demo_drives`), limit(30)),
  );
  if (logsSnap.size >= MIN_DEMO_DRIVE_LOGS) return false;

  await writeDemoFixture(firestore, storeCode);
  return true;
}

/**
 * Reset sample fleet: demo store only. Deletes sample collections, then
 * reseeds from the shared fixture so Fleet, Schedule, Analytics, and
 * My Hub all describe the same sample state.
 */
export async function resetDemoStore(
  firestore: Firestore,
  storeCode: string,
): Promise<boolean> {
  if (storeCode !== DEMO_STORE_CODE) return false;

  const collections = ['demo_drives', 'vehicles', 'advisors', 'fsd_orders'];
  for (const name of collections) {
    const snap = await getDocs(collection(firestore, `stores/${storeCode}/${name}`));
    if (snap.empty) continue;
    const batch = writeBatch(firestore);
    snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
  }

  await writeDemoFixture(firestore, storeCode);
  return true;
}
