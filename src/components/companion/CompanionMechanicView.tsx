import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Car,
  Plus,
  Wrench,
  ClipboardCheck,
  NotebookPen,
  BellRing,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Gauge,
  BookOpen,
  X,
  AlertOctagon,
  Calendar,
  Sparkles,
  ChevronDown,
  PieChart,
  Lock,
} from 'lucide-react';
import {
  getTemplatesForPreset,
  TRIP_CHECKLIST_TEMPLATES,
  VEHICLE_BRANDS,
  VEHICLE_PRESETS,
  type VehicleBrand,
} from '../../data/companionMechanicData';
import { getVehicleEstimatedKm, useCompanionStore } from '../../store/useCompanionStore';
import { getSyncStatusSnapshot, syncAllToBackend } from '../../lib/rakhshStorage';
import { toPersianDigits } from '../../utils/persianFormat';
import type { LessonId } from '../../store/useSimulationStore';
import { DashboardLightsGuide } from './DashboardLightsGuide';
import { CompanionOnboarding } from './CompanionOnboarding';

interface CompanionMechanicViewProps {
  onOpenLesson?: (lessonId: LessonId) => void;
}

type CompanionTab = 'services' | 'dashboard' | 'checklist' | 'symptoms';
type ServiceDateMode = 'today' | 'custom';

const USAGE_RATES = [
  { value: 1000, label: 'کم‌کار (۱,۰۰۰/ماه)' },
  { value: 2000, label: 'معمولی (۲,۰۰۰/ماه)' },
  { value: 3500, label: 'پرکار (۳,۵۰۰/ماه)' },
];

const SYMPTOM_CATEGORIES = [
  'موتور و روانکار',
  'انتقال قدرت و تسمه',
  'ترمز و جلوبندی',
  'برق و خنک‌کاری',
  'بدنه، رنگ و شاسی',
  'تصادف و صافکاری',
  'سایر',
];

function stripEngineCode(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
}

function getVehicleDisplayLabel(vehicle: { nickname: string; modelName: string }): string {
  const cleanModel = stripEngineCode(vehicle.modelName);
  const cleanNick = stripEngineCode(vehicle.nickname);

  if (cleanModel === 'سایر خودروها' && cleanNick) {
    return cleanNick;
  }
  if (!cleanNick || cleanNick === cleanModel) {
    return cleanModel;
  }
  return `${cleanNick} · ${cleanModel}`;
}

function SmoothCollapse({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

function parseNumericDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}

function formatLiveCostInput(raw: string): string {
  const digits = parseNumericDigits(raw);
  if (!digits) return '';
  const num = Number(digits);
  if (Number.isNaN(num)) return '';
  return toPersianDigits(num.toLocaleString('en-US'));
}

function formatToman(amount: number): string {
  return `${toPersianDigits(amount.toLocaleString('en-US'))} تومان`;
}

function formatKm(km: number): string {
  return `${toPersianDigits(km.toLocaleString('en-US'))} کیلومتر`;
}

function isoToJalaliDate(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return toPersianDigits(String(isoDate));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return toPersianDigits(String(isoDate));
  }
}

function daysSince(isoDate: string): number {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function getServiceIntervalMonths(tpl: {
  id: string;
  title: string;
  intervalKm: number;
  intervalMonths?: number;
}): number {
  if (tpl.intervalMonths && tpl.intervalMonths > 0) return tpl.intervalMonths;
  const text = `${tpl.id} ${tpl.title}`;
  if (text.includes('روغن موتور') || text.includes('فیلتر هوا') || text.includes('کابین')) return 6;
  if (text.includes('فیلتر بنزین') || text.includes('صافی')) return 12;
  if (text.includes('شمع') || text.includes('لنت')) return 18;
  if (text.includes('تسمه تایم')) return 36;
  if (
    text.includes('ضدیخ') ||
    text.includes('خنک') ||
    text.includes('گیربکس') ||
    text.includes('واسکازین') ||
    text.includes('هیدرولیک') ||
    text.includes('روغن ترمز')
  ) {
    return 24;
  }
  if (tpl.intervalKm <= 7000) return 6;
  if (tpl.intervalKm <= 15000) return 12;
  if (tpl.intervalKm <= 35000) return 18;
  if (tpl.intervalKm <= 50000) return 24;
  return 36;
}

function formatRemainingTime(days: number): string {
  if (days <= 0) {
    return `${toPersianDigits(String(Math.abs(days)))} روز تاخیر زمانی`;
  }
  if (days >= 45) {
    const months = Math.round(days / 30);
    return `حدود ${toPersianDigits(String(months))} ماه مانده`;
  }
  return `${toPersianDigits(String(days))} روز مانده`;
}

function getTodayJalaliParts(): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date());
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value ?? 1405),
    month: Number(parts.find((p) => p.type === 'month')?.value ?? 1),
    day: Number(parts.find((p) => p.type === 'day')?.value ?? 1),
  };
}

function jalaliToIsoDate(jy: number, jm: number, jd: number): string {
  const j_y = jy - 979;
  const j_m = jm - 1;
  const j_d = jd - 1;
  let j_day_no =
    365 * j_y + Math.floor(j_y / 33) * 8 + Math.floor(((j_y % 33) + 3) / 4);
  for (let i = 0; i < j_m; ++i) {
    j_day_no += i < 6 ? 31 : 30;
  }
  j_day_no += j_d;

  let g_day_no = j_day_no + 79;
  let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
  g_day_no = g_day_no % 146097;

  let leap = true;
  if (g_day_no >= 36525) {
    g_day_no--;
    gy += 100 * Math.floor(g_day_no / 36524);
    g_day_no = g_day_no % 36524;
    if (g_day_no >= 365) g_day_no++;
    else leap = false;
  }

  gy += 4 * Math.floor(g_day_no / 1461);
  g_day_no %= 1461;

  if (g_day_no >= 366) {
    leap = false;
    g_day_no--;
    gy += Math.floor(g_day_no / 365);
    g_day_no = g_day_no % 365;
  }

  const gDaysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (; gm < 12 && g_day_no >= gDaysInMonth[gm]; gm++) {
    g_day_no -= gDaysInMonth[gm];
  }
  const gd = g_day_no + 1;
  return `${gy}-${String(gm + 1).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

function jalaliToApproxDays(year: number, month: number, day: number): number {
  const monthDays = month <= 6 ? (month - 1) * 31 : 6 * 31 + (month - 7) * 30;
  return year * 365 + Math.floor(year / 4) + monthDays + day;
}

function getDaysUntilJalali(expiryJalali: string): number | null {
  const [y, m, d] = expiryJalali.split('/').map(Number);
  if (!y || !m || !d) return null;
  const today = getTodayJalaliParts();
  return jalaliToApproxDays(y, m, d) - jalaliToApproxDays(today.year, today.month, today.day);
}

export function CompanionMechanicView({ onOpenLesson }: CompanionMechanicViewProps) {
  const {
    hasCompletedOnboarding,
    vehicles,
    activeVehicleId,
    serviceRecords,
    symptomLogs,
    vehicleDocuments,
    checkedChecklistIds,
    addVehicle,
    deleteVehicle,
    setActiveVehicle,
    updateVehicleMileage,
    logServiceCompletion,
    addSymptomLog,
    deleteSymptomLog,
    toggleChecklistItem,
    resetChecklist,
  } = useCompanionStore();

  const [activeTab, setActiveTab] = useState<CompanionTab>(
    vehicles.length === 0 ? 'dashboard' : 'services'
  );
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    if (hasCompletedOnboarding && vehicles.length === 0) {
      setActiveTab('dashboard');
    }
  }, [hasCompletedOnboarding, vehicles.length]);

  const [isEditingVehicles, setIsEditingVehicles] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<VehicleBrand>('ایران‌خودرو');
  const [newCarNickname, setNewCarNickname] = useState('');
  const [newCarPresetId, setNewCarPresetId] = useState(VEHICLE_PRESETS[0].id);
  const [customModelName, setCustomModelName] = useState('');
  const [newCarYear, setNewCarYear] = useState('۱۴۰۲');
  const [newCarKm, setNewCarKm] = useState('45000');
  const [newCarMonthlyKm, setNewCarMonthlyKm] = useState<number>(2000);

  const brandModels = useMemo(
    () => VEHICLE_PRESETS.filter((p) => p.brand === selectedBrand),
    [selectedBrand]
  );

  const [editingKm, setEditingKm] = useState(false);
  const [kmInput, setKmInput] = useState('');
  const [kmError, setKmError] = useState('');
  const [showCostBreakdown, setShowCostBreakdown] = useState(false);

  const todayJalali = useMemo(() => getTodayJalaliParts(), []);
  const [loggingTemplateId, setLoggingTemplateId] = useState<string | null>(null);
  const [srvKm, setSrvKm] = useState('');
  const [srvCost, setSrvCost] = useState('');
  const [srvNote, setSrvNote] = useState('');
  const [srvDateMode, setSrvDateMode] = useState<ServiceDateMode>('today');
  const [srvCustomYear, setSrvCustomYear] = useState(String(todayJalali.year));
  const [srvCustomMonth, setSrvCustomMonth] = useState(String(todayJalali.month).padStart(2, '0'));
  const [srvCustomDay, setSrvCustomDay] = useState(String(todayJalali.day).padStart(2, '0'));
  const [srvFormError, setSrvFormError] = useState('');

  const [symTitle, setSymTitle] = useState('');
  const [symCategory, setSymCategory] = useState('موتور و روانکار');
  const [symCost, setSymCost] = useState('');
  const [symNotes, setSymNotes] = useState('');
  const [symError, setSymError] = useState('');

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0] ?? null,
    [vehicles, activeVehicleId]
  );

  const mileageInfo = useMemo(() => {
    if (!activeVehicle) {
      return { confirmedKm: 0, estimatedKm: 0, autoAddedKm: 0, daysSinceCheck: 0 };
    }
    return getVehicleEstimatedKm(activeVehicle);
  }, [activeVehicle]);

  const effectiveKm = mileageInfo.estimatedKm;

  const templates = useMemo(
    () => (activeVehicle ? getTemplatesForPreset(activeVehicle.presetId) : []),
    [activeVehicle]
  );

  const vehicleServices = useMemo(
    () => (activeVehicle ? serviceRecords.filter((r) => r.vehicleId === activeVehicle.id) : []),
    [serviceRecords, activeVehicle]
  );

  const vehicleSymptoms = useMemo(
    () => (activeVehicle ? symptomLogs.filter((s) => s.vehicleId === activeVehicle.id) : []),
    [symptomLogs, activeVehicle]
  );

  const activeDocs = useMemo(
    () =>
      activeVehicle
        ? (vehicleDocuments ?? []).filter((d) => d.vehicleId === activeVehicle.id)
        : [],
    [vehicleDocuments, activeVehicle]
  );

  const costSummary = useMemo(() => {
    const servicesCost = vehicleServices.reduce((acc, r) => acc + r.costToman, 0);
    const symptomsCost = vehicleSymptoms.reduce((acc, s) => acc + (s.costToman ?? 0), 0);
    const docsCost = activeDocs.reduce((acc, d) => acc + (d.costToman ?? 0), 0);
    const totalCost = servicesCost + symptomsCost + docsCost;

    const allDates = [
      ...vehicleServices.map((r) => r.doneAtDate),
      ...vehicleSymptoms.map((s) => s.date),
    ].filter(Boolean);

    let monthsSpan = 1;
    if (allDates.length > 0) {
      const maxDays = Math.max(...allDates.map((d) => daysSince(d)));
      monthsSpan = Math.max(1, Math.round(maxDays / 30));
    }

    const monthlyAvg = Math.round(totalCost / monthsSpan);
    const safeTotal = totalCost > 0 ? totalCost : 1;

    return {
      totalCost,
      servicesCost,
      docsCost,
      symptomsCost,
      servicesPct: totalCost > 0 ? Math.round((servicesCost / safeTotal) * 100) : 0,
      docsPct: totalCost > 0 ? Math.round((docsCost / safeTotal) * 100) : 0,
      symptomsPct: totalCost > 0 ? Math.round((symptomsCost / safeTotal) * 100) : 0,
      monthlyAvg,
      monthsSpan,
    };
  }, [vehicleServices, vehicleSymptoms, activeDocs]);

  const serviceStatuses = useMemo(() => {
    if (!activeVehicle) return [];
    return templates.map((tpl) => {
      const intervalMonths = getServiceIntervalMonths(tpl);
      const lastRecord = vehicleServices.find((r) => r.templateId === tpl.id);

      if (!lastRecord) {
        return {
          tpl,
          intervalMonths,
          lastRecord: null,
          nextDueKm: effectiveKm + tpl.intervalKm,
          remainingKm: null as number | null,
          remainingDays: null as number | null,
          usedPercent: 0,
          isTimeDriven: false,
          isRecentlyServiced: false,
          status: 'unrecorded' as const,
        };
      }

      const nextDueKm = lastRecord.doneAtKm + tpl.intervalKm;
      const remainingKm = nextDueKm - effectiveKm;
      const usedKm = Math.max(0, effectiveKm - lastRecord.doneAtKm);
      const kmPercent = Math.min(100, Math.max(0, Math.round((usedKm / tpl.intervalKm) * 100)));

      const daysPassed = daysSince(lastRecord.doneAtDate);
      const totalIntervalDays = intervalMonths * 30;
      const remainingDays = totalIntervalDays - daysPassed;
      const timePercent = Math.min(
        100,
        Math.max(0, Math.round((daysPassed / totalIntervalDays) * 100))
      );

      const isRecentlyServiced = daysPassed < 14 && usedKm < 500;

      const usedPercent = Math.max(kmPercent, timePercent);
      const isTimeDriven = timePercent > kmPercent;

      const isOverdue = remainingKm <= 0 || remainingDays <= 0;
      const isSoon = !isOverdue && (remainingKm <= tpl.warningKm || remainingDays <= 20);

      const status = isOverdue
        ? ('overdue' as const)
        : isSoon
        ? ('soon' as const)
        : ('ok' as const);

      return {
        tpl,
        intervalMonths,
        lastRecord,
        nextDueKm,
        remainingKm,
        remainingDays,
        usedPercent,
        isTimeDriven,
        isRecentlyServiced,
        status,
      };
    });
  }, [templates, vehicleServices, activeVehicle, effectiveKm]);

  const urgentReminders = useMemo(() => {
    if (!activeVehicle) return [];
    const list: Array<{ text: string; urgent: boolean }> = [];

    activeDocs.forEach((doc) => {
      const diffDays = getDaysUntilJalali(doc.expiryJalali);
      if (diffDays === null) return;
      if (diffDays < 0) {
        list.push({
          text: `اعتبار «${doc.title}» ${toPersianDigits(Math.abs(diffDays))} روز پیش منقضی شده است.`,
          urgent: true,
        });
      } else if (diffDays <= 30) {
        list.push({
          text: `تا انقضای «${doc.title}» فقط ${toPersianDigits(diffDays)} روز باقی مانده است.`,
          urgent: diffDays <= 7,
        });
      }
    });

    serviceStatuses.forEach((item) => {
      if (item.status === 'overdue') {
        list.push({
          text: `موعد «${item.tpl.title}» (${
            item.isTimeDriven ? 'از نظر زمانی' : 'از نظر کیلومتر تخمینی'
          }) رسیده یا گذشته است.`,
          urgent: true,
        });
      } else if (item.status === 'soon') {
        const detail =
          item.isTimeDriven && item.remainingDays !== null
            ? formatRemainingTime(item.remainingDays)
            : item.remainingKm !== null
            ? `حدود ${formatKm(item.remainingKm)} مانده`
            : '';
        list.push({
          text: `تا موعد «${item.tpl.title}» ${detail} است.`,
          urgent: false,
        });
      }
    });

    return list;
  }, [activeDocs, serviceStatuses, activeVehicle]);

  const startVehicleLongPress = () => {
    if (vehicles.length <= 1) return;
    longPressTriggeredRef.current = false;
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setIsEditingVehicles(true);
    }, 450);
  };

  const cancelVehicleLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleVehicleClick = (vehicleId: string) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (isEditingVehicles) return;
    setActiveVehicle(vehicleId);
  };

  const handleDeleteVehicle = (vehicleId: string) => {
    deleteVehicle(vehicleId);
    if (vehicles.length <= 2) {
      setIsEditingVehicles(false);
    }
  };

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const isOtherCar = selectedBrand === 'سایر' || newCarPresetId === 'other-car';
    const trimmedCustom = customModelName.trim();
    if (isOtherCar && !trimmedCustom) return;

    const effectiveNickname = isOtherCar
      ? newCarNickname.trim() || trimmedCustom
      : newCarNickname.trim();

    addVehicle({
      nickname: effectiveNickname,
      presetId: isOtherCar ? 'other-car' : newCarPresetId,
      yearLabel: newCarYear,
      currentKm: Number(newCarKm) || 0,
      monthlyKmEstimate: newCarMonthlyKm,
    });
    setNewCarNickname('');
    setCustomModelName('');
    setShowAddVehicle(false);
    setIsEditingVehicles(false);
    setActiveTab('services');
  };

  const handleSaveKm = () => {
    if (!activeVehicle) return;
    const parsed = Number(kmInput);
    if (Number.isNaN(parsed)) return;

    const result = updateVehicleMileage(activeVehicle.id, parsed);
    if (!result.ok) {
      setKmError(result.error ?? 'عدد معتبر نیست');
      return;
    }
    setKmError('');
    setEditingKm(false);
  };

  const handleStepKm = (delta: number) => {
    if (!activeVehicle) return;
    updateVehicleMileage(activeVehicle.id, effectiveKm + delta);
  };

  const handleLogService = (templateId: string) => {
    if (!activeVehicle) return;

    let doneAtDate = new Date().toISOString().slice(0, 10);
    if (srvDateMode === 'custom') {
      const y = Number(srvCustomYear) || todayJalali.year;
      const m = Math.min(12, Math.max(1, Number(srvCustomMonth) || 1));
      const d = Math.min(31, Math.max(1, Number(srvCustomDay) || 1));
      doneAtDate = jalaliToIsoDate(y, m, d);
    }

    const result = logServiceCompletion({
      vehicleId: activeVehicle.id,
      templateId,
      doneAtKm: Number(srvKm) || effectiveKm,
      doneAtDate,
      costToman: Number(srvCost) || 0,
      note: srvNote,
    });

    if (!result.ok) {
      setSrvFormError(result.error ?? 'خطا در ثبت سرویس');
      return;
    }

    setSrvFormError('');
    setLoggingTemplateId(null);
    setSrvKm('');
    setSrvCost('');
    setSrvNote('');
    setSrvDateMode('today');
  };

  const handleAddSymptom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle) return;
    if (!symTitle.trim() && !symNotes.trim()) {
      setSymError('لطفاً عنوان یا توضیح مورد را وارد کنید.');
      return;
    }

    const rawCost = Number(symCost);
    if (symCost.trim() !== '' && (!rawCost || rawCost < 10000)) {
      setSymError('در صورت ثبت هزینه واقعی، مبلغ را دقیق و حداقل ۱۰,۰۰۰ تومان وارد کنید (یا خالی بگذارید).');
      return;
    }

    setSymError('');
    addSymptomLog({
      vehicleId: activeVehicle.id,
      title: symTitle,
      category: symCategory,
      kmAtLog: effectiveKm,
      date: new Date().toISOString().slice(0, 10),
      costToman: rawCost >= 10000 ? rawCost : undefined,
      notes: symNotes,
    });
    setSymTitle('');
    setSymCost('');
    setSymNotes('');
  };

  const checklistGroups: Array<'پیش از سفر بین‌شهری' | 'فصلی و دوره‌ای'> = [
    'پیش از سفر بین‌شهری',
    'فصلی و دوره‌ای',
  ];

  const parsedSrvCost = Number(srvCost);
  const parsedSymCost = Number(symCost);

  if (!hasCompletedOnboarding) {
    return <CompanionOnboarding />;
  }

  return (
    <div dir="rtl" className="mx-auto max-w-3xl space-y-4 p-3.5 pb-12 text-[#ececee] sm:space-y-5 sm:p-4">
      <style>{`
        @keyframes vehicle-jiggle {
          0%, 100% { transform: rotate(-0.6deg); }
          50% { transform: rotate(0.6deg); }
        }
        .animate-vehicle-jiggle {
          animation: vehicle-jiggle 0.6s ease-in-out infinite;
        }
        @keyframes companion-tab-enter {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-tab-enter {
          animation: companion-tab-enter 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* هدر و انتخاب خودرو */}
      <SmoothCollapse isOpen={activeTab !== 'dashboard'}>
        <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#18191b]/90 p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d97724]/15 text-[#d97724]">
                <Car size={17} />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-medium text-[#ececee] sm:text-base">رخش‌نیک</h1>
                <p className="truncate text-[11px] text-[#9c9ea4]">دستیار هوشمند خودرو</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await syncAllToBackend();
                  const storeState = useCompanionStore.getState();
                  const ownerId = storeState.authUser?.identifier;
                  if (ownerId && storeState.authUser?.method !== 'guest') {
                    await storeState.pullFromBackend(ownerId);
                  }
                  setSyncTick((t) => t + 1);
                }}
                title="همگام‌سازی وضعیت با سرور"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#121314] px-2 py-1.5 text-[10px] text-[#9c9ea4] transition-colors hover:border-white/25 hover:text-[#ececee]"
              >
                {(() => {
                  void syncTick;
                  const snap = getSyncStatusSnapshot();
                  if (!snap.online) {
                    return <span className="text-amber-400">آفلاین</span>;
                  }
                  if (snap.hasPending) {
                    return <span className="text-[#38bdf8]">در صف همگام‌سازی</span>;
                  }
                  return <span className="text-emerald-400">همگام</span>;
                })()}
              </button>

              {isEditingVehicles && (
                <button
                  type="button"
                  onClick={() => setIsEditingVehicles(false)}
                  className="rounded-lg bg-[#d97724] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#c2661c]"
                >
                  اتمام
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsEditingVehicles(false);
                  setShowAddVehicle((v) => !v);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#202225] px-2.5 py-1.5 text-[11px] font-medium text-[#ececee] transition-colors hover:border-[#d97724]/60"
              >
                <Plus size={13} />
                <span>{showAddVehicle ? 'بستن' : 'افزودن خودرو'}</span>
              </button>
            </div>
          </div>

          {/* لیست خودروهای کاربر */}
          {vehicles.length > 0 && activeVehicle && (
            <div className="space-y-1.5">
              <div className="flex flex-nowrap gap-2 overflow-x-auto pt-2 pb-1 sm:flex-wrap sm:overflow-visible">
                {vehicles.map((veh, idx) => {
                  const isActive = veh.id === activeVehicle.id;
                  const canDelete = isEditingVehicles && vehicles.length > 1;
                  return (
                    <div
                      key={veh.id}
                      style={canDelete ? { animationDelay: `${idx * 45}ms` } : undefined}
                      className={`relative shrink-0 select-none ${
                        canDelete ? 'animate-vehicle-jiggle' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onPointerDown={startVehicleLongPress}
                        onPointerUp={cancelVehicleLongPress}
                        onPointerLeave={cancelVehicleLongPress}
                        onPointerCancel={cancelVehicleLongPress}
                        onContextMenu={(e) => e.preventDefault()}
                        onClick={() => handleVehicleClick(veh.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors sm:text-xs ${
                          isActive
                            ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                            : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4] hover:text-[#ececee]'
                        }`}
                      >
                        {getVehicleDisplayLabel(veh)}
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteVehicle(veh.id);
                          }}
                          aria-label={`حذف ${getVehicleDisplayLabel(veh)}`}
                          className="absolute -top-2 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#18191b] bg-red-500 text-white shadow-md transition-transform hover:scale-110 active:scale-95"
                        >
                          <X size={11} strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {vehicles.length > 1 && !isEditingVehicles && (
                <div className="text-[10px] text-[#686a70]">
                  برای حذف خودرو، انگشت خود را روی نام آن نگه دارید.
                </div>
              )}
            </div>
          )}

          {/* فرم افزودن خودروی جدید */}
          <SmoothCollapse isOpen={showAddVehicle}>
            <form
              onSubmit={handleAddVehicle}
              className="mt-1 space-y-3.5 rounded-xl border border-white/[0.08] bg-[#121314] p-3.5"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#9c9ea4]">۱. انتخاب خودروساز</div>
                <div className="flex flex-wrap gap-1.5">
                  {VEHICLE_BRANDS.map((brand) => {
                    const active = selectedBrand === brand;
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => {
                          setSelectedBrand(brand);
                          const firstModel = VEHICLE_PRESETS.find((p) => p.brand === brand);
                          if (firstModel) setNewCarPresetId(firstModel.id);
                          setCustomModelName('');
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          active
                            ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                            : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
                        }`}
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#9c9ea4]">
                  {selectedBrand === 'سایر'
                    ? '۲. نام خودروی خود را وارد کنید'
                    : '۲. انتخاب مدل خودرو'}
                </div>

                {selectedBrand === 'سایر' ? (
                  <input
                    type="text"
                    required
                    placeholder="مثلاً: مزدا ۳، جک S5، تیگو ۷..."
                    value={customModelName}
                    onChange={(e) => setCustomModelName(e.target.value)}
                    className="w-full rounded-lg border border-[#d97724]/50 bg-[#18191b] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                  />
                ) : (
                  <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {brandModels.map((model) => {
                      const isSelected = newCarPresetId === model.id;
                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => setNewCarPresetId(model.id)}
                          className={`rounded-lg border p-2 text-right transition-colors ${
                            isSelected
                              ? 'border-[#d97724] bg-[#202225] text-[#ececee]'
                              : 'border-white/[0.06] bg-[#18191b] text-[#9c9ea4] hover:border-white/15 hover:text-[#ececee]'
                          }`}
                        >
                          <div className="text-xs font-medium">{stripEngineCode(model.modelName)}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#9c9ea4]">۳. میانگین کارکرد ماهانه</div>
                <div className="flex flex-wrap gap-1.5">
                  {USAGE_RATES.map((rate) => {
                    const active = newCarMonthlyKm === rate.value;
                    return (
                      <button
                        key={rate.value}
                        type="button"
                        onClick={() => setNewCarMonthlyKm(rate.value)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                          active
                            ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                            : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
                        }`}
                      >
                        {rate.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="نام دلخواه (مثلاً ماشین خودم)"
                  value={newCarNickname}
                  onChange={(e) => setNewCarNickname(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#18191b] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
                <input
                  type="text"
                  placeholder="سال ساخت (مثلاً ۱۴۰۲)"
                  value={newCarYear}
                  onChange={(e) => setNewCarYear(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#18191b] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
                <input
                  type="number"
                  placeholder="کیلومتر فعلی (مثلاً 65000)"
                  value={newCarKm}
                  onChange={(e) => setNewCarKm(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#18191b] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddVehicle(false)}
                  className="rounded-lg px-3 py-1.5 text-xs text-[#9c9ea4] hover:text-[#ececee]"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#d97724] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#c2661c]"
                >
                  ذخیره خودرو
                </button>
              </div>
            </form>
          </SmoothCollapse>

          {/* نوار تایید یا اصلاح تخمین خودکار */}
          <SmoothCollapse isOpen={Boolean(activeVehicle) && mileageInfo.autoAddedKm > 0}>
            {activeVehicle && mileageInfo.autoAddedKm > 0 && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 text-xs leading-5 text-[#ececee]">
                  <Sparkles size={15} className="mt-0.5 shrink-0 text-[#38bdf8]" />
                  <span>
                    طی{' '}
                    <strong>{toPersianDigits(String(mileageInfo.daysSinceCheck))} روز</strong>{' '}
                    گذشته، برنامه{' '}
                    <strong className="text-[#38bdf8]">
                      +{formatKm(mileageInfo.autoAddedKm)}
                    </strong>{' '}
                    تخمین زده است (آخرین تاییدشده: {formatKm(mileageInfo.confirmedKm)}).
                  </span>
                </div>
                <div className="flex shrink-0 items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateVehicleMileage(activeVehicle.id, mileageInfo.estimatedKm)}
                    className="rounded-lg bg-[#38bdf8] px-3 py-1.5 text-[11px] font-medium text-[#0c0d0e] transition-colors hover:bg-[#7dd3fc]"
                  >
                    تایید عدد تخمینی
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKmError('');
                      setKmInput(String(mileageInfo.estimatedKm));
                      setEditingKm(true);
                    }}
                    className="rounded-lg border border-white/15 bg-[#18191b] px-2.5 py-1.5 text-[11px] text-[#ececee] hover:border-white/30"
                  >
                    اصلاح عدد
                  </button>
                </div>
              </div>
            )}
          </SmoothCollapse>

          {/* کارت خلاصه خودروی فعال */}
          {activeVehicle && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col justify-between gap-2 rounded-xl bg-[#121314] p-2.5 sm:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9c9ea4]">
                      <Gauge size={13} className="shrink-0 text-[#38bdf8]" />
                      <span>
                        {mileageInfo.autoAddedKm > 0 ? 'کیلومتر تخمینی' : 'کیلومتر فعلی'}
                      </span>
                    </div>
                    {editingKm ? (
                      <button
                        type="button"
                        onClick={handleSaveKm}
                        className="rounded bg-[#d97724] px-2 py-0.5 text-[10px] font-medium text-white"
                      >
                        ثبت
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setKmError('');
                          setKmInput(String(effectiveKm));
                          setEditingKm(true);
                        }}
                        className="text-[10px] text-[#38bdf8] hover:underline"
                      >
                        ویرایش
                      </button>
                    )}
                  </div>

                  {editingKm ? (
                    <div className="space-y-1">
                      <input
                        type="number"
                        value={kmInput}
                        onChange={(e) => {
                          setKmInput(e.target.value);
                          if (kmError) setKmError('');
                        }}
                        className="w-full rounded border border-[#d97724] bg-[#18191b] px-2 py-1 text-xs text-[#ececee] outline-none"
                      />
                      <div className="text-[10px] text-[#9c9ea4]">
                        حداقل مجاز: {formatKm(mileageInfo.confirmedKm)}
                      </div>
                      {kmError && <div className="text-[10px] text-red-400">{kmError}</div>}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div>
                        <strong className="block text-xs font-medium text-[#ececee] tabular-nums sm:text-sm">
                          {formatKm(effectiveKm)}
                        </strong>
                        {mileageInfo.autoAddedKm > 0 && (
                          <span className="text-[10px] text-[#38bdf8] tabular-nums">
                            تاییدشده: {formatKm(mileageInfo.confirmedKm)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepKm(500)}
                          className="rounded-md border border-white/10 bg-[#18191b] px-2 py-0.5 text-[10px] font-medium text-[#38bdf8] tabular-nums transition-colors hover:border-[#38bdf8]/50 active:scale-95"
                        >
                          +۵۰۰
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStepKm(1000)}
                          className="rounded-md border border-white/10 bg-[#18191b] px-2 py-0.5 text-[10px] font-medium text-[#38bdf8] tabular-nums transition-colors hover:border-[#38bdf8]/50 active:scale-95"
                        >
                          +۱,۰۰۰
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* کارت مجموع هزینه‌ها با قابلیت باز کردن جزئیات */}
                <button
                  type="button"
                  onClick={() => setShowCostBreakdown((v) => !v)}
                  className="flex flex-col justify-between gap-1.5 rounded-xl border border-transparent bg-[#121314] p-2.5 text-right transition-colors hover:border-white/10 sm:p-3"
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9c9ea4]">
                      <Wallet size={13} className="shrink-0 text-emerald-400" />
                      <span>مجموع هزینه‌ها</span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-[#9c9ea4]">
                      <span>تفکیک</span>
                      <ChevronDown
                        size={12}
                        className={`transition-transform duration-200 ${
                          showCostBreakdown ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <strong className="block text-xs font-medium text-emerald-300 tabular-nums sm:text-sm">
                      {formatToman(costSummary.totalCost)}
                    </strong>
                    <div className="text-[10px] text-[#9c9ea4] tabular-nums">
                      میانگین ماهانه: {formatToman(costSummary.monthlyAvg)}
                    </div>
                  </div>
                </button>
              </div>

              {/* پنل بازشونده تفکیک هزینه‌ها و میانگین ماهانه */}
              <SmoothCollapse isOpen={showCostBreakdown}>
                <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314] p-3">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#ececee]">
                      <PieChart size={13} className="text-emerald-400" />
                      <span>تفکیک هزینه‌های ثبت‌شده</span>
                    </span>
                    <span className="text-[10px] text-[#9c9ea4] tabular-nums">
                      میانگین ({toPersianDigits(String(costSummary.monthsSpan))} ماه):{' '}
                      <strong className="text-emerald-300">
                        {formatToman(costSummary.monthlyAvg)}
                      </strong>
                    </span>
                  </div>

                  <div className="space-y-2 text-[11px] tabular-nums">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#9c9ea4]">
                          سرویس‌های مصرفی ({toPersianDigits(String(costSummary.servicesPct))}٪)
                        </span>
                        <strong className="font-medium text-[#ececee]">
                          {formatToman(costSummary.servicesCost)}
                        </strong>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          style={{ width: `${costSummary.servicesPct}%` }}
                          className="h-full rounded-full bg-[#d97724] transition-all duration-300"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#9c9ea4]">
                          بیمه و معاینه فنی ({toPersianDigits(String(costSummary.docsPct))}٪)
                        </span>
                        <strong className="font-medium text-[#ececee]">
                          {formatToman(costSummary.docsCost)}
                        </strong>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          style={{ width: `${costSummary.docsPct}%` }}
                          className="h-full rounded-full bg-[#38bdf8] transition-all duration-300"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[#9c9ea4]">
                          تعمیرات، بدنه و علائم ({toPersianDigits(String(costSummary.symptomsPct))}٪)
                        </span>
                        <strong className="font-medium text-[#ececee]">
                          {formatToman(costSummary.symptomsCost)}
                        </strong>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          style={{ width: `${costSummary.symptomsPct}%` }}
                          className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </SmoothCollapse>
            </div>
          )}
        </div>
      </SmoothCollapse>

      {/* نوار یادآورهای هوشمند */}
      <SmoothCollapse
        isOpen={activeTab !== 'dashboard' && Boolean(activeVehicle) && urgentReminders.length > 0}
      >
        {activeVehicle && (
          <div className="space-y-1.5 rounded-xl border border-[#d97724]/30 bg-[#d97724]/10 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#f59e0b]">
              <BellRing size={14} />
              <span>یادآورهای فعال برای {getVehicleDisplayLabel(activeVehicle)}</span>
            </div>
            <ul className="space-y-1 text-xs leading-5 text-[#ececee]/90">
              {urgentReminders.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.urgent ? 'bg-red-400' : 'bg-[#d97724]'
                    }`}
                  />
                  <span className={item.urgent ? 'text-red-200' : ''}>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </SmoothCollapse>

      {/* تب‌های اصلی */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-[#18191b] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('services')}
          className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-2 text-[11px] font-medium transition-all duration-200 sm:gap-1.5 sm:text-xs ${
            activeTab === 'services'
              ? 'bg-[#202225] text-[#ececee] shadow-sm'
              : 'text-[#9c9ea4] hover:text-[#ececee]'
          }`}
        >
          <Wrench size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" />
          <span>سرویس‌ها</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setIsEditingVehicles(false);
            setActiveTab('dashboard');
          }}
          className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-2 text-[11px] font-medium transition-all duration-200 sm:gap-1.5 sm:text-xs ${
            activeTab === 'dashboard'
              ? 'bg-[#202225] text-[#ececee] shadow-sm'
              : 'text-[#9c9ea4] hover:text-[#ececee]'
          }`}
        >
          <AlertOctagon size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" />
          <span>پشت آمپر</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('checklist')}
          className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-2 text-[11px] font-medium transition-all duration-200 sm:gap-1.5 sm:text-xs ${
            activeTab === 'checklist'
              ? 'bg-[#202225] text-[#ececee] shadow-sm'
              : 'text-[#9c9ea4] hover:text-[#ececee]'
          }`}
        >
          <ClipboardCheck size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" />
          <span>چک‌لیست</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('symptoms')}
          className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-2 text-[11px] font-medium transition-all duration-200 sm:gap-1.5 sm:text-xs ${
            activeTab === 'symptoms'
              ? 'bg-[#202225] text-[#ececee] shadow-sm'
              : 'text-[#9c9ea4] hover:text-[#ececee]'
          }`}
        >
          <NotebookPen size={12} className="shrink-0 sm:h-3.5 sm:w-3.5" />
          <span>علائم</span>
        </button>
      </div>

      {/* محتوای تب فعال */}
      <div key={activeTab} className="animate-tab-enter">
        {/* تب ۱: سرویس‌های دوره‌ای و هزینه‌ها */}
        {activeTab === 'services' &&
          (!activeVehicle ? (
            <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#18191b]/80 p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#202225] text-[#9c9ea4]">
                <Car size={20} />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-[#ececee]">هنوز خودرویی ثبت نکرده‌اید</div>
                <p className="text-xs leading-6 text-[#9c9ea4]">
                  هر زمان خودرویی اضافه کنید، برنامه تعویض روغن، لنت و تسمه‌ها بر اساس کیلومتر یا
                  زمان برایتان محاسبه می‌شود.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddVehicle(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d97724] px-4 py-2 text-xs font-medium text-white hover:bg-[#c2661c]"
              >
                <Plus size={14} />
                <span>ثبت اولین خودرو</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {serviceStatuses.map(
                ({
                  tpl,
                  intervalMonths,
                  lastRecord,
                  nextDueKm,
                  remainingKm,
                  remainingDays,
                  usedPercent,
                  isTimeDriven,
                  isRecentlyServiced,
                  status,
                }) => {
                  const isLogging = loggingTemplateId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#18191b]/80 p-3.5 sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-medium text-[#ececee]">{tpl.title}</span>
                            <span className="rounded bg-[#202225] px-2 py-0.5 text-[10px] text-[#9c9ea4]">
                              هر {formatKm(tpl.intervalKm)} یا{' '}
                              {toPersianDigits(String(intervalMonths))} ماه
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {status === 'overdue' && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-red-500/15 px-2 py-0.5 text-[11px] text-red-400">
                              <AlertTriangle size={11} />
                              نیاز به سرویس
                            </span>
                          )}
                          {status === 'soon' && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#d97724]/20 px-2 py-0.5 text-[11px] text-[#f59e0b]">
                              نزدیک به موعد
                            </span>
                          )}
                          {status === 'ok' && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-400">
                              <CheckCircle2 size={11} />
                              سالم
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs leading-5 text-[#9c9ea4]">{tpl.standardNote}</p>

                      {/* نوار پیشرفت ترکیبی */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-[#9c9ea4] tabular-nums">
                          <span>
                            میزان مصرف دوره{' '}
                            {lastRecord
                              ? `(${isTimeDriven ? 'معیار زمان' : 'معیار کیلومتر'})`
                              : ''}
                          </span>
                          <span>
                            {lastRecord ? `${toPersianDigits(String(usedPercent))}٪` : 'ثبت‌نشده'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            style={{
                              width: !lastRecord
                                ? '0%'
                                : status === 'overdue'
                                ? '100%'
                                : `${Math.max(5, usedPercent)}%`,
                            }}
                            className={`h-full rounded-full transition-all duration-500 ease-out ${
                              status === 'overdue'
                                ? 'bg-red-500'
                                : status === 'soon'
                                ? 'bg-[#f59e0b]'
                                : 'bg-emerald-400'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 rounded-lg bg-[#121314] p-2.5 text-[11px] text-[#9c9ea4] sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          {lastRecord ? (
                            <>
                              <div>
                                آخرین سرویس:{' '}
                                <strong className="text-[#ececee]">
                                  {formatKm(lastRecord.doneAtKm)}
                                </strong>{' '}
                                ({formatToman(lastRecord.costToman)})
                              </div>
                              <div>
                                موعد بعدی:{' '}
                                <strong className="text-[#38bdf8]">{formatKm(nextDueKm)}</strong>{' '}
                                {remainingKm !== null &&
                                  (remainingKm > 0
                                    ? `(${formatKm(remainingKm)} مانده${
                                        remainingDays !== null
                                          ? ` · ${formatRemainingTime(remainingDays)}`
                                          : ''
                                      })`
                                    : `(${formatKm(Math.abs(remainingKm))} عقب‌افتاده${
                                        remainingDays !== null
                                          ? ` · ${formatRemainingTime(remainingDays)}`
                                          : ''
                                      })`)}
                              </div>
                            </>
                          ) : (
                            <span>هنوز سابقه‌ای برای این سرویس ثبت نشده است.</span>
                          )}
                        </div>

                        {isRecentlyServiced && !isLogging ? (
                          <div
                            title="برای جلوگیری از ثبت تکراری، تا ۱۴ روز یا ۵۰۰ کیلومتر بعد از تعویض امکان ثبت مجدد وجود ندارد"
                            className="inline-flex shrink-0 items-center gap-1 self-end rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300 sm:self-center"
                          >
                            <Lock size={11} />
                            <span>تازه سرویس شده</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSrvFormError('');
                              if (isLogging) {
                                setLoggingTemplateId(null);
                              } else {
                                setLoggingTemplateId(tpl.id);
                                setSrvKm(String(effectiveKm));
                                setSrvCost('');
                                setSrvNote('');
                                setSrvDateMode('today');
                                setSrvCustomYear(String(todayJalali.year));
                                setSrvCustomMonth(String(todayJalali.month).padStart(2, '0'));
                                setSrvCustomDay(String(todayJalali.day).padStart(2, '0'));
                              }
                            }}
                            className="shrink-0 self-end rounded-lg border border-white/10 bg-[#202225] px-3 py-1.5 text-[11px] font-medium text-[#ececee] transition-colors hover:border-[#d97724] sm:self-center"
                          >
                            {isLogging ? 'بستن' : 'ثبت انجام سرویس'}
                          </button>
                        )}
                      </div>

                      {/* فرم ثبت انجام سرویس */}
                      <SmoothCollapse isOpen={isLogging}>
                        <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#121314] p-3">
                          <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-[11px] text-[#9c9ea4]">
                              <Calendar size={12} className="text-[#f59e0b]" />
                              <span>زمان تعویض قطعه:</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSrvDateMode('today');
                                  setSrvFormError('');
                                }}
                                className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
                                  srvDateMode === 'today'
                                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                                    : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
                                }`}
                              >
                                امروز عوض کردم
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSrvDateMode('custom');
                                  setSrvFormError('');
                                }}
                                className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
                                  srvDateMode === 'custom'
                                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                                    : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
                                }`}
                              >
                                تاریخ دیگری (قبلاً)
                              </button>
                            </div>

                            <SmoothCollapse isOpen={srvDateMode === 'custom'}>
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                <input
                                  type="number"
                                  placeholder="روز"
                                  min={1}
                                  max={31}
                                  value={srvCustomDay}
                                  onChange={(e) => setSrvCustomDay(e.target.value)}
                                  className="h-8 rounded-lg border border-white/10 bg-[#18191b] px-2 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                                />
                                <input
                                  type="number"
                                  placeholder="ماه"
                                  min={1}
                                  max={12}
                                  value={srvCustomMonth}
                                  onChange={(e) => setSrvCustomMonth(e.target.value)}
                                  className="h-8 rounded-lg border border-white/10 bg-[#18191b] px-2 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                                />
                                <input
                                  type="number"
                                  placeholder="سال (۱۴۰۵)"
                                  min={1395}
                                  max={1420}
                                  value={srvCustomYear}
                                  onChange={(e) => setSrvCustomYear(e.target.value)}
                                  className="h-8 rounded-lg border border-white/10 bg-[#18191b] px-2 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                                />
                              </div>
                            </SmoothCollapse>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              type="number"
                              placeholder="کیلومتر زمان تعویض"
                              value={srvKm}
                              onChange={(e) => {
                                setSrvKm(e.target.value);
                                if (srvFormError) setSrvFormError('');
                              }}
                              className="h-9 rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                            />
                            <div className="space-y-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                dir="ltr"
                                placeholder="هزینه (تومان)"
                                value={formatLiveCostInput(srvCost)}
                                onChange={(e) => setSrvCost(parseNumericDigits(e.target.value))}
                                className="h-9 w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-right text-xs text-[#ececee] tabular-nums outline-none focus:border-[#d97724]"
                              />
                              {srvCost.trim() !== '' &&
                                !Number.isNaN(parsedSrvCost) &&
                                parsedSrvCost > 0 && (
                                  <div className="px-1 text-[10px] font-medium text-emerald-300 tabular-nums">
                                    {formatToman(parsedSrvCost)}
                                  </div>
                                )}
                            </div>
                            <input
                              type="text"
                              placeholder="توضیح (مثلاً برند روغن/لنت)"
                              value={srvNote}
                              onChange={(e) => setSrvNote(e.target.value)}
                              className="h-9 rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                            />
                          </div>

                          {srvFormError && (
                            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
                              {srvFormError}
                            </div>
                          )}

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleLogService(tpl.id)}
                              className="rounded-lg bg-[#d97724] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#c2661c]"
                            >
                              ذخیره در سابقه سرویس
                            </button>
                          </div>
                        </div>
                      </SmoothCollapse>
                    </div>
                  );
                }
              )}
            </div>
          ))}

        {/* تب ۲: راهنمای چراغ‌های پشت آمپر */}
        {activeTab === 'dashboard' && <DashboardLightsGuide onOpenLesson={onOpenLesson} />}

        {/* تب ۳: چک‌لیست پیش از سفر و فصلی */}
        {activeTab === 'checklist' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#18191b]/80 px-4 py-3">
              <span className="text-xs text-[#9c9ea4]">
                تکمیل‌شده:{' '}
                <strong className="text-[#ececee]">
                  {toPersianDigits(checkedChecklistIds.length)} از{' '}
                  {toPersianDigits(TRIP_CHECKLIST_TEMPLATES.length)}
                </strong>
              </span>
              <button
                type="button"
                onClick={resetChecklist}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#202225] px-3 py-1.5 text-xs text-[#9c9ea4] hover:text-[#ececee]"
              >
                <RotateCcw size={13} />
                <span>ریست برای سفر جدید</span>
              </button>
            </div>

            {checklistGroups.map((groupName) => (
              <div
                key={groupName}
                className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#18191b]/80 p-3.5 sm:p-4"
              >
                <h2 className="text-xs font-medium text-[#d97724]">{groupName}</h2>
                <div className="space-y-2">
                  {TRIP_CHECKLIST_TEMPLATES.filter((t) => t.group === groupName).map((item) => {
                    const checked = checkedChecklistIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-lg bg-[#121314] p-3"
                      >
                        <label className="flex cursor-pointer items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleChecklistItem(item.id)}
                            className="mt-1 h-4 w-4 accent-[#d97724]"
                          />
                          <div className="space-y-0.5">
                            <div
                              className={`text-xs font-medium transition-colors ${
                                checked ? 'text-[#686a70] line-through' : 'text-[#ececee]'
                              }`}
                            >
                              {item.title}
                            </div>
                            <p className="text-[11px] leading-5 text-[#9c9ea4]">{item.tip}</p>
                          </div>
                        </label>

                        {onOpenLesson && item.relatedLessonId && (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(item.relatedLessonId as LessonId)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-[#202225] px-2 py-1 text-[10px] text-[#38bdf8] hover:border-[#38bdf8]/50"
                          >
                            <BookOpen size={11} />
                            <span>درس مرتبط</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* تب ۴: دفترچه علائم، بدنه و تعمیرات */}
        {activeTab === 'symptoms' &&
          (!activeVehicle ? (
            <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#18191b]/80 p-6 text-center">
              <div className="text-sm font-medium text-[#ececee]">
                دفترچه علائم و بدنه مخصوص خودروی ثبت‌شده است
              </div>
              <p className="text-xs leading-6 text-[#9c9ea4]">
                برای ثبت صداها، موارد بدنه/شاسی یا تعمیرات خودروی خودتان، ابتدا از بالای صفحه یک
                خودرو اضافه کنید.
              </p>
              <button
                type="button"
                onClick={() => setShowAddVehicle(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d97724] px-4 py-2 text-xs font-medium text-white hover:bg-[#c2661c]"
              >
                <Plus size={14} />
                <span>افزودن خودرو</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <form
                onSubmit={handleAddSymptom}
                className="space-y-3 rounded-xl border border-white/[0.08] bg-[#18191b]/80 p-3.5 sm:p-4"
              >
                <div className="text-xs font-medium text-[#ececee]">
                  ثبت علامت، صدا، مورد بدنه/شاسی یا تعمیر
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="عنوان (مثلاً صدای تق‌تق یا رنگ گلگیر)"
                    value={symTitle}
                    onChange={(e) => {
                      setSymTitle(e.target.value);
                      if (symError) setSymError('');
                    }}
                    className="h-9 rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                  />
                  <select
                    value={symCategory}
                    onChange={(e) => setSymCategory(e.target.value)}
                    className="h-9 rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                  >
                    {SYMPTOM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div className="space-y-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      placeholder="هزینه قطعی پرداخت‌شده (اختیاری)"
                      value={formatLiveCostInput(symCost)}
                      onChange={(e) => {
                        setSymCost(parseNumericDigits(e.target.value));
                        if (symError) setSymError('');
                      }}
                      className="h-9 w-full rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-right text-xs text-[#ececee] tabular-nums outline-none focus:border-[#d97724]"
                    />
                    {symCost.trim() !== '' &&
                      !Number.isNaN(parsedSymCost) &&
                      parsedSymCost >= 10000 && (
                        <div className="px-1 text-[10px] font-medium text-emerald-300 tabular-nums">
                          {formatToman(parsedSymCost)}
                        </div>
                      )}
                  </div>
                </div>
                <textarea
                  rows={2}
                  placeholder="جزئیات بیشتر (محل صدا/ضربه، وضعیت رنگ یا جوشکاری شاسی، اقدام انجام‌شده...)"
                  value={symNotes}
                  onChange={(e) => {
                    setSymNotes(e.target.value);
                    if (symError) setSymError('');
                  }}
                  className="w-full rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
                {symError && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-300">
                    {symError}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#d97724] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#c2661c]"
                  >
                    افزودن به دفترچه
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {vehicleSymptoms.length === 0 ? (
                  <div className="rounded-xl border border-white/[0.08] bg-[#18191b]/50 p-6 text-center text-xs text-[#9c9ea4]">
                    هنوز یادداشتی برای این خودرو ثبت نشده است.
                  </div>
                ) : (
                  vehicleSymptoms.map((entry) => (
                    <div
                      key={entry.id}
                      className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#18191b]/80 p-3.5 sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-[#ececee]">{entry.title}</div>
                          <div className="text-[11px] text-[#9c9ea4]">
                            {entry.category} · {formatKm(entry.kmAtLog)} · تاریخ{' '}
                            {isoToJalaliDate(entry.date)}
                            {entry.costToman ? ` · ${formatToman(entry.costToman)}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteSymptomLog(entry.id)}
                          className="rounded p-1 text-[#686a70] hover:text-red-400"
                          title="حذف یادداشت"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {entry.notes && (
                        <p className="text-xs leading-6 text-[#9c9ea4]">{entry.notes}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}