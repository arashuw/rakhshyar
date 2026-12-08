import { useMemo } from 'react';
import { Activity } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { IRANIAN_ENGINES } from '../../data/engines/iranianEngines';
import { toPersianDigits } from '../../utils/persianFormat';

const WIDTH = 480;
const HEIGHT = 140;
const PAD_X = 20;
const PAD_TOP = 18;
const PAD_BOTTOM = 24;
const PLOT_W = WIDTH - PAD_X * 2;
const PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM;

function angleToX(deg: number): number {
  return PAD_X + (deg / 720) * PLOT_W;
}

function normToY(val: number): number {
  // val: 0 (پایین) تا 1 (بالا)
  return PAD_TOP + (1 - val) * PLOT_H;
}

export function ValveTimingChart() {
  const activeEngineId = useSimulationStore((s) => s.activeEngineId);
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const speedPercent = useSimulationStore((s) => s.speedPercent);
  const setCrankAngle = useSimulationStore((s) => s.setCrankAngle);
  const setIsPlaying = useSimulationStore((s) => s.setIsPlaying);

  const engine = IRANIAN_ENGINES[activeEngineId];
  const cvvtAdvanceDeg = engine.hasCvvt
    ? Math.max(0, ((speedPercent - 20) / 80) * 24)
    : 0;

  const paths = useMemo(() => {
    const pistonPts: string[] = [];
    const intakePts: string[] = [];
    const exhaustPts: string[] = [];

    for (let deg = 0; deg <= 720; deg += 4) {
      const x = angleToX(deg);

      // منحنی موقعیت پیستون (TDC = 1, BDC = 0)
      const rad = (deg * Math.PI) / 180;
      const pistonNorm = (Math.cos(rad) + 1) / 2;
      pistonPts.push(`${x.toFixed(1)},${normToY(pistonNorm * 0.85 + 0.08).toFixed(1)}`);

      // منحنی لیفت سوپاپ هوا (با اعمال شیفت زنده CVVT)
      const effIntake = (deg + cvvtAdvanceDeg) % 720;
      const intakeLift =
        effIntake >= 0 && effIntake <= 185
          ? Math.sin((effIntake / 185) * Math.PI) * 0.72
          : 0;
      intakePts.push(`${x.toFixed(1)},${normToY(intakeLift).toFixed(1)}`);

      // منحنی لیفت سوپاپ دود
      const exhaustLift =
        deg >= 535 && deg <= 720
          ? Math.sin(((deg - 535) / 185) * Math.PI) * 0.72
          : 0;
      exhaustPts.push(`${x.toFixed(1)},${normToY(exhaustLift).toFixed(1)}`);
    }

    return {
      piston: `M ${pistonPts.join(' L ')}`,
      intake: `M ${intakePts.join(' L ')}`,
      exhaust: `M ${exhaustPts.join(' L ')}`,
    };
  }, [cvvtAdvanceDeg]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const clamped = Math.max(PAD_X, Math.min(WIDTH - PAD_X, clickX));
    const newAngle = ((clamped - PAD_X) / PLOT_W) * 720;
    setIsPlaying(false);
    setCrankAngle(newAngle);
  };

  const playheadX = angleToX(((crankAngle % 720) + 720) % 720);

  return (
    <div className="space-y-3 rounded-xl border border-white/8 bg-[#121314]/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <Activity size={15} strokeWidth={1.5} className="text-[#9c9ea4]" />
          <span>نمودار زنده حرکت پیستون و لیفت سوپاپ‌ها</span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#9c9ea4]">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#9c9ea4]" /> پیستون
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#38bdf8]" /> سوپاپ هوا
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-[#d97724]" /> سوپاپ دود
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        onClick={handleSvgClick}
        className="w-full cursor-crosshair select-none overflow-visible"
        style={{ direction: 'ltr' }}
      >
        {/* خطوط راهنمای ۱۸۰ درجه */}
        {[0, 180, 360, 540, 720].map((deg) => {
          const x = angleToX(deg);
          return (
            <g key={deg}>
              <line
                x1={x}
                y1={PAD_TOP}
                x2={x}
                y2={HEIGHT - PAD_BOTTOM}
                stroke="rgba(236,236,238,0.08)"
                strokeDasharray={deg === 360 ? '0' : '3 3'}
              />
              <text
                x={x}
                y={HEIGHT - 6}
                textAnchor="middle"
                fill="#686a70"
                fontSize="10"
                className="tabular-nums"
              >
                {toPersianDigits(deg)}°
              </text>
            </g>
          );
        })}

        {/* خط پایه */}
        <line
          x1={PAD_X}
          y1={HEIGHT - PAD_BOTTOM}
          x2={WIDTH - PAD_X}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="rgba(236,236,238,0.12)"
        />

        {/* منحنی پیستون */}
        <path
          d={paths.piston}
          fill="none"
          stroke="rgba(156,158,164,0.45)"
          strokeWidth="1.5"
        />

        {/* منحنی سوپاپ هوا */}
        <path d={paths.intake} fill="none" stroke="#38bdf8" strokeWidth="2" />

        {/* منحنی سوپاپ دود */}
        <path d={paths.exhaust} fill="none" stroke="#d97724" strokeWidth="2" />

        {/* نقطه جرقه در ۳۶۰ درجه */}
        <circle cx={angleToX(360)} cy={PAD_TOP + 6} r="3.5" fill="#fb923c" />

        {/* خط زنده زمان فعلی (Playhead) */}
        <line
          x1={playheadX}
          y1={PAD_TOP - 4}
          x2={playheadX}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="#ececee"
          strokeWidth="1.25"
        />
        <circle cx={playheadX} cy={PAD_TOP - 4} r="3" fill="#ececee" />
      </svg>

      <div className="flex items-center justify-between text-[11px] text-[#686a70]">
        <span>روی هر نقطه از نمودار کلیک کنید تا موتور در همان زاویه متوقف شود</span>
        {engine.hasCvvt && (
          <span className="text-[#d97724]">منحنی آبی با افزایش دور موتور شیفت می‌خورد</span>
        )}
      </div>
    </div>
  );
}