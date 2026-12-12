export interface RakhshVehicle {
  client_id: string;
  user_id: string;
  brand: string;
  model: string;
  engine_type?: string;
  production_year?: number;
  mileage_km?: number;
  technical_notes?: string;
  sync_status: 'pending' | 'synced';
  updated_at: string;
}

export interface RakhshOwnerProfile {
  id: string;
  full_name: string;
  phone_number: string;
  email?: string;
  has_vehicle?: boolean;
}

export interface CompanionSyncPayload {
  user_id: string;
  serviceRecords?: unknown[];
  symptomLogs?: unknown[];
  vehicleDocuments?: unknown[];
}

export interface BackendUserState {
  user: {
    id: string;
    email?: string | null;
    full_name: string;
    phone_number?: string | null;
    updated_at?: string;
  } | null;
  vehicles: Array<{
    client_id: string;
    user_id: string;
    brand: string;
    model: string;
    engine_type?: string | null;
    production_year?: number | null;
    mileage_km?: number | null;
    technical_notes?: string | null;
    updated_at: string;
  }>;
  serviceRecords: Array<{
    id: string;
    vehicle_id: string;
    template_id: string;
    service_title: string;
    done_at_km: number;
    done_at_date: string;
    recorded_at: string;
    cost_toman: number;
    note?: string | null;
    updated_at?: string;
  }>;
  symptomLogs: Array<{
    id: string;
    vehicle_id: string;
    title: string;
    category: string;
    km_at_log: number;
    date: string;
    cost_toman?: number | null;
    notes?: string | null;
    updated_at?: string;
  }>;
  vehicleDocuments: Array<{
    id: string;
    vehicle_id: string;
    doc_type: string;
    title: string;
    provider?: string | null;
    expiry_jalali: string;
    cost_toman?: number | null;
    note?: string | null;
    updated_at?: string;
  }>;
}

export interface SyncStatusSnapshot {
  online: boolean;
  hasPending: boolean;
  lastSyncedAt: string | null;
}

const VEHICLES_KEY = 'rakhshyar_vehicles_v1';
const PROFILE_KEY = 'rakhshyar_owner_profile_v1';
const PENDING_COMPANION_KEY = 'rakhshyar_pending_companion_v1';
const LAST_SYNC_KEY = 'rakhshyar_last_synced_at_v1';
const DEFAULT_API_URL = 'http://127.0.0.1:8000';

function sanitizeText(value: string | undefined, maxLength: number): string {
  if (!value) return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function markSyncedNow(): void {
  try {
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
  } catch {
    // نادیده گرفتن خطای احتمالی دسترسی به localStorage
  }
}

export function getSyncStatusSnapshot(): SyncStatusSnapshot {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  let hasPending = false;
  let lastSyncedAt: string | null = null;

  try {
    lastSyncedAt = localStorage.getItem(LAST_SYNC_KEY);
    if (localStorage.getItem(PENDING_COMPANION_KEY)) {
      hasPending = true;
    }
    const rawVehicles = localStorage.getItem(VEHICLES_KEY);
    if (rawVehicles) {
      const list = JSON.parse(rawVehicles) as Array<{ sync_status?: string }>;
      if (list.some((v) => v.sync_status === 'pending')) {
        hasPending = true;
      }
    }
  } catch {
    // نادیده گرفتن خطای خواندن حافظه
  }

  return { online, hasPending, lastSyncedAt };
}

export function saveOwnerProfileLocal(profile: RakhshOwnerProfile): RakhshOwnerProfile {
  const cleaned: RakhshOwnerProfile = {
    id: sanitizeText(profile.id, 120) || `user-${crypto.randomUUID().slice(0, 8)}`,
    full_name: sanitizeText(profile.full_name, 100) || 'کاربر رخش‌یار',
    phone_number: sanitizeText(profile.phone_number, 20),
    email: sanitizeText(profile.email, 255) || undefined,
    has_vehicle: profile.has_vehicle,
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(cleaned));
  return cleaned;
}

export function getOwnerProfileLocal(): RakhshOwnerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as RakhshOwnerProfile) : null;
  } catch {
    return null;
  }
}

export function getLocalVehicles(userId: string): RakhshVehicle[] {
  try {
    const raw = localStorage.getItem(VEHICLES_KEY);
    if (!raw) return [];
    const all: RakhshVehicle[] = JSON.parse(raw);
    return all.filter((v) => v.user_id === userId);
  } catch {
    return [];
  }
}

export function saveVehicleOfflineFirst(
  input: Omit<RakhshVehicle, 'client_id' | 'sync_status' | 'updated_at'> & { client_id?: string }
): RakhshVehicle {
  const raw = localStorage.getItem(VEHICLES_KEY);
  const all: RakhshVehicle[] = raw ? JSON.parse(raw) : [];

  const record: RakhshVehicle = {
    client_id: input.client_id || crypto.randomUUID(),
    user_id: input.user_id,
    brand: sanitizeText(input.brand, 60),
    model: sanitizeText(input.model, 80),
    engine_type: sanitizeText(input.engine_type, 60) || undefined,
    production_year: input.production_year,
    mileage_km: input.mileage_km ?? 0,
    technical_notes: sanitizeText(input.technical_notes, 1500) || undefined,
    sync_status: 'pending',
    updated_at: new Date().toISOString(),
  };

  const idx = all.findIndex((v) => v.client_id === record.client_id);
  if (idx >= 0) {
    all[idx] = record;
  } else {
    all.unshift(record);
  }

  localStorage.setItem(VEHICLES_KEY, JSON.stringify(all));
  return record;
}

export function queueCompanionSyncPayload(payload: CompanionSyncPayload): void {
  try {
    const cleanUserId = sanitizeText(payload.user_id, 120);
    if (!cleanUserId) return;
    localStorage.setItem(
      PENDING_COMPANION_KEY,
      JSON.stringify({
        user_id: cleanUserId,
        serviceRecords: payload.serviceRecords ?? [],
        symptomLogs: payload.symptomLogs ?? [],
        vehicleDocuments: payload.vehicleDocuments ?? [],
      })
    );
  } catch {
    // نادیده گرفتن خطاهای احتمالی سهمیه localStorage
  }
}

export async function syncCompanionRecordsToBackend(
  payload: CompanionSyncPayload,
  apiEndpoint: string = DEFAULT_API_URL
): Promise<boolean> {
  queueCompanionSyncPayload(payload);
  if (!navigator.onLine) return false;

  try {
    const res = await fetch(`${apiEndpoint}/companion/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    localStorage.removeItem(PENDING_COMPANION_KEY);
    markSyncedNow();
    return true;
  } catch {
    return false;
  }
}

export async function pullStateFromBackend(
  userId: string,
  apiEndpoint: string = DEFAULT_API_URL
): Promise<BackendUserState | null> {
  const cleanUserId = sanitizeText(userId, 120);
  if (!cleanUserId || !navigator.onLine) return null;

  try {
    const res = await fetch(`${apiEndpoint}/users/${encodeURIComponent(cleanUserId)}/state`);
    if (!res.ok) return null;
    markSyncedNow();
    return (await res.json()) as BackendUserState;
  } catch {
    return null;
  }
}

export async function syncAllToBackend(
  apiEndpoint: string = DEFAULT_API_URL
): Promise<{ syncedCount: number; online: boolean }> {
  if (!navigator.onLine) {
    return { syncedCount: 0, online: false };
  }

  const profile = getOwnerProfileLocal();
  if (profile) {
    try {
      const profileRes = await fetch(`${apiEndpoint}/users/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      if (!profileRes.ok) {
        return { syncedCount: 0, online: false };
      }
    } catch {
      return { syncedCount: 0, online: false };
    }
  }

  let totalSynced = 0;

  try {
    const raw = localStorage.getItem(VEHICLES_KEY);
    if (raw) {
      const all: RakhshVehicle[] = JSON.parse(raw);
      const pending = all.filter((v) => v.sync_status === 'pending');
      if (pending.length > 0) {
        const response = await fetch(`${apiEndpoint}/vehicles/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vehicles: pending }),
        });

        if (!response.ok) {
          return { syncedCount: 0, online: false };
        }

        const syncedIds = new Set(pending.map((p) => p.client_id));
        const updated = all.map((item) =>
          syncedIds.has(item.client_id) ? { ...item, sync_status: 'synced' as const } : item
        );
        localStorage.setItem(VEHICLES_KEY, JSON.stringify(updated));
        totalSynced += pending.length;
      }
    }
  } catch {
    return { syncedCount: 0, online: false };
  }

  try {
    const pendingCompRaw = localStorage.getItem(PENDING_COMPANION_KEY);
    if (pendingCompRaw) {
      const pendingComp = JSON.parse(pendingCompRaw) as CompanionSyncPayload;
      const compRes = await fetch(`${apiEndpoint}/companion/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingComp),
      });
      if (compRes.ok) {
        localStorage.removeItem(PENDING_COMPANION_KEY);
        totalSynced += 1;
      }
    }
  } catch {
    // در صورت قطعی شبکه در صف باقی می‌ماند
  }

  markSyncedNow();
  return { syncedCount: totalSynced, online: true };
}

export function initAutoRakhshSync(
  apiEndpoint: string = DEFAULT_API_URL,
  onSynced?: () => void
) {
  const triggerSync = () => {
    if (navigator.onLine) {
      syncAllToBackend(apiEndpoint)
        .then((res) => {
          if (res.syncedCount > 0 && onSynced) {
            onSynced();
          }
        })
        .catch(() => {});
    }
  };

  window.addEventListener('online', triggerSync);
  return () => window.removeEventListener('online', triggerSync);
}

export const syncPendingVehicles = syncAllToBackend;
export const initAutoVehicleSync = initAutoRakhshSync;