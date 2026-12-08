import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  getTemplatesForPreset,
  TRIP_CHECKLIST_TEMPLATES,
  VEHICLE_PRESETS,
} from '../data/companionMechanicData';
import {
  initAutoRakhshSync,
  saveOwnerProfileLocal,
  saveVehicleOfflineFirst,
  syncAllToBackend,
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

function resolveUserId(authUser: CompanionAuthUser | null | undefined): string {
  const raw = authUser?.identifier?.trim();
  return raw || 'guest-user';
}

function syncProfileAndVehicleToBackend(
  authUser: CompanionAuthUser,
  vehicleData?: {
    brand: string;
    model: string;
    yearLabel?: string;
    currentKm?: number;
    technicalNotes?: string;
  }
) {
  const userId = resolveUserId(authUser);
  const fullName =
    authUser.displayName?.trim() ||
    [authUser.firstName, authUser.lastName].filter(Boolean).join(' ').trim() ||
    'کاربر رخش‌یار';

  saveOwnerProfileLocal({
    id: userId,
    full_name: fullName,
    phone_number: authUser.method === 'phone' ? userId : '',
    email: authUser.method === 'google' ? userId : undefined,
    has_vehicle: Boolean(vehicleData),
  });

  if (vehicleData) {
    const parsedYear = Number(vehicleData.yearLabel);
    saveVehicleOfflineFirst({
      user_id: userId,
      brand: vehicleData.brand,
      model: vehicleData.model,
      production_year: Number.isFinite(parsedYear) && parsedYear > 0 ? parsedYear : undefined,
      mileage_km: Math.max(0, Math.round(vehicleData.currentKm ?? 0)),
      technical_notes: vehicleData.technicalNotes,
    });
  }

  void syncAllToBackend(API_BASE_URL);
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

  // اگر بیش از ۲ روز از آخرین تایید گذشته باشد، روزانه تخمین زده و به سمت بالا رند می‌شود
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

        if (useSampleVehicle) {
          const sampleId = 'veh-sample-1';
          set({
            hasCompletedOnboarding: true,
            authUser: updatedUser,
            vehicles: [
              {
                id: sampleId,
                nickname: 'ماشین نمونه',
                presetId: initialPreset.id,
                modelName: initialPreset.modelName,
                yearLabel: '۱۴۰۲',
                currentKm: 54000,
                monthlyKmEstimate: 2000,
                lastMileageCheckDate: todayIso(),
              },
            ],
            activeVehicleId: sampleId,
            serviceRecords: [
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
              },
            ],
            symptomLogs: [],
            vehicleDocuments: [
              {
                id: 'doc-sample-1',
                vehicleId: sampleId,
                docType: 'third-party',
                title: 'بیمه شخص ثالث',
                provider: 'بیمه ایران',
                expiryJalali: '1406/04/20',
                costToman: 6800000,
                note: 'پوشش مالی ۱۰۰ میلیون تومان',
              },
            ],
          });
          syncProfileAndVehicleToBackend(updatedUser, {
            brand: 'رخش‌یار',
            model: initialPreset.modelName,
            yearLabel: '1402',
            currentKm: 54000,
            technicalNotes: 'ماشین نمونه',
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
          syncProfileAndVehicleToBackend(updatedUser);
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

        syncProfileAndVehicleToBackend(updatedUser, {
          brand: newVehicle.nickname,
          model: newVehicle.modelName,
          yearLabel: newVehicle.yearLabel,
          currentKm: newVehicle.currentKm,
        });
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

      addVehicle: ({ nickname, presetId, yearLabel, currentKm, monthlyKmEstimate }) => {
        const preset =
          VEHICLE_PRESETS.find((p) => p.id === presetId) ??
          VEHICLE_PRESETS[VEHICLE_PRESETS.length - 1];
        const id = `veh-${Date.now()}`;
        const newVehicle: UserVehicle = {
          id,
          nickname: nickname.trim() || preset.modelName,
          presetId: preset.id,
          modelName: preset.modelName,
          yearLabel: yearLabel.trim() || 'نامشخص',
          currentKm: Math.max(0, Math.round(currentKm)),
          monthlyKmEstimate: monthlyKmEstimate ?? 2000,
          lastMileageCheckDate: todayIso(),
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

        syncProfileAndVehicleToBackend(currentAuthUser, {
          brand: newVehicle.nickname,
          model: newVehicle.modelName,
          yearLabel: newVehicle.yearLabel,
          currentKm: newVehicle.currentKm,
        });
      },

      deleteVehicle: (vehicleId) => {
        set((state) => {
          if (state.vehicles.length <= 1) return state;
          const remainingVehicles = state.vehicles.filter((v) => v.id !== vehicleId);
          const nextActiveId =
            state.activeVehicleId === vehicleId
              ? remainingVehicles[0]?.id ?? ''
              : state.activeVehicleId;

          return {
            vehicles: remainingVehicles,
            activeVehicleId: nextActiveId,
            serviceRecords: state.serviceRecords.filter((r) => r.vehicleId !== vehicleId),
            symptomLogs: state.symptomLogs.filter((s) => s.vehicleId !== vehicleId),
            vehicleDocuments: (state.vehicleDocuments ?? []).filter(
              (d) => d.vehicleId !== vehicleId
            ),
          };
        });
      },

      setActiveVehicle: (vehicleId) => {
        if (get().vehicles.some((v) => v.id === vehicleId)) {
          set({ activeVehicleId: vehicleId });
        }
      },

      updateVehicleMileage: (vehicleId, newKm) => {
        const vehicle = get().vehicles.find((v) => v.id === vehicleId);
        if (!vehicle) return { ok: false, error: 'خودرو یافت نشد.' };

        const safeKm = Math.max(0, Math.round(newKm));

        // اجازه اصلاح تخمین به سمت پایین وجود دارد، اما از آخرین کیلومتر تاییدشده (currentKm) کمتر نمی‌شود
        if (safeKm < vehicle.currentKm) {
          return {
            ok: false,
            error: `کیلومتر جدید نمی‌تواند کمتر از آخرین کیلومتر تاییدشده (${vehicle.currentKm.toLocaleString(
              'en-US'
            )} کیلومتر) باشد.`,
          };
        }

        set((state) => ({
          vehicles: state.vehicles.map((v) =>
            v.id === vehicleId
              ? {
                  ...v,
                  currentKm: safeKm,
                  lastMileageCheckDate: todayIso(),
                }
              : v
          ),
        }));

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
        };

        set((prev) => ({
          serviceRecords: [record, ...prev.serviceRecords],
          vehicles: prev.vehicles.map((v) =>
            v.id === vehicleId
              ? {
                  ...v,
                  currentKm: Math.max(v.currentKm, safeKm),
                  lastMileageCheckDate: today,
                }
              : v
          ),
        }));

        return { ok: true };
      },

      deleteServiceRecord: (id) => {
        set((state) => ({
          serviceRecords: state.serviceRecords.filter((item) => item.id !== id),
        }));
      },

      addSymptomLog: ({ vehicleId, title, category, kmAtLog, date, costToman, notes }) => {
        if (!title.trim() && !notes.trim()) return;
        const entry: SymptomLogEntry = {
          id: `sym-${Date.now()}`,
          vehicleId,
          date: date || todayIso(),
          kmAtLog: Math.max(0, Math.round(kmAtLog)),
          title: title.trim() || 'یادداشت خودرو',
          category: category || 'عمومی',
          costToman: costToman && costToman > 0 ? Math.round(costToman) : undefined,
          notes: notes.trim(),
        };
        set((state) => ({
          symptomLogs: [entry, ...state.symptomLogs],
        }));
      },

      deleteSymptomLog: (id) => {
        set((state) => ({
          symptomLogs: state.symptomLogs.filter((item) => item.id !== id),
        }));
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
        const doc: VehicleDocument = {
          id: `doc-${Date.now()}`,
          vehicleId,
          docType,
          title: title.trim(),
          provider: provider?.trim() || undefined,
          expiryJalali: expiryJalali.trim(),
          costToman: costToman && costToman > 0 ? Math.round(costToman) : undefined,
          note: note?.trim() || undefined,
        };
        set((state) => ({
          vehicleDocuments: [doc, ...(state.vehicleDocuments ?? [])],
        }));
      },

      deleteVehicleDocument: (id) => {
        set((state) => ({
          vehicleDocuments: (state.vehicleDocuments ?? []).filter((item) => item.id !== id),
        }));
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
  void syncAllToBackend(API_BASE_URL);
  initAutoRakhshSync(API_BASE_URL);
}

export function getChecklistAllIds(): string[] {
  return TRIP_CHECKLIST_TEMPLATES.map((t) => t.id);
}