import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Gauge,
  Thermometer,
  Activity,
  Sparkles,
} from 'lucide-react';
import { toPersianDigits } from '../../utils/persianFormat';

export type PowertrainLabVariant = 'turbo' | 'hybrid' | 'at-planetary' | 'cvt-belt';
type HybridDriveState = 'ev' | 'hybrid' | 'regen';

interface ForeignPowertrainLabProps {
  defaultMode?: PowertrainLabVariant;
}

interface VariantMeta {
  badge: string;
  title: string;
  comparisonNote: string;
  accentColor: string;
}

const VARIANT_META: Record<PowertrainLabVariant, VariantMeta> = {
  turbo: {
    badge: 'مقایسه بین‌المللی · موتورهای T-GDI و Twin-Scroll',
    title: 'شبیه‌ساز توربوشارژر و تزریق مستقیم (T-GDI)',
    comparisonNote:
      'در پیشرانه‌های مدرن (مانند هیوندای سانتافه و توسان توربو، کیا اسپورتیج و تویوتا C-HR)، سوخت با فشار بالای ۱۵۰ تا ۲۰۰ بار مستقیماً داخل سیلندر پاشیده می‌شود و توربین Twin-Scroll گازهای اگزوز را در دو کانال مجزا دریافت می‌کند تا تأخیر توربو (Turbo Lag) نسبت به نمونه‌های داخلی به حداقل برسد.',
    accentColor: '#f59e0b',
  },
  hybrid: {
    badge: 'فناوری روز · پیشرانه هیبریدی سری-موازی (THS)',
    title: 'شبیه‌ساز جریان انرژی در سیستم هیبرید',
    comparisonNote:
      'در خودروهای هیبریدی (مانند تویوتا پریوس، کرولا هیبرید و هیوندای سوناتا هیبرید)، موتور بنزینی با چرخه اقتصادی اتکینسون کار می‌کند و در ترافیک خاموش می‌شود تا حرکت تماماً با موتور برقی انجام شود؛ هنگام ترمزگیری نیز موتور برقی نقش ژنراتور را بازی کرده و باتری را شارژ می‌کند.',
    accentColor: '#38bdf8',
  },
  'at-planetary': {
    badge: 'انتقال قدرت مدرن · گیربکس اتوماتیک ۶ تا ۸ سرعته',
    title: 'شبیه‌ساز سری دنده‌های سیاره‌ای چندسرعته (Multi-Speed AT)',
    comparisonNote:
      'گیربکس‌های اتوماتیک جدید (مانند گیربکس‌های آیسین تویوتا و هیوندای/کیا در مقایسه با AL4 و AT6) با داشتن ۶ تا ۸ دنده جلو و قفل زودهنگام مبدل گشتاور (Lock-up Clutch)، در سرعت‌های بزرگراهی دور موتور را زیر ۲۰۰۰ RPM نگه می‌دارند و استهلاک حرارتی روغن را کاهش می‌دهند.',
    accentColor: '#d97724',
  },
  'cvt-belt': {
    badge: 'انتقال قدرت پیوسته · گیربکس CVT با دنده استارت مکانیکی',
    title: 'شبیه‌ساز تغییر پیوسته قطر پولی‌ها و تسمه فولادی',
    comparisonNote:
      'در نسل جدید گیربکس‌های CVT (مانند Direct-Shift CVT تویوتا کرولا و یاریس یا گیربکس‌های نیسان و چری)، یک دنده مکانیکی برای شروع حرکت اولیه اضافه شده تا فشار از روی تسمه فولادی برداشته شود و شتاب اولیه خودرو حس گیربکس دنده‌ای داشته باشد.',
    accentColor: '#34d399',
  },
};

function formatNum(val: number): string {
  return toPersianDigits(Math.round(val).toLocaleString('en-US'));
}

export function ForeignPowertrainLab({ defaultMode = 'turbo' }: ForeignPowertrainLabProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [throttle, setThrottle] = useState(55);
  const [hybridState, setHybridState] = useState<HybridDriveState>('hybrid');
  const [gearIndex, setGearIndex] = useState(4);
  const [cvtSpan, setCvtSpan] = useState(50);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const phaseRef = useRef(0);

  const meta = VARIANT_META[defaultMode];

  const telemetry = useMemo(() => {
    if (defaultMode === 'turbo') {
      const rpm = 950 + throttle * 58;
      const boostBar = Number(((throttle / 100) * 1.45).toFixed(2));
      const turbineRpm = Math.round(throttle * 1550);
      const intakeTemp = Math.round(42 + throttle * 0.22);
      return {
        primaryLabel: 'دور موتور / فشار ریل',
        primaryValue: `${toPersianDigits(String(Math.round(rpm)))} rpm · ${toPersianDigits(
          String(Math.round(60 + throttle * 1.4))
        )} bar`,
        secondaryLabel: 'فشار بوست توربو',
        secondaryValue: `${toPersianDigits(String(boostBar))} bar`,
        tertiaryLabel: 'توربین / دمای هوا',
        tertiaryValue: `${formatNum(turbineRpm)} rpm · ${toPersianDigits(String(intakeTemp))}°C`,
      };
    }

    if (defaultMode === 'hybrid') {
      const batteryPct =
        hybridState === 'ev' ? 68 : hybridState === 'regen' ? 78 : 54;
      const speedKmh =
        hybridState === 'ev'
          ? 36
          : hybridState === 'regen'
          ? 62
          : Math.round(45 + throttle * 0.9);
      const flowText =
        hybridState === 'ev'
          ? 'باتری ← موتور برقی'
          : hybridState === 'regen'
          ? 'چرخ ← شارژ باتری'
          : 'بنزینی + برقی ← چرخ';
      return {
        primaryLabel: 'سرعت خودرو',
        primaryValue: `${toPersianDigits(String(speedKmh))} km/h`,
        secondaryLabel: 'شارژ باتری (SOC)',
        secondaryValue: `${toPersianDigits(String(batteryPct))}٪`,
        tertiaryLabel: 'مسیر توان',
        tertiaryValue: flowText,
      };
    }

    if (defaultMode === 'at-planetary') {
      const ratio = (3.45 - gearIndex * 0.34).toFixed(2);
      const lockupActive = gearIndex >= 3;
      return {
        primaryLabel: 'دنده درگیر',
        primaryValue: `دنده ${toPersianDigits(String(gearIndex))} از ۸`,
        secondaryLabel: 'نسبت انتقال',
        secondaryValue: `${toPersianDigits(ratio)} به ۱`,
        tertiaryLabel: 'مبدل گشتاور',
        tertiaryValue: lockupActive ? 'قفل مستقیم (Lock-Up)' : 'هیدرولیکی',
      };
    }

    const ratio = (2.6 - (cvtSpan / 100) * 2.05).toFixed(2);
    const launchGear = cvtSpan < 20;
    return {
      primaryLabel: 'نسبت پولی‌ها',
      primaryValue: `${toPersianDigits(ratio)} به ۱`,
      secondaryLabel: 'حالت انتقال قدرت',
      secondaryValue: launchGear ? 'دنده استارت مکانیکی' : 'تسمه فولادی پیوسته',
      tertiaryLabel: 'دور موتور بهینه',
      tertiaryValue: `${toPersianDigits(String(Math.round(1700 + cvtSpan * 24)))} rpm`,
    };
  }, [defaultMode, throttle, hybridState, gearIndex, cvtSpan]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = 560;
    const H = 260;
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    let lastTime = performance.now();

    const drawGrid = () => {
      ctx.fillStyle = '#111214';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    };

    const drawTurboScene = (dt: number) => {
      const speedFactor = 0.25 + (throttle / 100) * 1.5;
      if (isPlaying) phaseRef.current += dt * 0.004 * speedFactor;
      const p = phaseRef.current;
      drawGrid();

      ctx.fillStyle = '#1b1d21';
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(36, 42, 136, 164, 14);
      ctx.fill();
      ctx.stroke();

      const pistonOffset = Math.sin(p * 3.4) * 20;
      ctx.fillStyle = '#262930';
      ctx.fillRect(62, 68, 84, 114);

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(99, 58, 10, 14);
      if (Math.sin(p * 3.4) > 0.6) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.moveTo(104, 72);
        ctx.lineTo(84, 100 + pistonOffset);
        ctx.lineTo(124, 100 + pistonOffset);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#d97724';
      ctx.beginPath();
      ctx.roundRect(72, 104 + pistonOffset, 64, 30, 6);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(172, 80);
      ctx.lineTo(278, 80);
      ctx.lineTo(278, 99);
      ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const prog = (p * 0.75 + i / 5) % 1;
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.arc(176 + prog * 100, 80, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const tx = 278;
      const ty = 130;
      ctx.fillStyle = '#18191b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(p * 7);
      for (let b = 0; b < 8; b++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = b % 2 === 0 ? '#f59e0b' : '#38bdf8';
        ctx.fillRect(-2.5, -28, 5, 28);
      }
      ctx.restore();

      ctx.fillStyle = '#18191b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(388, 56, 134, 62, 12);
      ctx.fill();
      ctx.stroke();

      for (let f = 0; f < 5; f++) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(402, 68 + f * 9);
        ctx.lineTo(508, 68 + f * 9);
        ctx.stroke();
      }

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(316, 130);
      ctx.lineTo(455, 130);
      ctx.lineTo(455, 118);
      ctx.moveTo(388, 87);
      ctx.lineTo(352, 87);
      ctx.lineTo(352, 176);
      ctx.lineTo(172, 176);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const prog = (p * 0.9 + i / 6) % 1;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(352 - prog * 172, 176, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawHybridScene = (dt: number) => {
      if (isPlaying) phaseRef.current += dt * 0.0032;
      const p = phaseRef.current;
      drawGrid();

      const iceActive = hybridState === 'hybrid';
      const evActive = true;

      ctx.fillStyle = iceActive ? '#201c16' : '#161719';
      ctx.strokeStyle = iceActive ? '#f59e0b' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(36, 38, 152, 68, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#152028';
      ctx.strokeStyle = hybridState === 'regen' ? '#34d399' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(36, 142, 152, 68, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#15221e';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(374, 90, 150, 68, 12);
      ctx.fill();
      ctx.stroke();

      const drawFlow = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        color: string,
        enabled: boolean,
        reverse = false
      ) => {
        ctx.strokeStyle = enabled ? color : 'rgba(255,255,255,0.08)';
        ctx.lineWidth = enabled ? 4 : 2;
        ctx.setLineDash([8, 7]);
        ctx.lineDashOffset = reverse ? p * 28 : -p * 28;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawFlow(188, 72, 374, 116, '#f59e0b', iceActive, false);
      drawFlow(
        188,
        176,
        374,
        132,
        hybridState === 'regen' ? '#34d399' : '#38bdf8',
        evActive,
        hybridState === 'regen'
      );

      ctx.save();
      ctx.translate(282, 124);
      ctx.rotate(hybridState === 'regen' ? -p * 2.2 : p * 3.8);
      ctx.fillStyle = '#121314';
      ctx.strokeStyle = '#ececee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -22);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawAtPlanetaryScene = (dt: number) => {
      const speedFactor = 0.4 + gearIndex * 0.28;
      if (isPlaying) phaseRef.current += dt * 0.0038 * speedFactor;
      const p = phaseRef.current;
      drawGrid();

      const lockup = gearIndex >= 3;
      ctx.fillStyle = '#1b1d21';
      ctx.strokeStyle = lockup ? '#34d399' : '#d97724';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(46, 62, 152, 124, 18);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(122, 124);
      ctx.rotate(p * 2.4);
      ctx.strokeStyle = lockup ? 'rgba(52, 211, 153, 0.5)' : 'rgba(217, 119, 36, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#9c9ea4';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(198, 124);
      ctx.lineTo(310, 124);
      ctx.stroke();

      const cx = 415;
      const cy = 124;
      ctx.strokeStyle = 'rgba(217, 119, 36, 0.6)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 74, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p * 3);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (let i = 0; i < 4; i++) {
        const angle = p * 1.4 + (i * Math.PI) / 2;
        const px = cx + Math.cos(angle) * 47;
        const py = cy + Math.sin(angle) * 47;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawCvtBeltScene = (dt: number) => {
      const speedFactor = 0.45 + (cvtSpan / 100) * 1.2;
      if (isPlaying) phaseRef.current += dt * 0.004 * speedFactor;
      const p = phaseRef.current;
      drawGrid();

      const t = cvtSpan / 100;
      const rPrimary = 28 + t * 30;
      const rSecondary = 58 - t * 30;
      const x1 = 165;
      const x2 = 395;
      const cy = 124;

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 6.5;
      ctx.setLineDash([11, 7]);
      ctx.lineDashOffset = -p * 32;
      ctx.beginPath();
      ctx.moveTo(x1, cy - rPrimary);
      ctx.lineTo(x2, cy - rSecondary);
      ctx.moveTo(x1, cy + rPrimary);
      ctx.lineTo(x2, cy + rSecondary);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawPulley = (x: number, r: number, rot: number, color: string) => {
        ctx.save();
        ctx.translate(x, cy);
        ctx.rotate(rot);
        ctx.fillStyle = '#1b1d21';
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let s = 0; s < 6; s++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -r + 3);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawPulley(x1, rPrimary, p * 3, '#f59e0b');
      drawPulley(x2, rSecondary, p * 3 * (rPrimary / rSecondary), '#38bdf8');
    };

    const renderLoop = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (defaultMode === 'turbo') drawTurboScene(dt);
      else if (defaultMode === 'hybrid') drawHybridScene(dt);
      else if (defaultMode === 'at-planetary') drawAtPlanetaryScene(dt);
      else drawCvtBeltScene(dt);

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [defaultMode, isPlaying, throttle, hybridState, gearIndex, cvtSpan]);

  const lockup = gearIndex >= 3;
  const rPrimaryMm = Math.round((28 + (cvtSpan / 100) * 30) * 2);
  const rSecondaryMm = Math.round((58 - (cvtSpan / 100) * 30) * 2);

  return (
    <div
      dir="rtl"
      className="space-y-3 rounded-xl border border-white/[0.08] bg-[#18191b]/90 p-3 text-[#ececee] sm:p-3.5"
    >
      {/* سربرگ تمیز و بدون شلوغی اضافه */}
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-1">
          <div
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#121314] px-2 py-0.5 text-[10px] font-medium"
            style={{ color: meta.accentColor }}
          >
            <Sparkles size={10} />
            <span>{meta.badge}</span>
          </div>
          <h2 className="text-sm font-medium text-[#ececee]">{meta.title}</h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#202225] px-2 py-1 text-[11px] text-[#ececee] hover:border-[#d97724]/60"
          >
            {isPlaying ? <Pause size={11} /> : <Play size={11} />}
            <span>{isPlaying ? 'توقف' : 'ادامه'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              phaseRef.current = 0;
              setThrottle(55);
              setGearIndex(4);
              setCvtSpan(50);
              setHybridState('hybrid');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#202225] px-2 py-1 text-[11px] text-[#9c9ea4] hover:text-[#ececee]"
          >
            <RotateCcw size={11} />
            <span>ریست</span>
          </button>
        </div>
      </div>

      {/* بوم انیمیشن */}
      <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111214]">
        <div className="relative">
          <canvas ref={canvasRef} className="block aspect-[560/260] w-full" />

          {defaultMode === 'turbo' && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-3.5 pb-2.5 text-[10px] font-medium">
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#38bdf8]">
                اینترکولر
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#f59e0b]">
                توربین Twin-Scroll
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#ececee]">
                سیلندر GDI
              </span>
            </div>
          )}

          {defaultMode === 'hybrid' && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-3.5 pb-2.5 text-[10px] font-medium">
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-emerald-400">
                دیفرانسیل و چرخ‌ها
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#ececee]">
                تقسیم‌کننده توان
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#38bdf8]">
                بنزینی + برقی
              </span>
            </div>
          )}

          {defaultMode === 'at-planetary' && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-3.5 pb-2.5 text-[10px] font-medium">
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#d97724]">
                سیاره‌ای (دنده {toPersianDigits(String(gearIndex))} از ۸)
              </span>
              <span
                className={`rounded bg-[#18191b]/90 px-1.5 py-0.5 ${
                  lockup ? 'text-emerald-400' : 'text-[#f59e0b]'
                }`}
              >
                مبدل: {lockup ? 'قفل Lock-Up' : 'هیدرولیک'}
              </span>
            </div>
          )}

          {defaultMode === 'cvt-belt' && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-between px-3.5 pb-2.5 text-[10px] font-medium">
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#38bdf8]">
                خروجی ({toPersianDigits(String(rSecondaryMm))} mm)
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-emerald-400">
                تسمه فولادی
              </span>
              <span className="rounded bg-[#18191b]/90 px-1.5 py-0.5 text-[#f59e0b]">
                ورودی ({toPersianDigits(String(rPrimaryMm))} mm)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* نوار اطلاعات زنده */}
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        <div className="flex items-center gap-2 rounded-lg bg-[#121314] px-2.5 py-2">
          <Gauge size={13} className="shrink-0 text-[#38bdf8]" />
          <div>
            <div className="text-[10px] text-[#9c9ea4]">{telemetry.primaryLabel}</div>
            <div className="text-[11px] font-medium text-[#ececee] tabular-nums">
              {telemetry.primaryValue}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-[#121314] px-2.5 py-2">
          <Activity size={13} className="shrink-0 text-[#f59e0b]" />
          <div>
            <div className="text-[10px] text-[#9c9ea4]">{telemetry.secondaryLabel}</div>
            <div className="text-[11px] font-medium text-[#ececee] tabular-nums">
              {telemetry.secondaryValue}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-[#121314] px-2.5 py-2">
          <Thermometer size={13} className="shrink-0 text-emerald-400" />
          <div>
            <div className="text-[10px] text-[#9c9ea4]">{telemetry.tertiaryLabel}</div>
            <div className="text-[11px] font-medium text-[#ececee] tabular-nums">
              {telemetry.tertiaryValue}
            </div>
          </div>
        </div>
      </div>

      {/* کنترل‌های تعاملی اختصاصی */}
      {defaultMode === 'turbo' && (
        <div className="space-y-1 rounded-lg bg-[#121314] px-3 py-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9c9ea4]">فشار پدال گاز (دور توربین و فشار بوست)</span>
            <strong className="text-[#f59e0b] tabular-nums">
              {toPersianDigits(String(throttle))}٪
            </strong>
          </div>
          <input
            type="range"
            min={15}
            max={100}
            value={throttle}
            onChange={(e) => setThrottle(Number(e.target.value))}
            className="h-1.5 w-full accent-[#d97724]"
          />
        </div>
      )}

      {defaultMode === 'hybrid' && (
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setHybridState('ev')}
            className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
              hybridState === 'ev'
                ? 'border-[#38bdf8] bg-[#38bdf8]/15 text-[#38bdf8]'
                : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4]'
            }`}
          >
            تمام‌برقی (EV)
          </button>
          <button
            type="button"
            onClick={() => setHybridState('hybrid')}
            className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
              hybridState === 'hybrid'
                ? 'border-[#f59e0b] bg-[#f59e0b]/15 text-[#f59e0b]'
                : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4]'
            }`}
          >
            ترکیبی (Hybrid)
          </button>
          <button
            type="button"
            onClick={() => setHybridState('regen')}
            className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
              hybridState === 'regen'
                ? 'border-emerald-400 bg-emerald-400/15 text-emerald-400'
                : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4]'
            }`}
          >
            شارژ ترمز (Regen)
          </button>
        </div>
      )}

      {defaultMode === 'at-planetary' && (
        <div className="space-y-1 rounded-lg bg-[#121314] px-3 py-2">
          <div className="text-[10px] text-[#9c9ea4]">انتخاب دنده در گیربکس ۸ سرعته:</div>
          <div className="grid grid-cols-8 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGearIndex(g)}
                className={`rounded border py-1 text-[11px] font-medium tabular-nums transition-colors ${
                  gearIndex === g
                    ? 'border-[#d97724] bg-[#d97724]/20 text-[#ececee]'
                    : 'border-white/[0.08] bg-[#18191b] text-[#9c9ea4]'
                }`}
              >
                {toPersianDigits(String(g))}
              </button>
            ))}
          </div>
        </div>
      )}

      {defaultMode === 'cvt-belt' && (
        <div className="space-y-1 rounded-lg bg-[#121314] px-3 py-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9c9ea4]">تغییر پیوسته قطر پولی‌ها</span>
            <strong className="text-emerald-400 tabular-nums">
              {toPersianDigits(String(cvtSpan))}٪
            </strong>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={cvtSpan}
            onChange={(e) => setCvtSpan(Number(e.target.value))}
            className="h-1.5 w-full accent-emerald-400"
          />
        </div>
      )}

      {/* توضیح مهندسی و مقایسه با نمونه‌های داخلی */}
      <div className="rounded-lg border border-white/[0.06] bg-[#121314]/80 px-3 py-2 text-[11px] leading-5 text-[#9c9ea4]">
        <strong className="text-[#ececee]">تفاوت فنی با نمونه‌های داخلی: </strong>
        {meta.comparisonNote}
      </div>
    </div>
  );
}