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

const VEHICLES_KEY = 'rakhshyar_vehicles_v1';
const PROFILE_KEY = 'rakhshyar_owner_profile_v1';
const DEFAULT_API_URL = 'http://127.0.0.1:8000';

function sanitizeText(value: string | undefined, maxLength: number): string {
  if (!value) return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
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

export async function syncAllToBackend(
  apiEndpoint: string = DEFAULT_API_URL
): Promise<{ syncedCount: number; online: boolean }> {
  if (!navigator.onLine) {
    return { syncedCount: 0, online: false };
  }

  const profile = getOwnerProfileLocal();
  if (profile) {
    try {
      await fetch(`${apiEndpoint}/users/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
    } catch {
      return { syncedCount: 0, online: false };
    }
  }

  const raw = localStorage.getItem(VEHICLES_KEY);
  if (!raw) return { syncedCount: 0, online: true };

  const all: RakhshVehicle[] = JSON.parse(raw);
  const pending = all.filter((v) => v.sync_status === 'pending');
  if (pending.length === 0) return { syncedCount: 0, online: true };

  try {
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
    return { syncedCount: pending.length, online: true };
  } catch {
    return { syncedCount: 0, online: false };
  }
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

// سازگاری با نام‌های قبلی برای جلوگیری از خطای ایمپورت
export const syncPendingVehicles = syncAllToBackend;
export const initAutoVehicleSync = initAutoRakhshSync;