import { useMemo, useState, type ReactNode } from 'react';
import {
  X,
  History,
  ShieldCheck,
  Plus,
  Trash2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Award,
  Maximize2,
  Wrench,
  LogOut,
  Share2,
  FileDown,
  Check,
  Pencil,
  Sun,
  Moon,
  Info,
  Mail,
  Copy,
  ExternalLink,
} from 'lucide-react';
import {
  useCompanionStore,
  type VehicleDocumentType,
} from '../../store/useCompanionStore';
import { getTemplatesForPreset } from '../../data/companionMechanicData';
import { toPersianDigits } from '../../utils/persianFormat';

interface VehicleDossierDrawerProps {
  onClose: () => void;
}

type DrawerTab = 'history' | 'documents' | 'health';

const SUPPORT_EMAIL = 'rakhshnic@gmail.com';
const SUPPORT_WEBSITE = 'https://rakhshyar.ir';
const APP_VERSION = '۱.۰.۰';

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

const DOC_TYPE_META: Record<
  VehicleDocumentType,
  { label: string; defaultTitle: string; providerPlaceholder: string }
> = {
  'third-party': {
    label: 'بیمه شخص ثالث',
    defaultTitle: 'بیمه شخص ثالث',
    providerPlaceholder: 'شرکت بیمه (مثلاً بیمه ایران)',
  },
  body: {
    label: 'بیمه بدنه',
    defaultTitle: 'بیمه بدنه',
    providerPlaceholder: 'شرکت بیمه (مثلاً بیمه آسیا)',
  },
  inspection: {
    label: 'معاینه فنی',
    defaultTitle: 'معاینه فنی',
    providerPlaceholder: 'مرکز معاینه فنی (مثلاً بیهقی)',
  },
  other: {
    label: 'سایر مدارک',
    defaultTitle: '',
    providerPlaceholder: 'مرجع صادرکننده (اختیاری)',
  },
};

function formatToman(amount: number): string {
  return `${toPersianDigits(String(amount.toLocaleString('en-US')))} تومان`;
}

function formatKm(km: number): string {
  return `${toPersianDigits(String(km.toLocaleString('en-US')))} کیلومتر`;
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

function getTodayJalaliParts(): { year: number; month: number; day: number } {
  try {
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
  } catch {
    return { year: 1405, month: 9, day: 15 };
  }
}

function jalaliToApproxDays(year: number, month: number, day: number): number {
  const monthDays = month <= 6 ? (month - 1) * 31 : 6 * 31 + (month - 7) * 30;
  return year * 365 + Math.floor(year / 4) + monthDays + day;
}

function getExpiryStatus(expiryJalali: string): {
  status: 'expired' | 'soon' | 'valid';
  label: string;
} {
  const [y, m, d] = expiryJalali.split('/').map(Number);
  if (!y || !m || !d) return { status: 'valid', label: 'ثبت‌شده' };

  const today = getTodayJalaliParts();
  const diffDays =
    jalaliToApproxDays(y, m, d) - jalaliToApproxDays(today.year, today.month, today.day);

  if (diffDays < 0) {
    return {
      status: 'expired',
      label: `منقضی (${toPersianDigits(String(Math.abs(diffDays)))} روز پیش)`,
    };
  }
  if (diffDays <= 30) {
    return {
      status: 'soon',
      label: `${toPersianDigits(String(diffDays))} روز مانده`,
    };
  }
  return {
    status: 'valid',
    label: `معتبر (${toPersianDigits(String(diffDays))} روز)`,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function buildPdfBlobFromCanvas(canvas: HTMLCanvasElement): Blob {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const base64 = dataUrl.split(',')[1];
  const binaryStr = atob(base64);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  const pageWidthPt = 595.28;
  const pageHeightPt = Number(((canvas.height / canvas.width) * pageWidthPt).toFixed(2));

  const encoder = new TextEncoder();
  const chunks: ArrayBuffer[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushText = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes.buffer as ArrayBuffer);
    byteLength += bytes.byteLength;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes.buffer as ArrayBuffer);
    byteLength += bytes.byteLength;
  };

  pushText('%PDF-1.4\n');

  offsets[1] = byteLength;
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = byteLength;
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = byteLength;
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets[4] = byteLength;
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  const contentStream = `q\n${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets[5] = byteLength;
  pushText(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  const xrefOffset = byteLength;
  pushText('xref\n0 6\n');
  pushText('0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushText(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export function VehicleDossierDrawer({ onClose }: VehicleDossierDrawerProps) {
  const {
    authUser,
    themeMode,
    toggleThemeMode,
    updateUserProfile,
    vehicles,
    activeVehicleId,
    serviceRecords,
    vehicleDocuments,
    deleteServiceRecord,
    addVehicleDocument,
    deleteVehicleDocument,
    logoutCompanion,
  } = useCompanionStore();

  const [activeTab, setActiveTab] = useState<DrawerTab>('history');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [isFullscreenCard, setIsFullscreenCard] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSharingReport, setIsSharingReport] = useState(false);
  const [actionFeedback, setActionFeedback] = useState('');

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editAge, setEditAge] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [showAbout, setShowAbout] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const todayJalali = useMemo(() => getTodayJalaliParts(), []);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [docType, setDocType] = useState<VehicleDocumentType>('third-party');
  const [docTitle, setDocTitle] = useState(DOC_TYPE_META['third-party'].defaultTitle);
  const [docProvider, setDocProvider] = useState('');
  const [expYear, setExpYear] = useState(String(todayJalali.year + 1));
  const [expMonth, setExpMonth] = useState(String(todayJalali.month).padStart(2, '0'));
  const [expDay, setExpDay] = useState(String(todayJalali.day).padStart(2, '0'));
  const [docCost, setDocCost] = useState('');
  const [docNote, setDocNote] = useState('');

  const safeVehicles = vehicles ?? [];
  const safeServiceRecords = serviceRecords ?? [];
  const safeVehicleDocuments = vehicleDocuments ?? [];

  const activeVehicle = useMemo(
    () => safeVehicles.find((v) => v.id === activeVehicleId) ?? safeVehicles[0] ?? null,
    [safeVehicles, activeVehicleId]
  );

  const vehicleHistory = useMemo(
    () => (activeVehicle ? safeServiceRecords.filter((r) => r.vehicleId === activeVehicle.id) : []),
    [safeServiceRecords, activeVehicle]
  );

  const uniqueServiceTitles = useMemo(() => {
    const map = new Map<string, string>();
    vehicleHistory.forEach((rec) => {
      if (!map.has(rec.templateId)) map.set(rec.templateId, rec.serviceTitle);
    });
    return Array.from(map.entries());
  }, [vehicleHistory]);

  const filteredHistory = useMemo(() => {
    if (serviceFilter === 'all') return vehicleHistory;
    return vehicleHistory.filter((r) => r.templateId === serviceFilter);
  }, [vehicleHistory, serviceFilter]);

  const activeDocs = useMemo(
    () =>
      activeVehicle ? safeVehicleDocuments.filter((d) => d.vehicleId === activeVehicle.id) : [],
    [safeVehicleDocuments, activeVehicle]
  );

  const healthReportRows = useMemo(() => {
    if (!activeVehicle) return [];
    const templates = getTemplatesForPreset(activeVehicle.presetId);
    return templates.map((tpl) => {
      const last = vehicleHistory.find((r) => r.templateId === tpl.id);
      if (!last) {
        return {
          id: tpl.id,
          title: tpl.title,
          intervalKm: tpl.intervalKm,
          lastKm: null as number | null,
          lastDateJalali: null as string | null,
          nextDueKm: null as number | null,
          remainingKm: null as number | null,
          usedPercent: 0,
          isDelayedEntry: false,
          status: 'unrecorded' as const,
        };
      }
      const nextDueKm = last.doneAtKm + tpl.intervalKm;
      const remainingKm = nextDueKm - activeVehicle.currentKm;
      const usedKm = Math.max(0, activeVehicle.currentKm - last.doneAtKm);
      const usedPercent = Math.min(100, Math.max(0, Math.round((usedKm / tpl.intervalKm) * 100)));

      const delayDays = Math.floor(
        (new Date(last.recordedAt || last.doneAtDate).getTime() -
          new Date(last.doneAtDate).getTime()) /
          (1000 * 60 * 60 * 24)
      );
      const isDelayedEntry = delayDays > 7;

      const status =
        remainingKm <= 0
          ? ('overdue' as const)
          : remainingKm <= tpl.warningKm
          ? ('soon' as const)
          : ('ok' as const);

      return {
        id: tpl.id,
        title: tpl.title,
        intervalKm: tpl.intervalKm,
        lastKm: last.doneAtKm,
        lastDateJalali: isoToJalaliDate(last.doneAtDate),
        nextDueKm,
        remainingKm,
        usedPercent,
        isDelayedEntry,
        status,
      };
    });
  }, [activeVehicle, vehicleHistory]);

  const healthMetrics = useMemo(() => {
    const okCount = healthReportRows.filter((r) => r.status === 'ok').length;
    const soonCount = healthReportRows.filter((r) => r.status === 'soon').length;
    const overdueCount = healthReportRows.filter((r) => r.status === 'overdue').length;
    const trackedCount = okCount + soonCount + overdueCount;

    const score =
      trackedCount === 0
        ? 100
        : Math.max(
            20,
            Math.round((okCount * 100 + soonCount * 65 + overdueCount * 15) / trackedCount)
          );

    const totalServiceCost = vehicleHistory.reduce((acc, r) => acc + r.costToman, 0);
    const totalDocsCost = activeDocs.reduce((acc, d) => acc + (d.costToman ?? 0), 0);

    return {
      okCount,
      soonCount,
      overdueCount,
      trackedCount,
      score,
      totalSpent: totalServiceCost + totalDocsCost,
    };
  }, [healthReportRows, vehicleHistory, activeDocs]);

  const todayPersianLabel = useMemo(
    () => isoToJalaliDate(new Date().toISOString().slice(0, 10)),
    []
  );

  const ownerDisplayName = useMemo(() => {
    const joined = [authUser?.firstName, authUser?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    return joined || authUser?.displayName?.trim() || 'کاربر همراه ماشین';
  }, [authUser]);

  const handleToggleEditProfile = () => {
    if (!showEditProfile) {
      const trimmedDisplay = (authUser?.displayName ?? '').trim();
      const isPlaceholder =
        trimmedDisplay === 'کاربر رخش‌نیک' || trimmedDisplay === 'کاربر همراه ماشین';
      const parts = !isPlaceholder && trimmedDisplay ? trimmedDisplay.split(/\s+/) : [];
      setEditFirstName(authUser?.firstName ?? parts[0] ?? '');
      setEditLastName(authUser?.lastName ?? parts.slice(1).join(' '));
      setEditAge(authUser?.age ? String(authUser.age) : '');
      setProfileError('');
      setProfileSuccess('');
      setShowAbout(false);
    }
    setShowEditProfile((v) => !v);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const ageDigits = parseNumericDigits(editAge);
    const parsedAge = ageDigits ? Number(ageDigits) : undefined;

    const result = updateUserProfile({
      firstName: editFirstName,
      lastName: editLastName,
      age: parsedAge,
    });

    if (!result.ok) {
      setProfileError(result.error ?? 'خطا در ذخیره اطلاعات حساب.');
      return;
    }

    setProfileSuccess('مشخصات حساب ذخیره شد');
    setTimeout(() => {
      setShowEditProfile(false);
      setProfileSuccess('');
    }, 900);
  };

  const handleToggleAbout = () => {
    if (!showAbout) {
      setShowEditProfile(false);
    }
    setShowAbout((v) => !v);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // نادیده گرفتن خطای دسترسی به کلیپ‌بورد
    }
  };

  const handleSelectDocType = (type: VehicleDocumentType) => {
    setDocType(type);
    setDocTitle(DOC_TYPE_META[type].defaultTitle);
  };

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle) return;
    const y = Number(expYear);
    const m = Math.min(12, Math.max(1, Number(expMonth) || 1));
    const d = Math.min(31, Math.max(1, Number(expDay) || 1));
    if (!y || !docTitle.trim()) return;

    const expiryJalali = `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`;
    addVehicleDocument({
      vehicleId: activeVehicle.id,
      docType,
      title: docTitle,
      provider: docProvider,
      expiryJalali,
      costToman: Number(docCost) || undefined,
      note: docNote,
    });

    setDocProvider('');
    setDocCost('');
    setDocNote('');
    setShowAddDoc(false);
  };

  const renderHighResReportCanvas = async (): Promise<HTMLCanvasElement> => {
    if (!activeVehicle) throw new Error('No active vehicle');
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const fontFamily =
      getComputedStyle(document.body).fontFamily || 'Vazirmatn, Tahoma, sans-serif';

    const width = 2100;
    const margin = 90;
    const innerW = width - margin * 2;
    const headerH = 380;
    const rowH = 152;
    const tableHeaderH = 74;
    const tableH = tableHeaderH + healthReportRows.length * rowH;

    const docsBlockH = activeDocs.length > 0 ? 120 + activeDocs.length * 108 : 0;
    const footerH = 220;
    const calculatedH = headerH + 340 + tableH + docsBlockH + footerH;
    const height = Math.max(2970, calculatedH);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.direction = 'rtl';

    ctx.fillStyle = '#f8f7f4';
    ctx.fillRect(0, 0, width, height);

    drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 32);
    ctx.strokeStyle = '#d6d3cb';
    ctx.lineWidth = 3;
    ctx.stroke();

    drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 24);
    ctx.strokeStyle = 'rgba(217, 119, 36, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // سربرگ
    drawRoundedRect(ctx, margin, 86, innerW, headerH, 28);
    const headerGrad = ctx.createLinearGradient(margin, 86, width - margin, 86 + headerH);
    headerGrad.addColorStop(0, '#141518');
    headerGrad.addColorStop(1, '#21242a');
    ctx.fillStyle = headerGrad;
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, margin, 86, innerW, headerH, 28);
    ctx.clip();
    const goldBar = ctx.createLinearGradient(margin, 86, width - margin, 86);
    goldBar.addColorStop(0, '#d97724');
    goldBar.addColorStop(0.5, '#f59e0b');
    goldBar.addColorStop(1, '#d97724');
    ctx.fillStyle = goldBar;
    ctx.fillRect(margin, 86, innerW, 14);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 2;
    for (let gx = margin; gx < width - margin; gx += 70) {
      ctx.beginPath();
      ctx.moveTo(gx, 86);
      ctx.lineTo(gx - 120, 86 + headerH);
      ctx.stroke();
    }
    ctx.restore();

    const rawModel = stripEngineCode(activeVehicle.modelName);
    const cleanNickname = stripEngineCode(activeVehicle.nickname);
    const cleanModelName = rawModel === 'سایر خودروها' && cleanNickname ? cleanNickname : rawModel;
    const subHeaderText =
      cleanNickname && cleanNickname !== cleanModelName
        ? `${cleanNickname}  |  سال ساخت: ${activeVehicle.yearLabel}  |  مالک: ${ownerDisplayName}`
        : `سال ساخت: ${activeVehicle.yearLabel}  |  مالک: ${ownerDisplayName}`;

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f59e0b';
    ctx.font = `600 32px ${fontFamily}`;
    ctx.fillText('گزارش وضعیت فنی و سوابق نگهداری خودرو', width - margin - 52, 165);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 58px ${fontFamily}`;
    ctx.fillText(cleanModelName, width - margin - 52, 245);

    ctx.fillStyle = '#b4b7bf';
    ctx.font = `400 34px ${fontFamily}`;
    ctx.fillText(subHeaderText, width - margin - 52, 305);

    const badgeW = 430;
    const badgeH = 260;
    const badgeX = margin + 48;
    const badgeY = 146;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9ca3af';
    ctx.font = `400 26px ${fontFamily}`;
    ctx.fillText(`تاریخ گزارش: ${todayPersianLabel}`, badgeX + badgeW / 2, badgeY + 50);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `700 38px ${fontFamily}`;
    ctx.fillText(formatKm(activeVehicle.currentKm), badgeX + badgeW / 2, badgeY + 112);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(badgeX + 36, badgeY + 140);
    ctx.lineTo(badgeX + badgeW - 36, badgeY + 140);
    ctx.stroke();

    const scoreColor =
      healthMetrics.score >= 80
        ? '#34d399'
        : healthMetrics.score >= 55
        ? '#f59e0b'
        : '#f87171';
    ctx.fillStyle = scoreColor;
    ctx.font = `700 42px ${fontFamily}`;
    ctx.fillText(
      `شاخص سلامت: ${toPersianDigits(String(healthMetrics.score))}٪`,
      badgeX + badgeW / 2,
      badgeY + 205
    );

    // کارت‌های آماری
    let cursorY = 505;
    const kpiGap = 28;
    const kpiW = (innerW - kpiGap * 3) / 4;
    const kpiH = 165;
    const kpis = [
      {
        label: 'سرویس‌های سالم',
        value: `${toPersianDigits(String(healthMetrics.okCount))} مورد`,
        accent: '#059669',
        bg: '#ecfdf5',
        border: '#a7f3d0',
      },
      {
        label: 'نزدیک به موعد',
        value: `${toPersianDigits(String(healthMetrics.soonCount))} مورد`,
        accent: '#d97706',
        bg: '#fffbeb',
        border: '#fde68a',
      },
      {
        label: 'نیاز به سرویس فوری',
        value: `${toPersianDigits(String(healthMetrics.overdueCount))} مورد`,
        accent: healthMetrics.overdueCount > 0 ? '#dc2626' : '#374151',
        bg: healthMetrics.overdueCount > 0 ? '#fef2f2' : '#ffffff',
        border: healthMetrics.overdueCount > 0 ? '#fecaca' : '#e5e7eb',
      },
      {
        label: 'مدارک و بیمه‌ها',
        value: `${toPersianDigits(String(activeDocs.length))} مدرک`,
        accent: '#0284c7',
        bg: '#f0f9ff',
        border: '#bae6fd',
      },
    ];

    kpis.forEach((item, idx) => {
      const kx = width - margin - kpiW - idx * (kpiW + kpiGap);
      drawRoundedRect(ctx, kx, cursorY, kpiW, kpiH, 20);
      ctx.fillStyle = item.bg;
      ctx.fill();
      ctx.strokeStyle = item.border;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4b5563';
      ctx.font = `500 28px ${fontFamily}`;
      ctx.fillText(item.label, kx + kpiW / 2, cursorY + 62);

      ctx.fillStyle = item.accent;
      ctx.font = `700 44px ${fontFamily}`;
      ctx.fillText(item.value, kx + kpiW / 2, cursorY + 128);
    });

    // جدول سرویس‌ها
    cursorY += kpiH + 64;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.font = `700 36px ${fontFamily}`;
    ctx.fillText('جزئیات وضعیت قطعات و سرویس‌های دوره‌ای', width - margin, cursorY);

    cursorY += 26;
    drawRoundedRect(ctx, margin, cursorY, innerW, tableH, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, margin, cursorY, innerW, tableH, 22);
    ctx.clip();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(margin, cursorY, innerW, tableHeaderH);
    ctx.restore();

    ctx.fillStyle = '#f9fafb';
    ctx.font = `600 28px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.fillText('عنوان سرویس و دوره استاندارد', width - margin - 36, cursorY + 48);
    ctx.fillText('آخرین تعویض ثبت‌شده', width - margin - 760, cursorY + 48);
    ctx.textAlign = 'left';
    ctx.fillText('وضعیت و باقی‌مانده', margin + 36, cursorY + 48);

    healthReportRows.forEach((row, i) => {
      const ry = cursorY + tableHeaderH + i * rowH;

      if (i % 2 === 1) {
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(margin + 2, ry, innerW - 4, rowH);
      }

      if (i > 0) {
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(margin, ry);
        ctx.lineTo(width - margin, ry);
        ctx.stroke();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#111827';
      ctx.font = `700 32px ${fontFamily}`;
      ctx.fillText(row.title, width - margin - 36, ry + 58);

      ctx.fillStyle = '#6b7280';
      ctx.font = `400 25px ${fontFamily}`;
      ctx.fillText(`دوره استاندارد: هر ${formatKm(row.intervalKm)}`, width - margin - 36, ry + 104);

      if (row.lastKm !== null) {
        ctx.fillStyle = '#1f2937';
        ctx.font = `600 28px ${fontFamily}`;
        ctx.fillText(
          `${formatKm(row.lastKm)}  (${row.lastDateJalali})`,
          width - margin - 760,
          ry + 56
        );

        ctx.fillStyle = '#0284c7';
        ctx.font = `500 24px ${fontFamily}`;
        const nextLine = row.isDelayedEntry
          ? `موعد بعدی: ${formatKm(row.nextDueKm ?? 0)}  ·  خوداظهاری با تاخیر`
          : `موعد بعدی: ${formatKm(row.nextDueKm ?? 0)}`;
        ctx.fillText(nextLine, width - margin - 760, ry + 102);
      } else {
        ctx.fillStyle = '#9ca3af';
        ctx.font = `400 28px ${fontFamily}`;
        ctx.fillText('سابقه‌ای ثبت نشده است', width - margin - 760, ry + 82);
      }

      const pillW = 330;
      const pillH = 54;
      const pillX = margin + 36;
      const pillY = ry + 26;

      let pillBg = '#f3f4f6';
      let pillText = '#6b7280';
      let statusLabel = 'ثبت‌نشده';
      let barColor = '#d1d5db';

      if (row.status === 'ok' && row.remainingKm !== null) {
        pillBg = '#dcfce7';
        pillText = '#15803d';
        statusLabel = `${formatKm(row.remainingKm)} مانده`;
        barColor = '#10b981';
      } else if (row.status === 'soon' && row.remainingKm !== null) {
        pillBg = '#fef3c7';
        pillText = '#b45309';
        statusLabel = `${formatKm(row.remainingKm)} مانده`;
        barColor = '#f59e0b';
      } else if (row.status === 'overdue' && row.remainingKm !== null) {
        pillBg = '#fee2e2';
        pillText = '#b91c1c';
        statusLabel = `${formatKm(Math.abs(row.remainingKm))} تاخیر`;
        barColor = '#ef4444';
      }

      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 14);
      ctx.fillStyle = pillBg;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = pillText;
      ctx.font = `700 26px ${fontFamily}`;
      ctx.fillText(statusLabel, pillX + pillW / 2, pillY + 37);

      const barY = pillY + pillH + 16;
      drawRoundedRect(ctx, pillX, barY, pillW, 14, 7);
      ctx.fillStyle = '#e5e7eb';
      ctx.fill();

      if (row.lastKm !== null) {
        const fillW =
          row.status === 'overdue'
            ? pillW
            : Math.max(24, Math.round((row.usedPercent / 100) * pillW));
        drawRoundedRect(ctx, pillX + pillW - fillW, barY, fillW, 14, 7);
        ctx.fillStyle = barColor;
        ctx.fill();
      }
    });

    cursorY += tableH;

    // بیمه‌ها و معاینه فنی
    if (activeDocs.length > 0) {
      cursorY += 64;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#111827';
      ctx.font = `700 36px ${fontFamily}`;
      ctx.fillText('وضعیت بیمه‌نامه‌ها و معاینه فنی', width - margin, cursorY);
      cursorY += 24;

      activeDocs.forEach((doc) => {
        const exp = getExpiryStatus(doc.expiryJalali);
        drawRoundedRect(ctx, margin, cursorY, innerW, 88, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#111827';
        ctx.font = `700 30px ${fontFamily}`;
        const label = doc.provider ? `${doc.title}  —  ${doc.provider}` : doc.title;
        ctx.fillText(label, width - margin - 32, cursorY + 54);

        ctx.textAlign = 'left';
        ctx.fillStyle =
          exp.status === 'expired'
            ? '#dc2626'
            : exp.status === 'soon'
            ? '#d97706'
            : '#059669';
        ctx.font = `700 28px ${fontFamily}`;
        ctx.fillText(
          `تاریخ انقضا: ${toPersianDigits(String(doc.expiryJalali))}  (${exp.label})`,
          margin + 32,
          cursorY + 54
        );

        cursorY += 106;
      });
    }

    // فوتر ساده و شفاف
    const footerY = height - 205;
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin, footerY);
    ctx.lineTo(width - margin, footerY);
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.font = `700 28px ${fontFamily}`;
    ctx.fillText(
      `مجموع هزینه‌های ثبت‌شده در پرونده: ${formatToman(healthMetrics.totalSpent)}`,
      width - margin,
      footerY + 58
    );

    ctx.fillStyle = '#6b7280';
    ctx.font = `400 24px ${fontFamily}`;
    ctx.fillText(
      'این گزارش بر اساس سوابق ثبت‌شده توسط مالک خودرو در اپلیکیشن همراه ماشین تهیه شده است.',
      width - margin,
      footerY + 106
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ca3af';
    ctx.font = `500 23px ${fontFamily}`;
    ctx.fillText(`تاریخ تهیه گزارش: ${todayPersianLabel}`, margin, footerY + 58);

    return canvas;
  };

  const handleDownloadPdf = async () => {
    if (!activeVehicle || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setActionFeedback('');

    try {
      const canvas = await renderHighResReportCanvas();
      const pdfBlob = buildPdfBlobFromCanvas(canvas);
      const cleanName = stripEngineCode(activeVehicle.nickname || activeVehicle.modelName || 'خودرو');
      const fileName = `گزارش-سلامت-${cleanName}.pdf`;

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setActionFeedback('برگه PDF با کیفیت بالا ذخیره شد');
    } catch {
      setActionFeedback('خطا در ساخت فایل PDF');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleShareReport = async () => {
    if (!activeVehicle || isSharingReport) return;
    setIsSharingReport(true);
    setActionFeedback('');

    try {
      const canvas = await renderHighResReportCanvas();
      const pdfBlob = buildPdfBlobFromCanvas(canvas);
      const cleanModel = stripEngineCode(activeVehicle.modelName);
      const cleanName = stripEngineCode(activeVehicle.nickname || cleanModel || 'خودرو');
      const pdfFile = new File(
        [pdfBlob],
        `گزارش-سلامت-${cleanName}.pdf`,
        { type: 'application/pdf' }
      );

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        navigator.canShare?.({ files: [pdfFile] })
      ) {
        await navigator.share({
          title: `گزارش سلامت ${cleanModel}`,
          text: `گزارش سلامت و سوابق سرویس ${cleanModel}`,
          files: [pdfFile],
        });
        setActionFeedback('گزارش سلامت ارسال شد');
        return;
      }

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (pngBlob) {
        const pngFile = new File([pngBlob], 'health-report.png', { type: 'image/png' });
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.share === 'function' &&
          navigator.canShare?.({ files: [pngFile] })
        ) {
          await navigator.share({
            title: `گزارش سلامت ${cleanModel}`,
            files: [pngFile],
          });
          setActionFeedback('گزارش سلامت ارسال شد');
          return;
        }
      }

      await handleDownloadPdf();
    } catch {
      // کاربر پنجره اشتراک‌گذاری را بسته است
    } finally {
      setIsSharingReport(false);
    }
  };

  const renderHealthCard = () => {
    if (!activeVehicle) return null;

    const cleanModel = stripEngineCode(activeVehicle.modelName);
    const cleanNick = stripEngineCode(activeVehicle.nickname);

    return (
      <div className="overflow-hidden rounded-2xl border border-[#d97724]/40 bg-[#f8f7f4] text-[#111827] shadow-xl">
        <div className="keep-dark-card border-t-4 border-[#d97724] bg-gradient-to-l from-[#141518] to-[#21242a] p-4 text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 text-[10px] font-medium text-[#f59e0b]">
                <FileText size={12} />
                <span>گزارش وضعیت فنی و سوابق خودرو</span>
              </div>
              <div className="text-sm font-bold text-white">{cleanModel}</div>
              <div className="text-[11px] text-[#b4b7bf]">
                {cleanNick && cleanNick !== cleanModel
                  ? `${cleanNick} · مدل ${activeVehicle.yearLabel}`
                  : `مدل ${activeVehicle.yearLabel}`}
              </div>
            </div>

            <div className="rounded-xl border border-[#f59e0b]/35 bg-white/[0.06] px-2.5 py-1.5 text-left">
              <div className="text-[9px] text-[#9ca3af]">{todayPersianLabel}</div>
              <div className="mt-0.5 text-[11px] font-bold text-[#38bdf8] tabular-nums">
                {formatKm(activeVehicle.currentKm)}
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-emerald-400 tabular-nums">
                سلامت: {toPersianDigits(String(healthMetrics.score))}٪
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-3.5">
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2">
              <div className="text-[10px] text-gray-600">سرویس سالم</div>
              <div className="mt-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                {toPersianDigits(String(healthMetrics.okCount))} مورد
              </div>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-2">
              <div className="text-[10px] text-gray-600">نیاز به سرویس</div>
              <div className="mt-0.5 text-xs font-bold text-red-700 tabular-nums">
                {toPersianDigits(String(healthMetrics.overdueCount))} مورد
              </div>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-2">
              <div className="text-[10px] text-gray-600">مدارک ثبت‌شده</div>
              <div className="mt-0.5 text-xs font-bold text-sky-700 tabular-nums">
                {toPersianDigits(String(activeDocs.length))} مدرک
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-800">
              <Wrench size={12} className="text-[#d97724]" />
              <span>وضعیت سرویس‌های دوره‌ای</span>
            </div>
            <div className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
              {healthReportRows.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-gray-900">{row.title}</span>
                      {row.isDelayedEntry && (
                        <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[9px] text-gray-500">
                          خوداظهاری
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500 tabular-nums">
                      {row.lastKm !== null
                        ? `تعویض: ${formatKm(row.lastKm)} (${row.lastDateJalali})`
                        : 'هنوز ثبت نشده'}
                    </div>
                  </div>

                  <div className="shrink-0 tabular-nums">
                    {row.status === 'ok' && row.remainingKm !== null && (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {formatKm(row.remainingKm)} مانده
                      </span>
                    )}
                    {row.status === 'soon' && row.remainingKm !== null && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        {formatKm(row.remainingKm)} مانده
                      </span>
                    )}
                    {row.status === 'overdue' && row.remainingKm !== null && (
                      <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                        {formatKm(Math.abs(row.remainingKm))} تاخیر
                      </span>
                    )}
                    {row.status === 'unrecorded' && (
                      <span className="text-[10px] text-gray-400">—</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {activeDocs.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-800">
                <ShieldCheck size={12} className="text-emerald-600" />
                <span>بیمه‌ها و معاینه فنی</span>
              </div>
              <div className="space-y-1">
                {activeDocs.map((doc) => {
                  const exp = getExpiryStatus(doc.expiryJalali);
                  return (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] tabular-nums"
                    >
                      <span className="font-semibold text-gray-800">
                        {doc.title}
                        {doc.provider ? ` (${doc.provider})` : ''}
                      </span>
                      <span
                        className={
                          exp.status === 'expired'
                            ? 'font-semibold text-red-600'
                            : exp.status === 'soon'
                            ? 'font-semibold text-amber-600'
                            : 'font-semibold text-emerald-700'
                        }
                      >
                        انقضا: {toPersianDigits(String(doc.expiryJalali))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-gray-200 pt-2.5 text-[10px] text-gray-500">
            <span>تاریخ تهیه: {todayPersianLabel}</span>
            <span>اپلیکیشن همراه ماشین</span>
          </div>
        </div>
      </div>
    );
  };

  if (isFullscreenCard && activeVehicle) {
    return (
      <div
        dir="rtl"
        className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#0c0d0e] p-4 text-[#ececee]"
      >
        <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d97724] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#c2661c] disabled:opacity-60"
            >
              <FileDown size={14} />
              <span>{isGeneratingPdf ? 'در حال ساخت PDF...' : 'دانلود برگه PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleShareReport}
              disabled={isSharingReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#202225] px-3 py-1.5 text-xs font-medium text-[#ececee] hover:border-white/30 disabled:opacity-60"
            >
              <Share2 size={14} />
              <span>{isSharingReport ? 'در حال ارسال...' : 'ارسال گزارش'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreenCard(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#9c9ea4] hover:text-[#ececee]"
          >
            <X size={14} />
            <span>بستن</span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-md">{renderHealthCard()}</div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex">
      <style>{`
        @keyframes drawer-tab-enter {
          from {
            opacity: 0;
            transform: translateY(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-drawer-tab {
          animation: drawer-tab-enter 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-92 max-w-[92vw] flex-col border-l border-white/10 bg-[#18191b]">
        {/* هدر پرونده خودرو */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] px-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#ececee]">پرونده و سوابق خودرو</div>
            <div className="truncate text-[11px] text-[#9c9ea4]">
              {activeVehicle ? getVehicleDisplayLabel(activeVehicle) : 'بدون خودروی ثبت‌شده'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9c9ea4] hover:bg-[#202225] hover:text-[#ececee]"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {/* تب‌های داخل منو */}
        <div className="shrink-0 border-b border-white/[0.08] p-3">
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#121314] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1.5 text-[11px] font-medium transition-all duration-200 ${
                activeTab === 'history'
                  ? 'bg-[#202225] text-[#ececee] shadow-sm'
                  : 'text-[#9c9ea4] hover:text-[#ececee]'
              }`}
            >
              <History size={12} />
              <span>تاریخچه</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1.5 text-[11px] font-medium transition-all duration-200 ${
                activeTab === 'documents'
                  ? 'bg-[#202225] text-[#ececee] shadow-sm'
                  : 'text-[#9c9ea4] hover:text-[#ececee]'
              }`}
            >
              <ShieldCheck size={12} />
              <span>بیمه و مدارک</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('health')}
              className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-lg py-1.5 text-[11px] font-medium transition-all duration-200 ${
                activeTab === 'health'
                  ? 'bg-[#202225] text-[#ececee] shadow-sm'
                  : 'text-[#9c9ea4] hover:text-[#ececee]'
              }`}
            >
              <Award size={12} />
              <span>کارت سلامت</span>
            </button>
          </div>
        </div>

        {/* بدنه قابل اسکرول */}
        <div key={activeTab} className="animate-drawer-tab flex-1 space-y-3 overflow-y-auto p-4">
          {!activeVehicle ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#121314]/60 p-6 text-center">
              <p className="text-xs leading-6 text-[#9c9ea4]">
                هنوز خودرویی در حساب شما ثبت نشده است. با افزودن خودرو از صفحه اصلی،{' '}
                {activeTab === 'history'
                  ? 'تاریخچه سرویس‌ها'
                  : activeTab === 'documents'
                  ? 'بیمه و مدارک'
                  : 'کارت سلامت خودرو'}{' '}
                در این بخش نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'history' && (
                <>
                  {uniqueServiceTitles.length > 0 && (
                    <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => setServiceFilter('all')}
                        className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] transition-colors ${
                          serviceFilter === 'all'
                            ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                            : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4] hover:text-[#ececee]'
                        }`}
                      >
                        همه ({toPersianDigits(String(vehicleHistory.length))})
                      </button>
                      {uniqueServiceTitles.map(([tplId, title]) => (
                        <button
                          key={tplId}
                          type="button"
                          onClick={() => setServiceFilter(tplId)}
                          className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] transition-colors ${
                            serviceFilter === tplId
                              ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                              : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4] hover:text-[#ececee]'
                          }`}
                        >
                          {title}
                        </button>
                      ))}
                    </div>
                  )}

                  {filteredHistory.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.08] bg-[#121314]/60 p-6 text-center text-xs text-[#9c9ea4]">
                      هنوز سرویسی برای این خودرو ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredHistory.map((rec) => (
                        <div
                          key={rec.id}
                          className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#121314] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-medium text-[#ececee]">
                              {rec.serviceTitle}
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteServiceRecord(rec.id)}
                              className="rounded p-1 text-[#686a70] hover:text-red-400"
                              title="حذف از تاریخچه"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#9c9ea4] tabular-nums">
                            <span className="inline-flex items-center gap-1 text-[#f59e0b]">
                              <Calendar size={11} />
                              <span>{isoToJalaliDate(rec.doneAtDate)}</span>
                            </span>
                            <span>کیلومتر: {formatKm(rec.doneAtKm)}</span>
                          </div>

                          <div className="text-[11px] text-emerald-300 tabular-nums">
                            {rec.costToman > 0 ? formatToman(rec.costToman) : 'بدون هزینه ثبت‌شده'}
                          </div>

                          {rec.note && (
                            <p className="rounded-lg bg-[#18191b] px-2.5 py-1.5 text-[11px] leading-5 text-[#9c9ea4]">
                              {rec.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'documents' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowAddDoc((v) => !v)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#d97724]/50 bg-[#d97724]/10 py-2 text-xs font-medium text-[#f59e0b] transition-colors hover:bg-[#d97724]/20"
                  >
                    <Plus size={14} />
                    <span>{showAddDoc ? 'بستن فرم' : 'ثبت بیمه یا مدرک جدید'}</span>
                  </button>

                  <SmoothCollapse isOpen={showAddDoc}>
                    <form
                      onSubmit={handleAddDoc}
                      className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314] p-3"
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(DOC_TYPE_META) as VehicleDocumentType[]).map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleSelectDocType(key)}
                            className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                              docType === key
                                ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                                : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4]'
                            }`}
                          >
                            {DOC_TYPE_META[key].label}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="عنوان مدرک (مثلاً بیمه شخص ثالث)"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                      />

                      <input
                        type="text"
                        placeholder={DOC_TYPE_META[docType].providerPlaceholder}
                        value={docProvider}
                        onChange={(e) => setDocProvider(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                      />

                      <div className="space-y-1">
                        <div className="text-[11px] text-[#9c9ea4]">تاریخ انقضا (شمسی):</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="number"
                            placeholder="روز"
                            min={1}
                            max={31}
                            value={expDay}
                            onChange={(e) => setExpDay(e.target.value)}
                            className="rounded-lg border border-white/10 bg-[#18191b] px-2 py-1.5 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                          />
                          <input
                            type="number"
                            placeholder="ماه"
                            min={1}
                            max={12}
                            value={expMonth}
                            onChange={(e) => setExpMonth(e.target.value)}
                            className="rounded-lg border border-white/10 bg-[#18191b] px-2 py-1.5 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                          />
                          <input
                            type="number"
                            placeholder="سال (۱۴۰۶)"
                            min={1400}
                            max={1420}
                            value={expYear}
                            onChange={(e) => setExpYear(e.target.value)}
                            className="rounded-lg border border-white/10 bg-[#18191b] px-2 py-1.5 text-center text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        inputMode="numeric"
                        dir="ltr"
                        placeholder="مبلغ پرداختی (اختیاری - تومان)"
                        value={formatLiveCostInput(docCost)}
                        onChange={(e) => setDocCost(parseNumericDigits(e.target.value))}
                        className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-right text-xs text-[#ececee] tabular-nums outline-none focus:border-[#d97724]"
                      />

                      <input
                        type="text"
                        placeholder="توضیح یا شماره بیمه‌نامه (اختیاری)"
                        value={docNote}
                        onChange={(e) => setDocNote(e.target.value)}
                        className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                      />

                      <button
                        type="submit"
                        className="w-full rounded-lg bg-[#d97724] py-1.5 text-xs font-medium text-white hover:bg-[#c2661c]"
                      >
                        ذخیره در پرونده خودرو
                      </button>
                    </form>
                  </SmoothCollapse>

                  {activeDocs.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.08] bg-[#121314]/60 p-6 text-center text-xs text-[#9c9ea4]">
                      هنوز بیمه یا مدرکی برای این خودرو ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {activeDocs.map((doc) => {
                        const expiry = getExpiryStatus(doc.expiryJalali);
                        return (
                          <div
                            key={doc.id}
                            className="space-y-2 rounded-xl border border-white/[0.08] bg-[#121314] p-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5 text-xs font-medium text-[#ececee]">
                                  <FileText size={13} className="text-[#d97724]" />
                                  <span>{doc.title}</span>
                                </div>
                                {doc.provider && (
                                  <div className="text-[11px] text-[#9c9ea4]">{doc.provider}</div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => deleteVehicleDocument(doc.id)}
                                className="rounded p-1 text-[#686a70] hover:text-red-400"
                                title="حذف مدرک"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                              <span className="text-[#9c9ea4]">
                                انقضا:{' '}
                                <strong className="text-[#ececee]">
                                  {toPersianDigits(String(doc.expiryJalali))}
                                </strong>
                              </span>

                              {expiry.status === 'expired' && (
                                <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-2 py-0.5 text-[10px] text-red-400">
                                  <AlertTriangle size={11} />
                                  {expiry.label}
                                </span>
                              )}
                              {expiry.status === 'soon' && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#d97724]/20 px-2 py-0.5 text-[10px] text-[#f59e0b]">
                                  <AlertTriangle size={11} />
                                  {expiry.label}
                                </span>
                              )}
                              {expiry.status === 'valid' && (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400">
                                  <CheckCircle2 size={11} />
                                  {expiry.label}
                                </span>
                              )}
                            </div>

                            {doc.costToman && (
                              <div className="text-[11px] text-emerald-300 tabular-nums">
                                مبلغ: {formatToman(doc.costToman)}
                              </div>
                            )}

                            {doc.note && (
                              <p className="rounded-lg bg-[#18191b] px-2.5 py-1.5 text-[11px] leading-5 text-[#9c9ea4]">
                                {doc.note}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'health' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      disabled={isGeneratingPdf}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#d97724] py-2 text-[11px] font-medium text-white transition-colors hover:bg-[#c2661c] disabled:opacity-60"
                    >
                      <FileDown size={13} />
                      <span>{isGeneratingPdf ? 'در حال ساخت PDF...' : 'دانلود برگه PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareReport}
                      disabled={isSharingReport}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#202225] py-2 text-[11px] font-medium text-[#ececee] transition-colors hover:border-white/30 disabled:opacity-60"
                    >
                      <Share2 size={13} />
                      <span>{isSharingReport ? 'در حال ارسال...' : 'ارسال گزارش'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsFullscreenCard(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/10 py-1.5 text-[11px] font-medium text-[#38bdf8] transition-colors hover:bg-[#38bdf8]/20"
                  >
                    <Maximize2 size={12} />
                    <span>پیش‌نمایش تمام‌صفحه برگه</span>
                  </button>

                  {actionFeedback && (
                    <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 py-1.5 text-[11px] text-emerald-300">
                      <Check size={13} />
                      <span>{actionFeedback}</span>
                    </div>
                  )}

                  {renderHealthCard()}
                </div>
              )}
            </>
          )}
        </div>

        {/* فوتر تنظیمات، ویرایش پروفایل، درباره ما و خروج */}
        <div className="shrink-0 border-t border-white/[0.08] bg-[#121314]">
          {/* پنل بازشونده ویرایش مشخصات حساب */}
          <SmoothCollapse isOpen={showEditProfile}>
            <div className="max-h-[45vh] overflow-y-auto border-b border-white/[0.08] p-3">
              <form onSubmit={handleSaveProfile} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#ececee]">
                    ویرایش مشخصات حساب
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEditProfile(false)}
                    className="rounded p-0.5 text-[#9c9ea4] hover:text-[#ececee]"
                    aria-label="بستن فرم ویرایش"
                  >
                    <X size={13} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="نام"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                  />
                  <input
                    type="text"
                    placeholder="نام خانوادگی"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                  />
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="سن (اختیاری)"
                  value={editAge ? toPersianDigits(editAge) : ''}
                  onChange={(e) => setEditAge(parseNumericDigits(e.target.value).slice(0, 3))}
                  className="w-full rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1.5 text-right text-xs text-[#ececee] tabular-nums outline-none focus:border-[#d97724]"
                />

                {profileError && (
                  <p className="text-[11px] text-red-400">{profileError}</p>
                )}
                {profileSuccess && (
                  <p className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                    <Check size={12} />
                    <span>{profileSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#d97724] py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#c2661c]"
                >
                  ذخیره تغییرات
                </button>
              </form>
            </div>
          </SmoothCollapse>

          {/* پنل بازشونده درباره ما */}
          <SmoothCollapse isOpen={showAbout}>
            <div className="max-h-[45vh] space-y-2.5 overflow-y-auto border-b border-white/[0.08] p-3 text-[11px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-[#ececee]">درباره رخش‌نیک</span>
                  <span className="rounded bg-[#202225] px-1.5 py-0.5 text-[10px] text-[#9c9ea4] tabular-nums">
                    نسخه {APP_VERSION}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAbout(false)}
                  className="rounded p-0.5 text-[#9c9ea4] hover:text-[#ececee]"
                  aria-label="بستن درباره ما"
                >
                  <X size={13} />
                </button>
              </div>

              <p className="leading-5 text-[#9c9ea4]">
                هدف ما از ساخت رخش‌نیک این است که نگهداری و شناخت خودرو برای شما ساده و بی‌دردسر
                باشد؛ از ثبت سرویس‌ها و یادآوری بیمه تا دیدن سه‌بعدی اجزای ماشین. اگر پیشنهاد،
                انتقاد یا نظری دارید، خوشحال می‌شویم از طریق ایمیل زیر با ما در میان بگذارید.
              </p>

              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#18191b] px-2.5 py-1.5">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="inline-flex min-w-0 items-center gap-1.5 text-[#ececee] hover:text-[#d97724]"
                >
                  <Mail size={12} className="shrink-0 text-[#d97724]" />
                  <span dir="ltr" className="truncate">
                    {SUPPORT_EMAIL}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[#9c9ea4] hover:bg-[#202225] hover:text-[#ececee]"
                >
                  {copiedEmail ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedEmail ? 'کپی شد' : 'کپی'}</span>
                </button>
              </div>

              <a
                href={SUPPORT_WEBSITE}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-[#38bdf8] hover:underline"
              >
                <ExternalLink size={11} />
                <span dir="ltr">rakhshyar.ir</span>
              </a>
            </div>
          </SmoothCollapse>

          {/* نوار ابزار تم و درباره ما */}
          <div className="grid grid-cols-2 gap-1.5 border-b border-white/[0.08] px-3 py-2">
            <button
              type="button"
              onClick={toggleThemeMode}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#18191b] py-1.5 text-[11px] font-medium text-[#ececee] transition-colors hover:bg-[#202225]"
            >
              {themeMode === 'dark' ? (
                <>
                  <Sun size={12} className="text-[#f59e0b]" />
                  <span>حالت روشن</span>
                </>
              ) : (
                <>
                  <Moon size={12} className="text-[#38bdf8]" />
                  <span>حالت تاریک</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleAbout}
              className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
                showAbout
                  ? 'border-[#d97724]/50 bg-[#d97724]/15 text-[#ececee]'
                  : 'border-white/[0.08] bg-[#18191b] text-[#ececee] hover:bg-[#202225]'
              }`}
            >
              <Info size={12} className="text-[#d97724]" />
              <span>درباره ما</span>
            </button>
          </div>

          {/* ردیف حساب کاربری، دکمه ویرایش و خروج */}
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-[11px]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[#9c9ea4]">
                  حساب:{' '}
                  <strong className="font-medium text-[#ececee]">{ownerDisplayName}</strong>
                </span>
                {authUser?.age && (
                  <span className="shrink-0 text-[10px] text-[#686a70] tabular-nums">
                    · {toPersianDigits(String(authUser.age))} سال
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleToggleEditProfile}
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    showEditProfile
                      ? 'border-[#d97724]/60 bg-[#d97724]/15 text-[#f59e0b]'
                      : 'border-white/10 bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
                  }`}
                  title="ویرایش نام و سن"
                  aria-label="ویرایش نام و سن"
                >
                  <Pencil size={10} />
                </button>
              </div>
              {(authUser?.method === 'phone' || authUser?.email) && (
                <div
                  dir="ltr"
                  className="mt-0.5 truncate text-right text-[10px] text-[#686a70] tabular-nums"
                >
                  {authUser.method === 'phone'
                    ? toPersianDigits(authUser.identifier)
                    : authUser.email}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                logoutCompanion();
                onClose();
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#18191b] px-2.5 py-1 text-[11px] text-red-400 transition-colors hover:border-red-500/40"
            >
              <LogOut size={12} />
              <span>خروج از حساب</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}