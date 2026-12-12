import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  getTemplatesForPreset,
  TRIP_CHECKLIST_TEMPLATES,
  VEHICLE_PRESETS,
} from '../data/companionMechanicData';
import {
  initAutoRakhshSync,
  pullStateFromBackend,
  saveOwnerProfileLocal,
  saveVehicleOfflineFirst,
  syncAllToBackend,
  syncCompanionRecordsToBackend,
  type RakhshVehicle,
} from '../lib/rakhshStorage';

const API_BASE_URL = 'http://127.0.0.1:8000';

export interface ServiceRecord {
  id: string;
  vehicleId: string;
  templateId: string;
  serviceTitle: string;
  doneAtKm: number;
  doneAtDate: string; // تاریخ انجام سرویس (ISO YYYY-MM-DD)
  recordedAt: string; // زمان واقعی ثبت در سیستم (ISO YYYY-MM-DD)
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
  expiryJalali: string; // فرمت 1406/05/15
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
  currentKm: number; // آخرین کیلومتر قطعی و تاییدشده توسط کاربر (کف مجاز)
  monthlyKmEstimate: number;
  lastMileageCheckDate: string; // ISO YYYY-MM-DD
  updatedAt?: string;
}

export type AuthMethod = 'phone' | 'google' | 'guest';

export interface CompanionAuthUser {
  method: AuthMethod;
  identifier: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  hasCar?: boolean;
}

export interface CompanionState {
  hasCompletedOnboarding: boolean;
  authUser: CompanionAuthUser | null;
  vehicles: UserVehicle[];
  activeVehicleId: string;
  serviceRecords: ServiceRecord[];
  symptomLogs: SymptomLogEntry[];
  vehicleDocuments: VehicleDocument[];
  checkedChecklistIds: string[];

  completeOnboarding: (input: {
    authUser: CompanionAuthUser;
    hasCar: boolean;
    useSampleVehicle?: boolean;
    vehicle?: {
      nickname: string;
      presetId: string;
      yearLabel: string;
      currentKm: number;
      monthlyKmEstimate?: number;
    };
  }) => void;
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

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function resolveUserId(authUser: CompanionAuthUser | null | undefined): string {
  const raw = authUser?.identifier?.trim();
  return raw || 'guest-user';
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
    'کاربر رخش‌یار';

  saveOwnerProfileLocal({
    id: userId,
    full_name: fullName,
    phone_number: authUser?.method === 'phone' ? userId : '',
    email: authUser?.method === 'google' ? userId : undefined,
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

  void syncAllToBackend(API_BASE_URL);
}

function syncAllCompanionCollections(
  authUser: CompanionAuthUser | null | undefined,
  state: Pick<CompanionState, 'serviceRecords' | 'symptomLogs' | 'vehicleDocuments'>
) {
  const userId = resolveUserId(authUser);
  void syncCompanionRecordsToBackend(
    {
      user_id: userId,
      serviceRecords: state.serviceRecords,
      symptomLogs: state.symptomLogs,
      vehicleDocuments: state.vehicleDocuments ?? [],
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
    brand: string;
    model: string;
    production_year?: number | null;
    mileage_km?: number | null;
    updated_at: string;
  },
  fallbackPresetId: string
): UserVehicle {
  const matchedPreset =
    VEHICLE_PRESETS.find((p) => p.modelName === bv.model) ??
    VEHICLE_PRESETS.find((p) => p.id === fallbackPresetId) ??
    VEHICLE_PRESETS[0];

  return {
    id: bv.client_id,
    nickname: bv.brand || matchedPreset.modelName,
    presetId: matchedPreset.id,
    modelName: bv.model || matchedPreset.modelName,
    yearLabel: bv.production_year ? String(bv.production_year) : 'نامشخص',
    currentKm: Math.max(0, Math.round(bv.mileage_km ?? 0)),
    monthlyKmEstimate: 2000,
    lastMileageCheckDate: bv.updated_at ? bv.updated_at.slice(0, 10) : todayIso(),
    updatedAt: bv.updated_at,
  };
}

/** محاسبه کیلومتر تخمینی زنده بر اساس روزهای سپری‌شده از آخرین تایید */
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
      vehicles: [],
      activeVehicleId: '',
      serviceRecords: [],
      symptomLogs: [],
      vehicleDocuments: [],
      checkedChecklistIds: [],

      completeOnboarding: ({ authUser, hasCar, useSampleVehicle, vehicle }) => {
        const updatedUser: CompanionAuthUser = {
          ...authUser,
          hasCar,
        };
        const stamp = nowIso();

        if (useSampleVehicle) {
          const sampleId = 'veh-sample-1';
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
              id: 'srv-sample-1',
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
              id: 'doc-sample-1',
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
            full_name: updatedUser.displayName || 'کاربر رخش‌یار',
            phone_number: updatedUser.method === 'phone' ? updatedUser.identifier : '',
            email: updatedUser.method === 'google' ? updatedUser.identifier : undefined,
            has_vehicle: false,
          });
          void syncAllToBackend(API_BASE_URL);
          void get().pullFromBackend(resolveUserId(updatedUser));
          return;
        }

        const preset =
          VEHICLE_PRESETS.find((p) => p.id === vehicle.presetId) ??
          VEHICLE_PRESETS[VEHICLE_PRESETS.length - 1];
        const id = `veh-${Date.now()}`;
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

      logoutCompanion: () => {
        set({
          hasCompletedOnboarding: false,
          authUser: null,
          vehicles: [],
          activeVehicleId: '',
          serviceRecords: [],
          symptomLogs: [],
          vehicleDocuments: [],
          checkedChecklistIds: [],
        });
      },

      pullFromBackend: async (userId?: string) => {
        const targetId = (userId || resolveUserId(get().authUser)).trim();
        if (!targetId) return false;

        const remote = await pullStateFromBackend(targetId, API_BASE_URL);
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

        const remoteServices: ServiceRecord[] = (remote.serviceRecords ?? []).map((r) => ({
          id: r.id,
          vehicleId: r.vehicle_id,
          templateId: r.template_id,
          serviceTitle: r.service_title,
          doneAtKm: r.done_at_km ?? 0,
          doneAtDate: r.done_at_date,
          recordedAt: r.recorded_at,
          costToman: r.cost_toman ?? 0,
          note: r.note ?? undefined,
          updatedAt: r.updated_at,
        }));

        const remoteSymptoms: SymptomLogEntry[] = (remote.symptomLogs ?? []).map((s) => ({
          id: s.id,
          vehicleId: s.vehicle_id,
          date: s.date,
          kmAtLog: s.km_at_log ?? 0,
          title: s.title,
          category: s.category,
          costToman: s.cost_toman ?? undefined,
          notes: s.notes ?? '',
          updatedAt: s.updated_at,
        }));

        const remoteDocs: VehicleDocument[] = (remote.vehicleDocuments ?? []).map((d) => ({
          id: d.id,
          vehicleId: d.vehicle_id,
          docType: (d.doc_type as VehicleDocumentType) || 'other',
          title: d.title,
          provider: d.provider ?? undefined,
          expiryJalali: d.expiry_jalali,
          costToman: d.cost_toman ?? undefined,
          note: d.note ?? undefined,
          updatedAt: d.updated_at,
        }));

        const mergedServices = mergeByIdWithTimestamp(current.serviceRecords, remoteServices);
        const mergedSymptoms = mergeByIdWithTimestamp(current.symptomLogs, remoteSymptoms);
        const mergedDocs = mergeByIdWithTimestamp(current.vehicleDocuments ?? [], remoteDocs);

        const nextActiveId =
          current.activeVehicleId && mergedVehicles.some((v) => v.id === current.activeVehicleId)
            ? current.activeVehicleId
            : mergedVehicles[0]?.id ?? '';

        set({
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
        const id = `veh-${Date.now()}`;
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
          displayName: 'کاربر رخش‌یار',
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
          id: `srv-${Date.now()}`,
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
          syncAllCompanionCollections(state.authUser, {
            serviceRecords: nextServices,
            symptomLogs: state.symptomLogs,
            vehicleDocuments: state.vehicleDocuments ?? [],
          });
          return { serviceRecords: nextServices };
        });
      },

      addSymptomLog: ({ vehicleId, title, category, kmAtLog, date, costToman, notes }) => {
        if (!title.trim() && !notes.trim()) return;
        const stamp = nowIso();
        const entry: SymptomLogEntry = {
          id: `sym-${Date.now()}`,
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
          syncAllCompanionCollections(state.authUser, {
            serviceRecords: state.serviceRecords,
            symptomLogs: nextSymptoms,
            vehicleDocuments: state.vehicleDocuments ?? [],
          });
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
          id: `doc-${Date.now()}`,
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
          syncAllCompanionCollections(state.authUser, {
            serviceRecords: state.serviceRecords,
            symptomLogs: state.symptomLogs,
            vehicleDocuments: nextDocs,
          });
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
        return {
          ...currentState,
          ...persisted,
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
  void syncAllToBackend(API_BASE_URL).then(() => {
    const authUser = useCompanionStore.getState().authUser;
    if (authUser && authUser.method !== 'guest') {
      void useCompanionStore.getState().pullFromBackend(resolveUserId(authUser));
    }
  });
  initAutoRakhshSync(API_BASE_URL, () => {
    const authUser = useCompanionStore.getState().authUser;
    if (authUser && authUser.method !== 'guest') {
      void useCompanionStore.getState().pullFromBackend(resolveUserId(authUser));
    }
  });
}

export function getChecklistAllIds(): string[] {
  return TRIP_CHECKLIST_TEMPLATES.map((t) => t.id);
}

export type { RakhshVehicle };