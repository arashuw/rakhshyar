import { useState } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Box,
  Eye,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import type { LessonId } from '../../store/useSimulationStore';

interface DashboardLightsGuideProps {
  onOpenLesson?: (lessonId: LessonId) => void;
}

type SeverityLevel = 'critical' | 'warning';

interface WarningLightItem {
  id: string;
  title: string;
  englishTitle: string;
  severity: SeverityLevel;
  severityLabel: string;
  dangerSummary: string;
  causes: string[];
  immediateAction: string;
  relatedLessonId?: LessonId;
  relatedLessonLabel?: string;
}

const WARNING_LIGHTS: WarningLightItem[] = [
  {
    id: 'oil-pressure',
    title: 'چراغ فشار روغن موتور',
    englishTitle: 'Oil Pressure Warning',
    severity: 'critical',
    severityLabel: 'خطر بحرانی · توقف فوری',
    dangerSummary:
      'ادامه رانندگی حتی برای چند دقیقه با این چراغ روشن، باعث یاتاقان زدن و قفل کردن کامل موتور می‌شود.',
    causes: [
      'کم شدن شدید سطح روغن موتور به دلیل نشتی یا روغن‌سوزی',
      'خرابی اویل‌پمپ (پمپ روغن) یا گرفتگی توری کارتل',
      'خرابی فشنگی فشار روغن یا استفاده از روغن نامناسب',
    ],
    immediateAction:
      'بلافاصله کنار جاده توقف کنید و موتور را خاموش کنید. پس از ۵ دقیقه سطح روغن را با گیج چک کنید؛ اگر روغن کم بود سرریز کنید و در غیر این صورت خودرو را با یدک‌کش به تعمیرگاه ببرید.',
    relatedLessonId: 'four-stroke-cycle',
    relatedLessonLabel: 'مشاهده اجزای داخلی موتور',
  },
  {
    id: 'coolant-temp',
    title: 'چراغ دمای آب (جوش آوردن)',
    englishTitle: 'Engine Coolant Temperature',
    severity: 'critical',
    severityLabel: 'خطر بحرانی · توقف فوری',
    dangerSummary:
      'بالا رفتن دمای موتور بیش از حد مجاز باعث سوختن واشر سرسیلندر و تاب برداشتن سرسیلندر می‌شود.',
    causes: [
      'کمبود آب رادیاتور یا نشتی از شلنگ‌ها و واترپمپ',
      'گیر کردن ترموستات در حالت بسته و نچرخیدن آب در رادیاتور',
      'از کار افتادن فن رادیاتور یا سوختن رله و فیوز فن',
    ],
    immediateAction:
      'خودرو را کنار بزنید، کولر را خاموش و بخاری را روی حداکثر گرما روشن کنید. در رادیاتور را به هیچ وجه تا سرد شدن کامل باز نکنید.',
    relatedLessonId: 'cooling-system',
    relatedLessonLabel: 'شبیه‌ساز سیستم خنک‌کاری و ترموستات',
  },
  {
    id: 'battery-charge',
    title: 'چراغ باتری و سیستم شارژ',
    englishTitle: 'Battery / Charging System',
    severity: 'critical',
    severityLabel: 'خطر بالا · نقص شارژ دینام',
    dangerSummary:
      'دینام باتری را شارژ نمی‌کند و خودرو فقط از ذخیره باتری تغذیه می‌شود؛ پس از تخلیه باتری خودرو خاموش می‌شود.',
    causes: [
      'پاره شدن یا شل شدن تسمه دینام (در برخی خودروها واترپمپ هم از کار می‌افتد)',
      'خرابی آفتامات، زغال‌ها یا دیودهای دینام',
      'سولفاته شدن یا شل بودن سر باتری‌ها و اتصال بدنه',
    ],
    immediateAction:
      'مصرف‌کننده‌های برقی (کولر، ضبط، چراغ‌های اضافه) را خاموش کنید، تسمه دینام را چشمی بررسی کنید و در کوتاه‌ترین زمان به برق‌کار خودرو مراجعه کنید.',
    relatedLessonId: 'charging-ecu',
    relatedLessonLabel: 'شبیه‌ساز مدار شارژ دینام و باتری',
  },
  {
    id: 'brake-system',
    title: 'چراغ سیستم ترمز / ترمز دستی',
    englishTitle: 'Brake System Warning',
    severity: 'critical',
    severityLabel: 'خطر ایمنی · بررسی فوری ترمز',
    dangerSummary:
      'اگر اهرم ترمز دستی کاملاً پایین است و این چراغ روشن مانده، قدرت ترمزگیری خودرو در خطر جدی است.',
    causes: [
      'پایین آمدن سطح روغن ترمز در مخزن به دلیل نشتی یا تمام شدن شدید لنت‌ها',
      'خرابی سنسور شناور مخزن روغن ترمز یا میکروسوئیچ زیر ترمز دستی',
      'نقص در مدار هیدرولیک ترمز',
    ],
    immediateAction:
      'با احتیاط و سرعت پایین توقف کنید، سطح روغن ترمز را در کاپوت چک کنید و در صورت خالی بودن مخزن از حرکت با خودرو خودداری کنید.',
    relatedLessonId: 'brake-booster-handbrake',
    relatedLessonLabel: 'شبیه‌ساز بوستر، روغن و ترمز دستی',
  },
  {
    id: 'check-engine',
    title: 'چراغ چک موتور',
    englishTitle: 'Check Engine (MIL)',
    severity: 'warning',
    severityLabel: 'هشدار فنی · مراجعه به تعمیرگاه',
    dangerSummary:
      'کامپیوتر خودرو (ECU) خطایی در احتراق، سوخت‌رسانی یا سنسورها ثبت کرده که باعث افزایش مصرف سوخت و افت توان می‌شود.',
    causes: [
      'خرابی سنسور اکسیژن، سنسور دور موتور (CKP) یا سنسور مپ (MAP)',
      'نقص در شمع‌ها، وایرها یا کوئل دوبل (بد کار کردن موتور)',
      'کیفیت پایین بنزین، کثیفی انژکتورها یا مشکل کاتالیزور',
    ],
    immediateAction:
      'اگر چراغ ثابت است، با آرامش تا تعمیرگاه برای دیاگ زدن برانید. اگر چراغ چشمک می‌زند، سرعت را کم کنید تا به کاتالیزور آسیب نرسد.',
    relatedLessonId: 'ecu-sensors',
    relatedLessonLabel: 'شبیه‌ساز سنسورهای موتور و ECU',
  },
  {
    id: 'abs-warning',
    title: 'چراغ ترمز ضدقفل (ABS)',
    englishTitle: 'Anti-lock Braking System',
    severity: 'warning',
    severityLabel: 'هشدار ایمنی · غیرفعال شدن ABS',
    dangerSummary:
      'ترمز عادی خودرو کار می‌کند، اما در ترمزگیری ناگهانی یا جاده لغزنده چرخ‌ها قفل می‌شوند و کنترل فرمان کم می‌شود.',
    causes: [
      'کثیف شدن یا خرابی سنسور سرعت چرخ (سنسور ABS)',
      'قطعی سیم‌کشی سنسور چرخ یا خرابی یونیت ABS',
      'افت شدید ولتاژ باتری هنگام استارت',
    ],
    immediateAction:
      'فاصله طولی بیشتری با خودروهای جلویی حفظ کنید، از ترمزهای ناگهانی بپرهیزید و برای بررسی سنسور چرخ‌ها به تعمیرگاه بروید.',
    relatedLessonId: 'disc-brake-abs',
    relatedLessonLabel: 'شبیه‌ساز ترمز دیسکی و پالس ABS',
  },
  {
    id: 'eps-steering',
    title: 'چراغ فرمان برقی (EPS)',
    englishTitle: 'Electric Power Steering',
    severity: 'warning',
    severityLabel: 'هشدار فنی · سفت شدن فرمان',
    dangerSummary:
      'موتور کمکی فرمان برقی از مدار خارج شده و چرخاندن فرمان به‌ویژه در سرعت‌های پایین بسیار سفت می‌شود.',
    causes: [
      'داغ کردن موتور برقی فرمان بر اثر چرخش‌های مداوم درجا',
      'نوسان ولتاژ باتری یا دینام',
      'خطا در سنسور گشتاور فرمان یا یونیت EPS',
    ],
    immediateAction:
      'خودرو را متوقف کنید، موتور را خاموش کرده و پس از ۱ دقیقه دوباره روشن کنید؛ اگر چراغ خاموش نشد به تعمیرگاه مراجعه کنید.',
    relatedLessonId: 'steering-system',
    relatedLessonLabel: 'شبیه‌ساز فرمان برقی EPS و هیدرولیک',
  },
  {
    id: 'airbag-srs',
    title: 'چراغ کیسه هوا (ایربگ)',
    englishTitle: 'Airbag / SRS System',
    severity: 'warning',
    severityLabel: 'هشدار ایمنی · عدم باز شدن ایربگ',
    dangerSummary:
      'در صورت بروز تصادف، کیسه‌های هوا و پیش‌کشنده کمربند ایمنی عمل نخواهند کرد.',
    causes: [
      'شل شدن یا قطع شدن سوکت زردرنگ زیر صندلی راننده یا شاگرد',
      'خرابی فلت فرمان (ساعتی فرمان)',
      'نقص در یونیت کنترل ایربگ یا سنسورهای ضربه',
    ],
    immediateAction:
      'اتصال سوکت‌های زیر صندلی جلو را بررسی کنید و در اولین فرصت برای عیب‌یابی به متخصص برق خودرو مراجعه کنید.',
  },
];

function DashboardSymbolSvg({ id, active, severity }: { id: string; active: boolean; severity: SeverityLevel }) {
  const activeColor = severity === 'critical' ? '#ef4444' : '#f59e0b';
  const strokeColor = active ? activeColor : '#52555c';

  switch (id) {
    case 'oil-pressure':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <path
            d="M8 14h6l4 4h14l7-5 2 2-7 8H15l-4-5H8v-4z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M18 11h8M22 11v4" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M41 19c0 2.5-1.8 4.2-1.8 4.2S37.4 21.5 37.4 19c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8z"
            fill={active ? activeColor : 'none'}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
        </svg>
      );

    case 'coolant-temp':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <path d="M24 5v15" stroke={strokeColor} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="21" r="3.5" fill={active ? activeColor : 'none'} stroke={strokeColor} strokeWidth="2" />
          <path d="M24 9h5M24 13h5M24 17h5" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M11 26c2.5-1.5 5-1.5 7.5 0s5 1.5 7.5 0 5-1.5 7.5 0"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'battery-charge':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <rect x="9" y="9" width="30" height="18" rx="2.5" fill="none" stroke={strokeColor} strokeWidth="2.2" />
          <path d="M14 6h4v3h-4zM30 6h4v3h-4z" fill="none" stroke={strokeColor} strokeWidth="2" />
          <path d="M14 18h5M31.5 15.5v5M29 18h5" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'brake-system':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <circle cx="24" cy="16" r="9.5" fill="none" stroke={strokeColor} strokeWidth="2.2" />
          <path d="M12 8.5a13 13 0 0 0 0 15M36 8.5a13 13 0 0 1 0 15" fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 11v6" stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="20.5" r="1.3" fill={strokeColor} />
        </svg>
      );

    case 'check-engine':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <path
            d="M15 11h14l3 3h4v9h-4l-2 3H17l-2-3h-3v-9h3l0-3z"
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M19 7h8M23 7v4M9 14v8M9 18h3" stroke={strokeColor} strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'abs-warning':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <circle cx="24" cy="16" r="10" fill="none" stroke={strokeColor} strokeWidth="2" />
          <path d="M11.5 8a13.5 13.5 0 0 0 0 16M36.5 8a13.5 13.5 0 0 1 0 16" fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <text
            x="24"
            y="18.8"
            textAnchor="middle"
            fill={strokeColor}
            fontSize="7.5"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            ABS
          </text>
        </svg>
      );

    case 'eps-steering':
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <circle cx="20" cy="16" r="9.5" fill="none" stroke={strokeColor} strokeWidth="2.1" />
          <circle cx="20" cy="16" r="2.2" fill="none" stroke={strokeColor} strokeWidth="1.8" />
          <path d="M11 15h6.5M22.5 15H29M20 18.5V25" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" />
          <path d="M36 9v8" stroke={strokeColor} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="36" cy="21.5" r="1.3" fill={strokeColor} />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 48 32" className="h-7 w-10">
          <circle cx="28" cy="9" r="2.5" fill="none" stroke={strokeColor} strokeWidth="2" />
          <path d="M27 13l-4 7v6h7" fill="none" stroke={strokeColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="17" cy="14" r="4.5" fill="none" stroke={strokeColor} strokeWidth="2" />
        </svg>
      );
  }
}

export function DashboardLightsGuide({ onOpenLesson }: DashboardLightsGuideProps) {
  const [selectedId, setSelectedId] = useState<string>(WARNING_LIGHTS[0].id);
  const [ignitionTestMode, setIgnitionTestMode] = useState(false);

  const selectedLight =
    WARNING_LIGHTS.find((item) => item.id === selectedId) ?? WARNING_LIGHTS[0];

  const isCritical = selectedLight.severity === 'critical';

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes dash-pulse-red {
          0%, 100% {
            filter: drop-shadow(0 0 6px rgba(239, 68, 68, 0.85));
            opacity: 1;
          }
          50% {
            filter: drop-shadow(0 0 2px rgba(239, 68, 68, 0.35));
            opacity: 0.72;
          }
        }
        @keyframes dash-pulse-amber {
          0%, 100% {
            filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.85));
            opacity: 1;
          }
          50% {
            filter: drop-shadow(0 0 2px rgba(245, 158, 11, 0.35));
            opacity: 0.78;
          }
        }
        .animate-dash-red {
          animation: dash-pulse-red 1.4s ease-in-out infinite;
        }
        .animate-dash-amber {
          animation: dash-pulse-amber 1.8s ease-in-out infinite;
        }
      `}</style>

      {/* پنل شبیه‌ساز صفحه کیلومتر خودرو */}
      <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0d0e10] p-3.5 shadow-inner sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-medium text-[#ececee]">
            روی چراغ روشن‌شده در پشت آمپر بزنید:
          </div>

          <button
            type="button"
            onClick={() => setIgnitionTestMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              ignitionTestMode
                ? 'border-[#d97724] bg-[#d97724]/20 text-[#f59e0b]'
                : 'border-white/10 bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
            }`}
          >
            <Eye size={12} />
            <span>{ignitionTestMode ? 'خاموش کردن تست' : 'تست سوئیچ باز'}</span>
          </button>
        </div>

        {/* شبکه چراغ‌های پشت آمپر */}
        <div className="grid grid-cols-4 gap-2">
          {WARNING_LIGHTS.map((light) => {
            const isSelected = light.id === selectedLight.id;
            const isLit = isSelected || ignitionTestMode;
            const lightIsCritical = light.severity === 'critical';

            return (
              <button
                key={light.id}
                type="button"
                onClick={() => {
                  setIgnitionTestMode(false);
                  setSelectedId(light.id);
                }}
                className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 transition-all ${
                  isSelected
                    ? lightIsCritical
                      ? 'border-red-500/60 bg-red-500/10'
                      : 'border-amber-500/60 bg-amber-500/10'
                    : 'border-white/[0.06] bg-[#141517] hover:border-white/15'
                }`}
              >
                <div
                  className={
                    isLit
                      ? lightIsCritical
                        ? 'animate-dash-red'
                        : 'animate-dash-amber'
                      : 'opacity-65'
                  }
                >
                  <DashboardSymbolSvg
                    id={light.id}
                    active={isLit}
                    severity={light.severity}
                  />
                </div>
                <span
                  className={`line-clamp-1 text-[10px] font-medium ${
                    isSelected ? 'text-[#ececee]' : 'text-[#7c7f87]'
                  }`}
                >
                  {light.title.replace('چراغ ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* کارت راهنمای کامل چراغ انتخاب‌شده */}
      <div
        className={`space-y-3.5 rounded-2xl border p-4 transition-colors ${
          isCritical
            ? 'border-red-500/30 bg-[#18191b]/95'
            : 'border-amber-500/30 bg-[#18191b]/95'
        }`}
      >
        {/* تیتر و نشانگر سطح خطر */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/[0.07] pb-3">
          <div>
            <h2 className="text-sm font-medium text-[#ececee] sm:text-base">
              {selectedLight.title}
            </h2>
            <div dir="ltr" className="text-right text-[11px] text-[#686a70]">
              {selectedLight.englishTitle}
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
              isCritical
                ? 'bg-red-500/15 text-red-400 ring-1 ring-red-500/30'
                : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
            }`}
          >
            {isCritical ? <ShieldAlert size={13} /> : <AlertTriangle size={13} />}
            <span>{selectedLight.severityLabel}</span>
          </span>
        </div>

        {/* میزان جدیت و خطر ادامه حرکت */}
        <div
          className={`rounded-xl p-3 text-xs leading-6 ${
            isCritical
              ? 'bg-red-500/10 text-red-200'
              : 'bg-amber-500/10 text-amber-100'
          }`}
        >
          <strong className="font-medium">میزان جدیت خطر: </strong>
          {selectedLight.dangerSummary}
        </div>

        {/* دلایل احتمالی */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#ececee]">
            <Wrench size={13} className="text-[#d97724]" />
            <span>دلایل احتمالی روشن شدن:</span>
          </div>
          <ul className="space-y-1 pr-1 text-xs leading-6 text-[#9c9ea4]">
            {selectedLight.causes.map((cause, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#686a70]" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* اقدام فوری راننده */}
        <div className="space-y-1 rounded-xl bg-[#121314] p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 size={13} />
            <span>اقدام فوری راننده:</span>
          </div>
          <p className="text-xs leading-6 text-[#ececee]/90">{selectedLight.immediateAction}</p>
        </div>

        {/* دکمه اتصال به شبیه‌ساز سه‌بعدی */}
        {onOpenLesson && selectedLight.relatedLessonId && (
          <button
            type="button"
            onClick={() => onOpenLesson(selectedLight.relatedLessonId as LessonId)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 py-2.5 text-xs font-medium text-[#38bdf8] transition-colors hover:bg-[#38bdf8]/20"
          >
            <Box size={14} />
            <span>{selectedLight.relatedLessonLabel ?? 'مشاهده در نمای سه‌بعدی'}</span>
          </button>
        )}
      </div>
    </div>
  );
}