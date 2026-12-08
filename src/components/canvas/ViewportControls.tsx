import { RotateCcw, Scissors, StepForward } from 'lucide-react';
import {
  useSimulationStore,
  type GearId,
  type AutoGearMode,
  type RoadType,
  type BrakeSurface,
  type SteeringAssistType,
  type FuelMode,
  type SkidScenario,
} from '../../store/useSimulationStore';
import { formatAngle, formatPercent, toPersianDigits } from '../../utils/persianFormat';

const GEAR_OPTIONS: { id: GearId; label: string }[] = [
  { id: 'N', label: 'خلاص (N)' },
  { id: '1', label: 'دنده ۱' },
  { id: '2', label: 'دنده ۲' },
  { id: '3', label: 'دنده ۳' },
  { id: '4', label: 'دنده ۴' },
  { id: '5', label: 'دنده ۵' },
  { id: 'R', label: 'عقب (R)' },
];

const AUTO_GEAR_OPTIONS: { id: AutoGearMode; label: string }[] = [
  { id: 'P', label: 'P (پارک)' },
  { id: 'R', label: 'R (عقب)' },
  { id: 'N', label: 'N (خلاص)' },
  { id: 'D1', label: 'D1 (سنگین)' },
  { id: 'D2', label: 'D2 (مستقیم)' },
  { id: 'D3', label: 'D3 (بزرگراه)' },
];

const ROAD_OPTIONS: { id: RoadType; label: string }[] = [
  { id: 'smooth', label: 'آسفالت صاف' },
  { id: 'bump', label: 'دست‌انداز شهری' },
  { id: 'rough', label: 'جاده ناهموار' },
];

const SURFACE_OPTIONS: { id: BrakeSurface; label: string }[] = [
  { id: 'dry', label: 'آسفالت خشک' },
  { id: 'wet', label: 'جاده خیس / یخ‌زده' },
];

const STEERING_ASSIST_OPTIONS: { id: SteeringAssistType; label: string }[] = [
  { id: 'hydraulic', label: 'هیدرولیک (روغنی)' },
  { id: 'eps', label: 'برقی EPS' },
];

const FUEL_OPTIONS: { id: FuelMode; label: string }[] = [
  { id: 'petrol', label: 'حالت بنزین' },
  { id: 'cng', label: 'حالت گاز (CNG)' },
];

const SKID_OPTIONS: { id: SkidScenario; title: string; subtitle: string }[] = [
  { id: 'normal', title: 'مسیر عادی', subtitle: 'Normal' },
  { id: 'oversteer', title: 'بیش‌فرمانی', subtitle: '(Oversteer)' },
  { id: 'understeer', title: 'کم‌فرمانی', subtitle: '(Understeer)' },
];

export function ViewportControls() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const speedPercent = useSimulationStore((s) => s.speedPercent);
  const setSpeedPercent = useSimulationStore((s) => s.setSpeedPercent);
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const setCrankAngle = useSimulationStore((s) => s.setCrankAngle);
  const setIsPlaying = useSimulationStore((s) => s.setIsPlaying);
  const stopEachStroke = useSimulationStore((s) => s.stopEachStroke);
  const setStopEachStroke = useSimulationStore((s) => s.setStopEachStroke);
  const isCutaway = useSimulationStore((s) => s.isCutaway);
  const toggleCutaway = useSimulationStore((s) => s.toggleCutaway);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const throttlePercent = useSimulationStore((s) => s.throttlePercent);
  const setThrottlePercent = useSimulationStore((s) => s.setThrottlePercent);
  const vvtAdvanceDeg = useSimulationStore((s) => s.vvtAdvanceDeg);
  const setVvtAdvanceDeg = useSimulationStore((s) => s.setVvtAdvanceDeg);
  const timingBeltIntact = useSimulationStore((s) => s.timingBeltIntact);
  const setTimingBeltIntact = useSimulationStore((s) => s.setTimingBeltIntact);
  const clutchPedalPercent = useSimulationStore((s) => s.clutchPedalPercent);
  const setClutchPedalPercent = useSimulationStore((s) => s.setClutchPedalPercent);
  const selectedGear = useSimulationStore((s) => s.selectedGear);
  const setSelectedGear = useSimulationStore((s) => s.setSelectedGear);
  const autoGearMode = useSimulationStore((s) => s.autoGearMode);
  const setAutoGearMode = useSimulationStore((s) => s.setAutoGearMode);
  const cvtRatioPercent = useSimulationStore((s) => s.cvtRatioPercent);
  const setCvtRatioPercent = useSimulationStore((s) => s.setCvtRatioPercent);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);
  const setSteeringPercent = useSimulationStore((s) => s.setSteeringPercent);
  const steeringAssistType = useSimulationStore((s) => s.steeringAssistType);
  const setSteeringAssistType = useSimulationStore((s) => s.setSteeringAssistType);
  const roadType = useSimulationStore((s) => s.roadType);
  const setRoadType = useSimulationStore((s) => s.setRoadType);
  const damperHealthPercent = useSimulationStore((s) => s.damperHealthPercent);
  const setDamperHealthPercent = useSimulationStore((s) => s.setDamperHealthPercent);
  const brakePedalPercent = useSimulationStore((s) => s.brakePedalPercent);
  const setBrakePedalPercent = useSimulationStore((s) => s.setBrakePedalPercent);
  const absEnabled = useSimulationStore((s) => s.absEnabled);
  const setAbsEnabled = useSimulationStore((s) => s.setAbsEnabled);
  const brakeSurface = useSimulationStore((s) => s.brakeSurface);
  const setBrakeSurface = useSimulationStore((s) => s.setBrakeSurface);
  const handbrakeEngaged = useSimulationStore((s) => s.handbrakeEngaged);
  const setHandbrakeEngaged = useSimulationStore((s) => s.setHandbrakeEngaged);
  const espActive = useSimulationStore((s) => s.espActive);
  const setEspActive = useSimulationStore((s) => s.setEspActive);
  const skidScenario = useSimulationStore((s) => s.skidScenario);
  const setSkidScenario = useSimulationStore((s) => s.setSkidScenario);
  const engineRpmPercent = useSimulationStore((s) => s.engineRpmPercent);
  const setEngineRpmPercent = useSimulationStore((s) => s.setEngineRpmPercent);
  const electricalLoadPercent = useSimulationStore((s) => s.electricalLoadPercent);
  const setElectricalLoadPercent = useSimulationStore((s) => s.setElectricalLoadPercent);
  const mapPressureKpa = useSimulationStore((s) => s.mapPressureKpa);
  const setMapPressureKpa = useSimulationStore((s) => s.setMapPressureKpa);
  const coolantTempC = useSimulationStore((s) => s.coolantTempC);
  const setCoolantTempC = useSimulationStore((s) => s.setCoolantTempC);
  const ckpSensorHealthy = useSimulationStore((s) => s.ckpSensorHealthy);
  const setCkpSensorHealthy = useSimulationStore((s) => s.setCkpSensorHealthy);
  const thermostatStuckClosed = useSimulationStore((s) => s.thermostatStuckClosed);
  const setThermostatStuckClosed = useSimulationStore((s) => s.setThermostatStuckClosed);
  const fuelMode = useSimulationStore((s) => s.fuelMode);
  const setFuelMode = useSimulationStore((s) => s.setFuelMode);

  const isEngineCrankLesson =
    activeLessonId === 'four-stroke-cycle' || activeLessonId === 'inline-four';
  const showCutawayButton =
    isEngineCrankLesson || activeLessonId === 'turbocharger' || activeLessonId === 'clutch';

  const currentGearLabel =
    GEAR_OPTIONS.find((g) => g.id === selectedGear)?.label ?? 'خلاص (N)';

  return (
    <div className="w-full max-w-full overflow-x-hidden border-t border-white/[0.08] bg-[#18191b] px-2.5 py-2 sm:px-4 sm:py-2.5">
      {activeLessonId === 'timing-vvt' && (
        <div className="mb-2.5 space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>زاویه آوانس فازر میل‌سوپاپ (VVT)</span>
              <span className="tabular-nums text-[#ececee]">
                +{toPersianDigits(vvtAdvanceDeg)}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={28}
              value={vvtAdvanceDeg}
              onChange={(e) => setVvtAdvanceDeg(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>

          <button
            type="button"
            onClick={() => setTimingBeltIntact(!timingBeltIntact)}
            className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
              timingBeltIntact
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/50 bg-red-500/15 text-red-300'
            }`}
          >
            وضعیت تسمه تایم:{' '}
            {timingBeltIntact
              ? 'سالم (هم‌زمانی ۲ به ۱ میل‌لنگ و میل‌سوپاپ)'
              : 'پاره شده! (توقف میل‌سوپاپ و خطر برخورد سوپاپ با پیستون)'}
          </button>
        </div>
      )}

      {activeLessonId === 'esp-ebd' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            {SKID_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSkidScenario(opt.id)}
                className={`flex min-w-0 flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-center leading-tight transition-colors ${
                  skidScenario === opt.id
                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                <span className="text-xs font-medium">{opt.title}</span>
                <span dir="ltr" className="mt-0.5 text-[10px] opacity-80">
                  {opt.subtitle}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setEspActive(!espActive)}
            className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
              espActive
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/50 bg-red-500/15 text-red-300'
            }`}
          >
            سامانه ESP:{' '}
            {espActive
              ? 'روشن (ترمزگیری هوشمند تک‌چرخ فعال)'
              : 'خاموش (انحراف بدنه در پیچ)'}
          </button>
        </div>
      )}

      {activeLessonId === 'brake-booster-handbrake' && (
        <div className="mb-2.5 space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>فشار روی پدال ترمز (تقویت‌شده با بوستر)</span>
              <span className="tabular-nums text-[#ececee]">
                {formatPercent(brakePedalPercent)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={brakePedalPercent}
              onChange={(e) => setBrakePedalPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>

          <button
            type="button"
            onClick={() => setHandbrakeEngaged(!handbrakeEngaged)}
            className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
              handbrakeEngaged
                ? 'border-red-500/50 bg-red-500/15 text-red-300'
                : 'border-white/10 bg-[#202225] text-[#ececee] hover:border-white/20'
            }`}
          >
            ترمز دستی: {handbrakeEngaged ? 'کشیده شده (قفل چرخ)' : 'آزاد'}
          </button>
        </div>
      )}

      {activeLessonId === 'fuel-system' && (
        <div className="mb-2.5 grid grid-cols-2 gap-2">
          {FUEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFuelMode(opt.id)}
              className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                opt.id === fuelMode
                  ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                  : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {activeLessonId === 'steering-system' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {STEERING_ASSIST_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSteeringAssistType(opt.id)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  opt.id === steeringAssistType
                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>زاویه چرخش غربیلک فرمان</span>
              <span className="tabular-nums text-[#ececee]">
                {steeringPercent === 0
                  ? 'مستقیم (۰٪)'
                  : steeringPercent < 0
                  ? `چپ (${toPersianDigits(Math.abs(steeringPercent))}٪)`
                  : `راست (${toPersianDigits(steeringPercent)}٪)`}
              </span>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              value={steeringPercent}
              onChange={(e) => setSteeringPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>
        </div>
      )}

      {activeLessonId === 'cvt-gearbox' && (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>تغییر پیوسته قطر پولی‌ها (از شروع حرکت تا بزرگراه)</span>
            <span className="tabular-nums text-[#ececee]">
              {formatPercent(cvtRatioPercent)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={cvtRatioPercent}
            onChange={(e) => setCvtRatioPercent(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[#686a70]">
            <span>۰٪ (شروع حرکت / گشتاور بالا)</span>
            <span>۵۰٪ (میانی)</span>
            <span>۱۰۰٪ (سرعت بزرگراه / اوردرایو)</span>
          </div>
        </div>
      )}

      {activeLessonId === 'cooling-system' && (
        <div className="mb-2.5 space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>دمای آب موتور (ECT)</span>
              <span className="tabular-nums text-[#ececee]">{toPersianDigits(coolantTempC)}°C</span>
            </div>
            <input
              type="range"
              min={15}
              max={115}
              value={coolantTempC}
              onChange={(e) => setCoolantTempC(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>

          <button
            type="button"
            onClick={() => setThermostatStuckClosed(!thermostatStuckClosed)}
            className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
              !thermostatStuckClosed
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/50 bg-red-500/15 text-red-300'
            }`}
          >
            ترموستات: {thermostatStuckClosed ? 'گیر کرده روی بسته (خطر جوش)' : 'سالم (باز شدن خودکار در ۸۵°C)'}
          </button>
        </div>
      )}

      {activeLessonId === 'ecu-sensors' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
                <span>فشار هوای منیفولد (MAP)</span>
                <span className="tabular-nums text-[#ececee]">
                  {toPersianDigits(mapPressureKpa)} kPa
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={100}
                value={mapPressureKpa}
                onChange={(e) => setMapPressureKpa(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#38bdf8]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
                <span>دمای آب رادیاتور (ECT)</span>
                <span className="tabular-nums text-[#ececee]">
                  {toPersianDigits(coolantTempC)}°C
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={115}
                value={coolantTempC}
                onChange={(e) => setCoolantTempC(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCkpSensorHealthy(!ckpSensorHealthy)}
            className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
              ckpSensorHealthy
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/50 bg-red-500/15 text-red-300'
            }`}
          >
            سنسور دور موتور (CKP): {ckpSensorHealthy ? 'سالم (ارسال پالس به ECU)' : 'قطع شده (بدون جرقه و پاشش)'}
          </button>
        </div>
      )}

      {activeLessonId === 'charging-ecu' && (
        <div className="mb-2.5 space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>دور موتور (سرعت چرخش دینام)</span>
              <span className="tabular-nums text-[#ececee]">{formatPercent(engineRpmPercent)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={engineRpmPercent}
              onChange={(e) => setEngineRpmPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>بار مصرف‌کننده‌ها (چراغ، کولر، گرم‌کن)</span>
              <span className="tabular-nums text-[#ececee]">
                {formatPercent(electricalLoadPercent)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={electricalLoadPercent}
              onChange={(e) => setElectricalLoadPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#38bdf8]"
            />
          </div>
        </div>
      )}

      {activeLessonId === 'disc-brake-abs' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            {SURFACE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBrakeSurface(opt.id)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  opt.id === brakeSurface
                    ? 'border-[#38bdf8] bg-[#38bdf8]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAbsEnabled(!absEnabled)}
              className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                absEnabled
                  ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                  : 'border-red-500/50 bg-red-500/10 text-red-300'
              }`}
            >
              ABS: {absEnabled ? 'روشن' : 'خاموش'}
            </button>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>فشار روی پدال ترمز</span>
              <span className="tabular-nums text-[#ececee]">
                {formatPercent(brakePedalPercent)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={brakePedalPercent}
              onChange={(e) => setBrakePedalPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>
        </div>
      )}

      {activeLessonId === 'macpherson' && (
        <div className="mb-2.5 space-y-2">
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            {ROAD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRoadType(opt.id)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  opt.id === roadType
                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
              <span>سلامت کمک‌فنر (میزان میرایی نوسان)</span>
              <span className="tabular-nums text-[#ececee]">
                {formatPercent(damperHealthPercent)}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={damperHealthPercent}
              onChange={(e) => setDamperHealthPercent(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
          </div>
        </div>
      )}

      {activeLessonId === 'differential' && (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>زاویه فرمان (تفاوت مسیر چرخ چپ و راست)</span>
            <span className="tabular-nums text-[#ececee]">
              {steeringPercent === 0
                ? 'مستقیم (۰٪)'
                : steeringPercent < 0
                ? `پیچ به چپ (${toPersianDigits(Math.abs(steeringPercent))}٪)`
                : `پیچ به راست (${toPersianDigits(steeringPercent)}٪)`}
            </span>
          </div>
          <input
            type="range"
            min={-100}
            max={100}
            value={steeringPercent}
            onChange={(e) => setSteeringPercent(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
          />
        </div>
      )}

      {activeLessonId === 'manual-gearbox' && (
        <div className="mb-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>انتخاب دنده (تعویض کشویی)</span>
            <span className="text-[#ececee]">{currentGearLabel}</span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {GEAR_OPTIONS.map((gear) => (
              <button
                key={gear.id}
                type="button"
                onClick={() => setSelectedGear(gear.id)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  gear.id === selectedGear
                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                {gear.id === 'N' ? 'خلاص' : gear.id === 'R' ? 'عقب' : toPersianDigits(gear.id)}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeLessonId === 'automatic-gearbox' && (
        <div className="mb-2.5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>انتخاب حالت گیربکس اتوماتیک (قفل کردن اعضای سیاره‌ای)</span>
            <span className="text-[#ececee]">
              {AUTO_GEAR_OPTIONS.find((m) => m.id === autoGearMode)?.label}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1 sm:gap-2">
            {AUTO_GEAR_OPTIONS.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setAutoGearMode(mode.id)}
                className={`rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                  mode.id === autoGearMode
                    ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                    : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:border-white/20 hover:text-[#ececee]'
                }`}
              >
                {mode.id}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeLessonId === 'clutch' && (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>فشار روی پدال کلاچ</span>
            <span className="tabular-nums text-[#ececee]">
              {formatPercent(clutchPedalPercent)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={clutchPedalPercent}
            onChange={(e) => setClutchPedalPercent(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
          />
        </div>
      )}

      {activeLessonId === 'turbocharger' && (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>فشار پدال گاز (دور موتور)</span>
            <span className="tabular-nums text-[#ececee]">{formatPercent(throttlePercent)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={throttlePercent}
            onChange={(e) => setThrottlePercent(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
          />
        </div>
      )}

      {isEngineCrankLesson && (
        <div className="mb-2.5">
          <div className="mb-1 flex items-center justify-between text-xs text-[#9c9ea4]">
            <span>کنترل دستی زاویه میل‌لنگ</span>
            <span className="tabular-nums text-[#ececee]">{formatAngle(crankAngle)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={719}
            value={Math.round(crankAngle)}
            onChange={(e) => {
              setIsPlaying(false);
              setCrankAngle(Number(e.target.value));
            }}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
          />
        </div>
      )}

      {/* دکمه‌های عمومی پایین پنل */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isEngineCrankLesson && (
            <button
              type="button"
              onClick={() => setStopEachStroke(!stopEachStroke)}
              className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
                stopEachStroke
                  ? 'border-[#d97724]/60 bg-[#d97724]/15 text-[#ececee]'
                  : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:text-[#ececee]'
              }`}
            >
              <StepForward size={15} strokeWidth={1.5} />
              <span>توقف در پایان هر کورس</span>
            </button>
          )}

          {showCutawayButton && (
            <button
              type="button"
              onClick={toggleCutaway}
              className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
                isCutaway
                  ? 'border-white/20 bg-[#202225] text-[#ececee]'
                  : 'border-white/10 bg-[#18191b] text-[#9c9ea4] hover:text-[#ececee]'
              }`}
            >
              <Scissors size={15} strokeWidth={1.5} />
              <span>برش مقطعی</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#202225] text-[#9c9ea4] transition-colors hover:text-[#ececee]"
            title="بازنشانی تنظیمات"
          >
            <RotateCcw size={15} strokeWidth={1.5} />
          </button>
        </div>

        {isEngineCrankLesson && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#9c9ea4]">سرعت / دور موتور</span>
            <input
              type="range"
              min={5}
              max={100}
              value={speedPercent}
              onChange={(e) => setSpeedPercent(Number(e.target.value))}
              className="h-1.5 w-28 cursor-pointer appearance-none rounded-lg bg-[#202225] accent-[#d97724]"
            />
            <span className="w-10 text-left text-xs font-medium text-[#ececee] tabular-nums">
              {formatPercent(speedPercent)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}