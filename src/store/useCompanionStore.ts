import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  getTemplatesForPreset,
  TRIP_CHECKLIST_TEMPLATES,
  VEHICLE_PRESETS,
} from '../data/companionMechanicData';
import {
  clearAccessToken,
  getAccessToken,
  getAuthHeaders,
  initAutoRakhshSync,
  pullStateFromBackend,
  saveOwnerProfileLocal,
  saveVehicleOfflineFirst,
  syncAllToBackend,
  syncCompanionRecordsToBackend,
  type BackendUserState,
  type RakhshVehicle,
} from '../lib/rakhshStorage';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ||
  'http://127.0.0.1:8000';

const LOCAL_VEHICLES_STORAGE_KEY = 'rakhshyar_vehicles_v1';

export type ThemeMode = 'dark' | 'light';

export interface ServiceRecord {
  id: string;
  vehicleId: string;
  templateId: string;
  serviceTitle: string;
  doneAtKm: number;
  doneAtDate: string;
  recordedAt: string;
  costToman: number;
  note?: string;
  updatedAt?: string;
}

export interface SymptomLogEntry {
  id: string;
  vehicleId: string;
  date: string;
  kmAtLog: number;
  title: string;
  category: string;
  costToman?: number;
  notes: string;
  updatedAt?: string;
}

export type VehicleDocumentType = 'third-party' | 'body' | 'inspection' | 'other';

export interface VehicleDocument {
  id: string;
  vehicleId: string;
  docType: VehicleDocumentType;
  title: string;
  provider?: string;
  expiryJalali: string;
  costToman?: number;
  note?: string;
  updatedAt?: string;
}

export interface UserVehicle {
  id: string;
  nickname: string;
  presetId: string;
  modelName: string;
  yearLabel: string;
  currentKm: number;
  monthlyKmEstimate: number;
  lastMileageCheckDate: string;
  updatedAt?: string;
}

export type AuthMethod = 'phone' | 'google' | 'guest';

export interface CompanionAuthUser {
  method: AuthMethod;
  identifier: string;
  email?: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  hasCar?: boolean;
}

export interface CompanionState {
  hasCompletedOnboarding: boolean;
  authUser: CompanionAuthUser | null;
  themeMode: ThemeMode;
  vehicles: UserVehicle[];
  activeVehicleId: string;
  serviceRecords: ServiceRecord[];
  symptomLogs: SymptomLogEntry[];
  vehicleDocuments: VehicleDocument[];
  checkedChecklistIds: string[];

  completeOnboarding: (input: {
    authUser: CompanionAuthUser;
    hasCar: boolean;
    skipVehicleCreation?: boolean;
    useSampleVehicle?: boolean;
    vehicle?: {
      nickname: string;
      presetId: string;
      yearLabel: string;
      currentKm: number;
      monthlyKmEstimate?: number;
    };
  }) => void;
  updateUserProfile: (input: {
    firstName: string;
    lastName: string;
    age?: number;
  }) => { ok: boolean; error?: string };
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  logoutCompanion: () => void;
  pullFromBackend: (userId?: string) => Promise<boolean>;

  addVehicle: (input: {
    nickname: string;
    presetId: string;
    yearLabel: string;
    currentKm: number;
    monthlyKmEstimate?: number;
  }) => void;
  deleteVehicle: (vehicleId: string) => void;
  setActiveVehicle: (vehicleId: string) => void;
  updateVehicleMileage: (
    vehicleId: string,
    newKm: number
  ) => { ok: boolean; error?: string };
  logServiceCompletion: (input: {
    vehicleId: string;
    templateId: string;
    doneAtKm: number;
    doneAtDate: string;
    costToman: number;
    note?: string;
  }) => { ok: boolean; error?: string };
  deleteServiceRecord: (id: string) => void;
  addSymptomLog: (input: {
    vehicleId: string;
    title: string;
    category: string;
    kmAtLog: number;
    date: string;
    costToman?: number;
    notes: string;
  }) => void;
  deleteSymptomLog: (id: string) => void;
  addVehicleDocument: (input: {
    vehicleId: string;
    docType: VehicleDocumentType;
    title: string;
    provider?: string;
    expiryJalali: string;
    costToman?: number;
    note?: string;
  }) => void;
  deleteVehicleDocument: (id: string) => void;
  toggleChecklistItem: (checklistId: string) => void;
  resetChecklist: () => void;
}

function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', mode);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${uuid}`;
}

function resolveUserId(authUser: CompanionAuthUser | null | undefined): string {
  const raw = authUser?.identifier?.trim();
  return raw || 'guest-user';
}

function deriveCleanEmail(authUser: CompanionAuthUser | null | undefined): string | undefined {
  if (!authUser) return undefined;
  if (authUser.email?.trim()) return authUser.email.trim().toLowerCase();
  if (authUser.identifier.startsWith('google:')) {
    return authUser.identifier.slice('google:'.length).trim().toLowerCase() || undefined;
  }
  return undefined;
}

function removeVehicleFromLocalCache(vehicleId: string): void {
  try {
    const raw = localStorage.getItem(LOCAL_VEHICLES_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Array<{ client_id?: string }>;
    const filtered = parsed.filter((item) => item.client_id !== vehicleId);
    localStorage.setItem(LOCAL_VEHICLES_STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // نادیده گرفتن خطای حافظه
  }
}

function clearLocalAuthCaches(): void {
  clearAccessToken();
  try {
    localStorage.removeItem(LOCAL_VEHICLES_STORAGE_KEY);
    localStorage.removeItem('rakhshyar_owner_profile_v1');
    localStorage.removeItem('rakhshyar_pending_companion_v1');
    localStorage.removeItem('rakhshyar_last_synced_at_v1');
  } catch {
    // نادیده گرفتن خطای حافظه
  }
}

function syncVehicleRecord(
  authUser: CompanionAuthUser | null | undefined,
  vehicle: UserVehicle,
  technicalNotes?: string
) {
  const userId = resolveUserId(authUser);
  const fullName =
    authUser?.displayName?.trim() ||
    [authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ').trim() ||
    'کاربر رخش‌نیک';

  saveOwnerProfileLocal({
    id: userId,
    full_name: fullName,
    phone_number: authUser?.method === 'phone' ? userId : '',
    email: deriveCleanEmail(authUser),
    has_vehicle: true,
  });

  const parsedYear = Number(vehicle.yearLabel);
  saveVehicleOfflineFirst({
    client_id: vehicle.id,
    user_id: userId,
    brand: vehicle.nickname,
    model: vehicle.modelName,
    production_year: Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : undefined,
    mileage_km: Math.max(0, Math.round(vehicle.currentKm ?? 0)),
    technical_notes: technicalNotes,
  });

  if (authUser && authUser.method !== 'guest' && getAccessToken()) {
    void syncAllToBackend(API_BASE_URL);
  }
}

function syncAllCompanionCollections(
  authUser: CompanionAuthUser | null | undefined,
  state: Pick<CompanionState, 'serviceRecords' | 'symptomLogs' | 'vehicleDocuments'>,
  deleted?: {
    serviceIds?: string[];
    symptomIds?: string[];
    documentIds?: string[];
  }
) {
  if (!authUser || authUser.method === 'guest') return;
  const userId = resolveUserId(authUser);
  void syncCompanionRecordsToBackend(
    {
      user_id: userId,
      serviceRecords: state.serviceRecords,
      symptomLogs: state.symptomLogs,
      vehicleDocuments: state.vehicleDocuments ?? [],
      deletedServiceIds: deleted?.serviceIds ?? [],
      deletedSymptomIds: deleted?.symptomIds ?? [],
      deletedDocumentIds: deleted?.documentIds ?? [],
    },
    API_BASE_URL
  );
}

function mergeByIdWithTimestamp<T extends { id: string; updatedAt?: string }>(
  localItems: T[],
  remoteItems: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of localItems) {
    map.set(item.id, item);
  }
  for (const rItem of remoteItems) {
    const existing = map.get(rItem.id);
    if (!existing) {
      map.set(rItem.id, rItem);
    } else if ((rItem.updatedAt ?? '') >= (existing.updatedAt ?? '')) {
      map.set(rItem.id, { ...existing, ...rItem });
    }
  }
  return Array.from(map.values());
}

function mapBackendVehicleToUserVehicle(
  bv: {
    client_id: string;
    brand?: string;
    model?: string;
    model_name?: string;
    nickname?: string | null;
    year_label?: string | null;
    production_year?: number | null;
    mileage_km?: number | null;
    current_km?: number | null;
    monthly_km_estimate?: number | null;
    updated_at: string;
  },
  fallbackPresetId: string
): UserVehicle {
  const rawModel = (bv.model_name || bv.model || bv.brand || '').trim();
  const matchedPreset =
    VEHICLE_PRESETS.find((p) => p.modelName === rawModel) ??
    VEHICLE_PRESETS.find((p) => p.id === fallbackPresetId) ??
    VEHICLE_PRESETS[0];

  const resolvedKm = bv.current_km ?? bv.mileage_km ?? 0;
  const resolvedYear =
    bv.year_label?.trim() ||
    (bv.production_year ? String(bv.production_year) : 'نامشخص');

  return {
    id: bv.client_id,
    nickname: bv.nickname?.trim() || bv.brand?.trim() || matchedPreset.modelName,
    presetId: matchedPreset.id,
    modelName: rawModel || matchedPreset.modelName,
    yearLabel: resolvedYear,
    currentKm: Math.max(0, Math.round(resolvedKm)),
    monthlyKmEstimate: bv.monthly_km_estimate ?? 2000,
    lastMileageCheckDate: bv.updated_at ? bv.updated_at.slice(0, 10) : todayIso(),
    updatedAt: bv.updated_at,
  };
}

export function getVehicleEstimatedKm(vehicle: UserVehicle): {
  confirmedKm: number;
  estimatedKm: number;
  autoAddedKm: number;
  daysSinceCheck: number;
} {
  const diffMs = Date.now() - new Date(vehicle.lastMileageCheckDate).getTime();
  const daysSinceCheck = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const monthlyRate = vehicle.monthlyKmEstimate || 2000;

  const rawAdded =
    daysSinceCheck >= 2 ? Math.round(((daysSinceCheck / 30) * monthlyRate) / 50) * 50 : 0;

  return {
    confirmedKm: vehicle.currentKm,
    estimatedKm: vehicle.currentKm + rawAdded,
    autoAddedKm: rawAdded,
    daysSinceCheck,
  };
}

const initialPreset = VEHICLE_PRESETS[0];

export const useCompanionStore = create<CompanionState>()(
  persist(
    (set, get) => ({
      hasCompletedOnboarding: false,
      authUser: null,
      themeMode: 'dark',
      vehicles: [],
      activeVehicleId: '',
      serviceRecords: [],
      symptomLogs: [],
      vehicleDocuments: [],
      checkedChecklistIds: [],

      completeOnboarding: ({
        authUser,
        hasCar,
        skipVehicleCreation,
        useSampleVehicle,
        vehicle,
      }) => {
        const updatedUser: CompanionAuthUser = {
          ...authUser,
          hasCar,
        };
        const stamp = nowIso();

        if (skipVehicleCreation) {
          const current = get();
          set({
            hasCompletedOnboarding: true,
            authUser: updatedUser,
            activeVehicleId: current.activeVehicleId || current.vehicles[0]?.id || '',
          });
          return;
        }

        if (useSampleVehicle) {
          const sampleId = makeId('veh');
          const sampleVehicle: UserVehicle = {
            id: sampleId,
            nickname: 'ماشین نمونه',
            presetId: initialPreset.id,
            modelName: initialPreset.modelName,
            yearLabel: '۱۴۰۲',
            currentKm: 54000,
            monthlyKmEstimate: 2000,
            lastMileageCheckDate: todayIso(),
            updatedAt: stamp,
          };
          const sampleServices: ServiceRecord[] = [
            {
              id: makeId('srv'),
              vehicleId: sampleId,
              templateId: 'engine-oil',
              serviceTitle: 'روغن موتور و فیلتر روغن',
              doneAtKm: 50000,
              doneAtDate: todayIso(),
              recordedAt: todayIso(),
              costToman: 2400000,
              note: 'تعویض کامل روغن و فیلتر',
              updatedAt: stamp,
            },
          ];
          const sampleDocs: VehicleDocument[] = [
            {
              id: makeId('doc'),
              vehicleId: sampleId,
              docType: 'third-party',
              title: 'بیمه شخص ثالث',
              provider: 'بیمه ایران',
              expiryJalali: '1406/04/20',
              costToman: 6800000,
              note: 'پوشش مالی ۱۰۰ میلیون تومان',
              updatedAt: stamp,
            },
          ];

          set({
            hasCompletedOnboarding: true,
            authUser: updatedUser,
            vehicles: [sampleVehicle],
            activeVehicleId: sampleId,
            serviceRecords: sampleServices,
            symptomLogs: [],
            vehicleDocuments: sampleDocs,
          });
          syncVehicleRecord(updatedUser, sampleVehicle, 'ماشین نمونه');
          syncAllCompanionCollections(updatedUser, {
            serviceRecords: sampleServices,
            symptomLogs: [],
            vehicleDocuments: sampleDocs,
          });
          return;
        }

        if (!hasCar || !vehicle) {
          set({
            hasCompletedOnboarding: true,
            authUser: updatedUser,
            vehicles: [],
            activeVehicleId: '',
            serviceRecords: [],
            symptomLogs: [],
            vehicleDocuments: [],
          });
          saveOwnerProfileLocal({
            id: resolveUserId(updatedUser),
            full_name: updatedUser.displayName || 'کاربر رخش‌نیک',
            phone_number: updatedUser.method === 'phone' ? updatedUser.identifier : '',
            email: deriveCleanEmail(updatedUser),
            has_vehicle: false,
          });
          if (updatedUser.method !== 'guest' && getAccessToken()) {
            void syncAllToBackend(API_BASE_URL);
            void get().pullFromBackend(resolveUserId(updatedUser));
          }
          return;
        }

        const preset =
          VEHICLE_PRESETS.find((p) => p.id === vehicle.presetId) ??
          VEHICLE_PRESETS[VEHICLE_PRESETS.length - 1];
        const id = makeId('veh');
        const newVehicle: UserVehicle = {
          id,
          nickname: vehicle.nickname.trim() || preset.modelName,
          presetId: preset.id,
          modelName: preset.modelName,
          yearLabel: vehicle.yearLabel.trim() || 'نامشخص',
          currentKm: Math.max(0, Math.round(vehicle.currentKm)),
          monthlyKmEstimate: vehicle.monthlyKmEstimate ?? 2000,
          lastMileageCheckDate: todayIso(),
          updatedAt: stamp,
        };

        set({
          hasCompletedOnboarding: true,
          authUser: updatedUser,
          vehicles: [newVehicle],
          activeVehicleId: id,
          serviceRecords: [],
          symptomLogs: [],
          vehicleDocuments: [],
        });

        syncVehicleRecord(updatedUser, newVehicle);
      },

      updateUserProfile: ({ firstName, lastName, age }) => {
        const state = get();
        if (!state.authUser) {
          return { ok: false, error: 'حساب کاربری فعالی یافت نشد.' };
        }

        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        if (!cleanFirst) {
          return { ok: false, error: 'لطفاً نام خود را وارد کنید.' };
        }

        let cleanAge: number | undefined;
        if (age !== undefined && age !== null && !Number.isNaN(age)) {
          const rounded = Math.round(age);
          if (rounded < 10 || rounded > 120) {
            return { ok: false, error: 'لطفاً سن معتبر (بین ۱۰ تا ۱۲۰) وارد کنید.' };
          }
          cleanAge = rounded;
        }

        const fullName = [cleanFirst, cleanLast].filter(Boolean).join(' ').trim();
        const updatedUser: CompanionAuthUser = {
          ...state.authUser,
          firstName: cleanFirst,
          lastName: cleanLast || undefined,
          displayName: fullName,
          age: cleanAge,
        };

        set({ authUser: updatedUser });

        const userId = resolveUserId(updatedUser);
        saveOwnerProfileLocal({
          id: userId,
          full_name: fullName,
          phone_number: updatedUser.method === 'phone' ? userId : '',
          email: deriveCleanEmail(updatedUser),
          has_vehicle: state.vehicles.length > 0 || Boolean(updatedUser.hasCar),
        });

        if (updatedUser.method !== 'guest' && getAccessToken()) {
          void syncAllToBackend(API_BASE_URL);
        }

        return { ok: true };
      },

      setThemeMode: (mode) => {
        applyThemeToDocument(mode);
        set({ themeMode: mode });
      },

      toggleThemeMode: () => {
        const nextMode: ThemeMode = get().themeMode === 'dark' ? 'light' : 'dark';
        applyThemeToDocument(nextMode);
        set({ themeMode: nextMode });
      },

      logoutCompanion: () => {
        const token = getAccessToken();
        const authUser = get().authUser;

        if (
          token &&
          authUser &&
          authUser.method !== 'guest' &&
          (typeof navigator === 'undefined' || navigator.onLine)
        ) {
          void fetch(`${API_BASE_URL}/auth/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            keepalive: true,
          }).catch(() => {});
        }

        clearLocalAuthCaches();
        set({
          hasCompletedOnboarding: false,
          authUser: null,
          vehicles: [],
          activeVehicleId: '',
          serviceRecords: [],
          vehicleDocuments: [],
          // checkedChecklistIds، symptomLogs و themeMode در حافظه محلی حفظ می‌شوند
        });
      },

      pullFromBackend: async (userId?: string) => {
        const targetId = (userId || resolveUserId(get().authUser)).trim();
        if (!targetId || !getAccessToken()) return false;

        const remote = (await pullStateFromBackend(targetId, API_BASE_URL)) as
          | (BackendUserState & {
              service_records?: Array<Record<string, unknown>>;
              symptom_logs?: Array<Record<string, unknown>>;
              vehicle_documents?: Array<Record<string, unknown>>;
            })
          | null;
        if (!remote) return false;

        const current = get();
        const remoteVehicles = (remote.vehicles ?? []).map((bv) =>
          mapBackendVehicleToUserVehicle(bv, current.activeVehicleId || initialPreset.id)
        );

        const vehicleMap = new Map<string, UserVehicle>();
        for (const lv of current.vehicles) {
          vehicleMap.set(lv.id, lv);
        }
        for (const rv of remoteVehicles) {
          const existing = vehicleMap.get(rv.id);
          if (!existing || (rv.updatedAt ?? '') >= (existing.updatedAt ?? '')) {
            vehicleMap.set(rv.id, { ...existing, ...rv });
          }
        }
        const mergedVehicles = Array.from(vehicleMap.values());

        const rawServices =
          remote.service_records ??
          (remote.serviceRecords as unknown as Array<Record<string, unknown>>) ??
          [];
        const remoteServices: ServiceRecord[] = rawServices.map((r) => ({
          id: String(r.id ?? ''),
          vehicleId: String(r.vehicle_id ?? r.vehicleId ?? ''),
          templateId: String(r.template_id ?? r.templateId ?? r.category ?? 'general'),
          serviceTitle: String(r.title ?? r.service_title ?? r.serviceTitle ?? ''),
          doneAtKm: Number(r.km_at_service ?? r.done_at_km ?? r.doneAtKm ?? 0),
          doneAtDate: String(r.date_label ?? r.done_at_date ?? r.doneAtDate ?? ''),
          recordedAt: String(r.recorded_at ?? r.recordedAt ?? r.date_label ?? todayIso()),
          costToman: Number(r.cost_toman ?? r.costToman ?? 0),
          note: (r.notes ?? r.note) ? String(r.notes ?? r.note) : undefined,
          updatedAt: r.updated_at ? String(r.updated_at) : undefined,
        }));

        const rawSymptoms =
          remote.symptom_logs ??
          (remote.symptomLogs as unknown as Array<Record<string, unknown>>) ??
          [];
        const remoteSymptoms: SymptomLogEntry[] = rawSymptoms.map((s) => ({
          id: String(s.id ?? ''),
          vehicleId: String(s.vehicle_id ?? s.vehicleId ?? ''),
          date: String(s.date_label ?? s.date ?? ''),
          kmAtLog: Number(s.km_at_log ?? s.kmAtLog ?? 0),
          title: String(s.title ?? ''),
          category: String(s.severity ?? s.category ?? 'عمومی'),
          costToman: s.cost_toman != null ? Number(s.cost_toman) : undefined,
          notes: String(s.notes ?? ''),
          updatedAt: s.updated_at ? String(s.updated_at) : undefined,
        }));

        const rawDocs =
          remote.vehicle_documents ??
          (remote.vehicleDocuments as unknown as Array<Record<string, unknown>>) ??
          [];
        const remoteDocs: VehicleDocument[] = rawDocs.map((d) => ({
          id: String(d.id ?? ''),
          vehicleId: String(d.vehicle_id ?? d.vehicleId ?? ''),
          docType: (d.doc_type ?? d.docType ?? 'other') as VehicleDocumentType,
          title: String(d.title ?? ''),
          provider:
            (d.provider_or_ref ?? d.provider)
              ? String(d.provider_or_ref ?? d.provider)
              : undefined,
          expiryJalali: String(d.expiry_date ?? d.expiry_jalali ?? d.expiryJalali ?? ''),
          costToman: d.cost_toman != null ? Number(d.cost_toman) : undefined,
          note: d.notes ? String(d.notes) : undefined,
          updatedAt: d.updated_at ? String(d.updated_at) : undefined,
        }));

        const mergedServices = mergeByIdWithTimestamp(current.serviceRecords, remoteServices);
        const mergedSymptoms = mergeByIdWithTimestamp(current.symptomLogs, remoteSymptoms);
        const mergedDocs = mergeByIdWithTimestamp(current.vehicleDocuments ?? [], remoteDocs);

        const nextActiveId =
          current.activeVehicleId && mergedVehicles.some((v) => v.id === current.activeVehicleId)
            ? current.activeVehicleId
            : mergedVehicles[0]?.id ?? '';

        const remoteName = remote.user?.full_name?.trim();
        const nextAuthUser =
          current.authUser && remoteName && remoteName !== 'کاربر رخش‌نیک'
            ? { ...current.authUser, displayName: remoteName }
            : current.authUser;

        set({
          authUser: nextAuthUser,
          vehicles: mergedVehicles,
          activeVehicleId: nextActiveId,
          serviceRecords: mergedServices,
          symptomLogs: mergedSymptoms,
          vehicleDocuments: mergedDocs,
        });

        return true;
      },

      addVehicle: ({ nickname, presetId, yearLabel, currentKm, monthlyKmEstimate }) => {
        const preset =
          VEHICLE_PRESETS.find((p) => p.id === presetId) ??
          VEHICLE_PRESETS[VEHICLE_PRESETS.length - 1];
        const id = makeId('veh');
        const stamp = nowIso();
        const newVehicle: UserVehicle = {
          id,
          nickname: nickname.trim() || preset.modelName,
          presetId: preset.id,
          modelName: preset.modelName,
          yearLabel: yearLabel.trim() || 'نامشخص',
          currentKm: Math.max(0, Math.round(currentKm)),
          monthlyKmEstimate: monthlyKmEstimate ?? 2000,
          lastMileageCheckDate: todayIso(),
          updatedAt: stamp,
        };

        const currentAuthUser: CompanionAuthUser = get().authUser ?? {
          method: 'guest',
          identifier: 'guest-user',
          displayName: 'کاربر رخش‌نیک',
          hasCar: true,
        };

        set((state) => ({
          authUser: state.authUser ? { ...state.authUser, hasCar: true } : null,
          vehicles: [...state.vehicles, newVehicle],
          activeVehicleId: id,
        }));

        syncVehicleRecord(currentAuthUser, newVehicle);
      },

      deleteVehicle: (vehicleId) => {
        const currentState = get();
        if (currentState.vehicles.length <= 1) return;

        removeVehicleFromLocalCache(vehicleId);
        if (
          navigator.onLine &&
          currentState.authUser?.method !== 'guest' &&
          getAccessToken()
        ) {
          void fetch(`${API_BASE_URL}/vehicles/${encodeURIComponent(vehicleId)}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
          })
            .then((res) => {
              if (res.status === 401) {
                clearAccessToken();
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('rakhshyar:auth-expired'));
                }
              }
            })
            .catch(() => {});
        }

        set((state) => {
          if (state.vehicles.length <= 1) return state;
          const remainingVehicles = state.vehicles.filter((v) => v.id !== vehicleId);
          const nextActiveId =
            state.activeVehicleId === vehicleId
              ? remainingVehicles[0]?.id ?? ''
              : state.activeVehicleId;

          const nextState = {
            vehicles: remainingVehicles,
            activeVehicleId: nextActiveId,
            serviceRecords: state.serviceRecords.filter((r) => r.vehicleId !== vehicleId),
            symptomLogs: state.symptomLogs.filter((s) => s.vehicleId !== vehicleId),
            vehicleDocuments: (state.vehicleDocuments ?? []).filter(
              (d) => d.vehicleId !== vehicleId
            ),
          };

          syncAllCompanionCollections(state.authUser, nextState);
          return nextState;
        });
      },

      setActiveVehicle: (vehicleId) => {
        if (get().vehicles.some((v) => v.id === vehicleId)) {
          set({ activeVehicleId: vehicleId });
        }
      },

      updateVehicleMileage: (vehicleId, newKm) => {
        const state = get();
        const vehicle = state.vehicles.find((v) => v.id === vehicleId);
        if (!vehicle) return { ok: false, error: 'خودرو یافت نشد.' };

        const safeKm = Math.max(0, Math.round(newKm));

        if (safeKm < vehicle.currentKm) {
          return {
            ok: false,
            error: `کیلومتر جدید نمی‌تواند کمتر از آخرین کیلومتر تاییدشده (${vehicle.currentKm.toLocaleString(
              'en-US'
            )} کیلومتر) باشد.`,
          };
        }

        const stamp = nowIso();
        const updatedVehicle: UserVehicle = {
          ...vehicle,
          currentKm: safeKm,
          lastMileageCheckDate: todayIso(),
          updatedAt: stamp,
        };

        set((prev) => ({
          vehicles: prev.vehicles.map((v) => (v.id === vehicleId ? updatedVehicle : v)),
        }));

        syncVehicleRecord(state.authUser, updatedVehicle);
        return { ok: true };
      },

      logServiceCompletion: ({ vehicleId, templateId, doneAtKm, doneAtDate, costToman, note }) => {
        const state = get();
        const vehicle = state.vehicles.find((v) => v.id === vehicleId);
        if (!vehicle) return { ok: false, error: 'خودرو یافت نشد.' };

        const templates = getTemplatesForPreset(vehicle.presetId);
        const tpl = templates.find((t) => t.id === templateId);
        if (!tpl) return { ok: false, error: 'سرویس معتبر نیست.' };

        const today = todayIso();
        const targetDate = doneAtDate || today;

        if (targetDate > today) {
          return { ok: false, error: 'تاریخ تعویض نمی‌تواند در آینده باشد.' };
        }

        const safeKm = Math.max(0, Math.round(doneAtKm));
        const previousRecord = state.serviceRecords.find(
          (r) => r.vehicleId === vehicleId && r.templateId === templateId
        );

        if (previousRecord && safeKm < previousRecord.doneAtKm) {
          return {
            ok: false,
            error: `کیلومتر تعویض نمی‌تواند کمتر از سرویس قبلی (${previousRecord.doneAtKm.toLocaleString(
              'en-US'
            )} کیلومتر) باشد.`,
          };
        }

        if (previousRecord) {
          const daysBetween = Math.floor(
            (new Date(targetDate).getTime() - new Date(previousRecord.doneAtDate).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          const kmBetween = safeKm - previousRecord.doneAtKm;
          if (daysBetween < 14 && kmBetween < 500) {
            return {
              ok: false,
              error: 'این قطعه به‌تازگی سرویس شده است (حداقل ۱۴ روز یا ۵۰۰ کیلومتر فاصله لازم است).',
            };
          }
        }

        const safeCost = Math.max(0, Math.round(costToman));
        const stamp = nowIso();
        const record: ServiceRecord = {
          id: makeId('srv'),
          vehicleId,
          templateId,
          serviceTitle: tpl.title,
          doneAtKm: safeKm,
          doneAtDate: targetDate,
          recordedAt: today,
          costToman: safeCost,
          note: note?.trim() || undefined,
          updatedAt: stamp,
        };

        const nextServices = [record, ...state.serviceRecords];
        const nextKm = Math.max(vehicle.currentKm, safeKm);
        const updatedVehicle: UserVehicle = {
          ...vehicle,
          currentKm: nextKm,
          lastMileageCheckDate: today,
          updatedAt: stamp,
        };

        set((prev) => ({
          serviceRecords: nextServices,
          vehicles: prev.vehicles.map((v) => (v.id === vehicleId ? updatedVehicle : v)),
        }));

        syncVehicleRecord(state.authUser, updatedVehicle);
        syncAllCompanionCollections(state.authUser, {
          serviceRecords: nextServices,
          symptomLogs: state.symptomLogs,
          vehicleDocuments: state.vehicleDocuments ?? [],
        });

        return { ok: true };
      },

      deleteServiceRecord: (id) => {
        set((state) => {
          const nextServices = state.serviceRecords.filter((item) => item.id !== id);
          syncAllCompanionCollections(
            state.authUser,
            {
              serviceRecords: nextServices,
              symptomLogs: state.symptomLogs,
              vehicleDocuments: state.vehicleDocuments ?? [],
            },
            { serviceIds: [id] }
          );
          return { serviceRecords: nextServices };
        });
      },

      addSymptomLog: ({ vehicleId, title, category, kmAtLog, date, costToman, notes }) => {
        if (!title.trim() && !notes.trim()) return;
        const stamp = nowIso();
        const entry: SymptomLogEntry = {
          id: makeId('sym'),
          vehicleId,
          date: date || todayIso(),
          kmAtLog: Math.max(0, Math.round(kmAtLog)),
          title: title.trim() || 'یادداشت خودرو',
          category: category || 'عمومی',
          costToman: costToman && costToman > 0 ? Math.round(costToman) : undefined,
          notes: notes.trim(),
          updatedAt: stamp,
        };
        set((state) => {
          const nextSymptoms = [entry, ...state.symptomLogs];
          syncAllCompanionCollections(state.authUser, {
            serviceRecords: state.serviceRecords,
            symptomLogs: nextSymptoms,
            vehicleDocuments: state.vehicleDocuments ?? [],
          });
          return { symptomLogs: nextSymptoms };
        });
      },

      deleteSymptomLog: (id) => {
        set((state) => {
          const nextSymptoms = state.symptomLogs.filter((item) => item.id !== id);
          syncAllCompanionCollections(
            state.authUser,
            {
              serviceRecords: state.serviceRecords,
              symptomLogs: nextSymptoms,
              vehicleDocuments: state.vehicleDocuments ?? [],
            },
            { symptomIds: [id] }
          );
          return { symptomLogs: nextSymptoms };
        });
      },

      addVehicleDocument: ({
        vehicleId,
        docType,
        title,
        provider,
        expiryJalali,
        costToman,
        note,
      }) => {
        if (!title.trim() || !expiryJalali.trim()) return;
        const stamp = nowIso();
        const doc: VehicleDocument = {
          id: makeId('doc'),
          vehicleId,
          docType,
          title: title.trim(),
          provider: provider?.trim() || undefined,
          expiryJalali: expiryJalali.trim(),
          costToman: costToman && costToman > 0 ? Math.round(costToman) : undefined,
          note: note?.trim() || undefined,
          updatedAt: stamp,
        };
        set((state) => {
          const nextDocs = [doc, ...(state.vehicleDocuments ?? [])];
          syncAllCompanionCollections(state.authUser, {
            serviceRecords: state.serviceRecords,
            symptomLogs: state.symptomLogs,
            vehicleDocuments: nextDocs,
          });
          return { vehicleDocuments: nextDocs };
        });
      },

      deleteVehicleDocument: (id) => {
        set((state) => {
          const nextDocs = (state.vehicleDocuments ?? []).filter((item) => item.id !== id);
          syncAllCompanionCollections(
            state.authUser,
            {
              serviceRecords: state.serviceRecords,
              symptomLogs: state.symptomLogs,
              vehicleDocuments: nextDocs,
            },
            { documentIds: [id] }
          );
          return { vehicleDocuments: nextDocs };
        });
      },

      toggleChecklistItem: (checklistId) => {
        set((state) => {
          const exists = state.checkedChecklistIds.includes(checklistId);
          return {
            checkedChecklistIds: exists
              ? state.checkedChecklistIds.filter((id) => id !== checklistId)
              : [...state.checkedChecklistIds, checklistId],
          };
        });
      },

      resetChecklist: () => {
        set({ checkedChecklistIds: [] });
      },
    }),
    {
      name: 'mekanik-hamrah-companion-v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<CompanionState>) ?? {};
        const mergedVehicles = (persisted.vehicles ?? []).map((v) => ({
          ...v,
          monthlyKmEstimate: v.monthlyKmEstimate ?? 2000,
        }));
        const mergedRecords = (persisted.serviceRecords ?? []).map((r) => ({
          ...r,
          recordedAt: r.recordedAt ?? r.doneAtDate,
        }));
        const nextTheme: ThemeMode = persisted.themeMode === 'light' ? 'light' : 'dark';
        applyThemeToDocument(nextTheme);
        return {
          ...currentState,
          ...persisted,
          themeMode: nextTheme,
          vehicles: mergedVehicles,
          serviceRecords: mergedRecords,
          hasCompletedOnboarding: persisted.hasCompletedOnboarding ?? false,
          authUser: persisted.authUser ?? null,
          vehicleDocuments: persisted.vehicleDocuments ?? currentState.vehicleDocuments,
        };
      },
    }
  )
);

if (typeof window !== 'undefined') {
  applyThemeToDocument(useCompanionStore.getState().themeMode);

  const handleAuthExpired = () => {
    const currentAuth = useCompanionStore.getState().authUser;
    if (!currentAuth || currentAuth.method === 'guest') return;
    clearLocalAuthCaches();
    useCompanionStore.setState({
      hasCompletedOnboarding: false,
      authUser: null,
      vehicles: [],
      activeVehicleId: '',
      serviceRecords: [],
      vehicleDocuments: [],
      // checkedChecklistIds، symptomLogs و themeMode در حافظه محلی حفظ می‌شوند
    });
  };

  window.addEventListener('rakhshyar:auth-expired', handleAuthExpired);

  if (getAccessToken()) {
    void syncAllToBackend(API_BASE_URL).then(() => {
      const authUser = useCompanionStore.getState().authUser;
      if (authUser && authUser.method !== 'guest' && getAccessToken()) {
        void useCompanionStore.getState().pullFromBackend(resolveUserId(authUser));
      }
    });
  }
  initAutoRakhshSync(API_BASE_URL, () => {
    const authUser = useCompanionStore.getState().authUser;
    if (authUser && authUser.method !== 'guest' && getAccessToken()) {
      void useCompanionStore.getState().pullFromBackend(resolveUserId(authUser));
    }
  });
}

export function getChecklistAllIds(): string[] {
  return TRIP_CHECKLIST_TEMPLATES.map((t) => t.id);
}

export type { RakhshVehicle };