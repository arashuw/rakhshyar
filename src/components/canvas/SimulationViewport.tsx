import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { useSimulationStore, type GearId, type LessonId } from '../../store/useSimulationStore';
import { ENGINE_LIST, IRANIAN_ENGINES } from '../../data/engines/iranianEngines';
import { formatAngle, formatPercent, toPersianDigits } from '../../utils/persianFormat';
import { FourStrokeEngineScene } from '../../scenes/engine/FourStrokeEngineScene';
import { ViewportControls } from './ViewportControls';
import { ErrorBoundary } from '../common/ErrorBoundary';

const InlineFourEngineScene = lazy(() =>
  import('../../scenes/engine/InlineFourEngineScene').then((m) => ({
    default: m.InlineFourEngineScene,
  }))
);
const TurbochargerScene = lazy(() =>
  import('../../scenes/engine/TurbochargerScene').then((m) => ({
    default: m.TurbochargerScene,
  }))
);
const TimingVvtScene = lazy(() =>
  import('../../scenes/engine/TimingVvtScene').then((m) => ({
    default: m.TimingVvtScene,
  }))
);
const ClutchScene = lazy(() =>
  import('../../scenes/drivetrain/ClutchScene').then((m) => ({
    default: m.ClutchScene,
  }))
);
const ManualGearboxScene = lazy(() =>
  import('../../scenes/drivetrain/ManualGearboxScene').then((m) => ({
    default: m.ManualGearboxScene,
  }))
);
const AutomaticGearboxScene = lazy(() =>
  import('../../scenes/drivetrain/AutomaticGearboxScene').then((m) => ({
    default: m.AutomaticGearboxScene,
  }))
);
const CvtGearboxScene = lazy(() =>
  import('../../scenes/drivetrain/CvtGearboxScene').then((m) => ({
    default: m.CvtGearboxScene,
  }))
);
const DifferentialScene = lazy(() =>
  import('../../scenes/drivetrain/DifferentialScene').then((m) => ({
    default: m.DifferentialScene,
  }))
);
const MacPhersonScene = lazy(() =>
  import('../../scenes/chassis/MacPhersonScene').then((m) => ({
    default: m.MacPhersonScene,
  }))
);
const DiscBrakeAbsScene = lazy(() =>
  import('../../scenes/chassis/DiscBrakeAbsScene').then((m) => ({
    default: m.DiscBrakeAbsScene,
  }))
);
const SteeringSystemScene = lazy(() =>
  import('../../scenes/chassis/SteeringSystemScene').then((m) => ({
    default: m.SteeringSystemScene,
  }))
);
const BrakeBoosterHandbrakeScene = lazy(() =>
  import('../../scenes/chassis/BrakeBoosterHandbrakeScene').then((m) => ({
    default: m.BrakeBoosterHandbrakeScene,
  }))
);
const EspStabilityScene = lazy(() =>
  import('../../scenes/chassis/EspStabilityScene').then((m) => ({
    default: m.EspStabilityScene,
  }))
);
const ChargingEcuScene = lazy(() =>
  import('../../scenes/electrical/ChargingEcuScene').then((m) => ({
    default: m.ChargingEcuScene,
  }))
);
const EcuSensorsScene = lazy(() =>
  import('../../scenes/electrical/EcuSensorsScene').then((m) => ({
    default: m.EcuSensorsScene,
  }))
);
const CoolingSystemScene = lazy(() =>
  import('../../scenes/electrical/CoolingSystemScene').then((m) => ({
    default: m.CoolingSystemScene,
  }))
);
const FuelSystemScene = lazy(() =>
  import('../../scenes/electrical/FuelSystemScene').then((m) => ({
    default: m.FuelSystemScene,
  }))
);

const CAMERA_POSITIONS: Record<LessonId, [number, number, number]> = {
  'four-stroke-cycle': [0, 0.25, 7.8],
  'inline-four': [0, 1.2, 8.2],
  turbocharger: [0, 0.4, 6.2],
  'timing-vvt': [0, 0.25, 6.2],
  clutch: [0.4, 0.8, 6.4],
  'manual-gearbox': [0, 1.4, 7.6],
  'automatic-gearbox': [0, 0.4, 5.8],
  'cvt-gearbox': [0, 0.3, 6.0],
  differential: [0, 1.8, 7.6],
  macpherson: [0.6, 0.8, 6.8],
  'disc-brake-abs': [0.6, 0.5, 5.8],
  'steering-system': [0, 0.4, 6.4],
  'brake-booster-handbrake': [0, 0.15, 6.2],
  'esp-ebd': [0, 2.4, 5.4],
  'charging-ecu': [0, 0.2, 6.2],
  'ecu-sensors': [0, 0.1, 6.6],
  'cooling-system': [0, 0.15, 6.2],
  'fuel-system': [0, 0.15, 6.2],
};

const GEAR_INFO: Record<GearId, { label: string; ratioText: string; outputRpm: number }> = {
  N: { label: 'خلاص (N)', ratioText: 'قطع ارتباط', outputRpm: 0 },
  '1': { label: 'دنده ۱', ratioText: '۳.۴۵ به ۱', outputRpm: 580 },
  '2': { label: 'دنده ۲', ratioText: '۱.۸۷ به ۱', outputRpm: 1070 },
  '3': { label: 'دنده ۳', ratioText: '۱.۲۸ به ۱', outputRpm: 1560 },
  '4': { label: 'دنده ۴', ratioText: '۰.۹۵ به ۱', outputRpm: 2105 },
  '5': { label: 'دنده ۵', ratioText: '۰.۷۷ به ۱', outputRpm: 2595 },
  R: { label: 'عقب (R)', ratioText: '۳.۳۳- به ۱', outputRpm: -600 },
};

function getCurrentPhaseInfo(angle: number) {
  const normalized = ((angle % 720) + 720) % 720;
  if (normalized < 180) return { step: 1, name: 'مکش', intake: 'باز', exhaust: 'بسته', piston: 'پایین‌رو' };
  if (normalized < 360) return { step: 2, name: 'تراکم', intake: 'بسته', exhaust: 'بسته', piston: 'بالارو' };
  if (normalized < 540) return { step: 3, name: 'احتراق', intake: 'بسته', exhaust: 'بسته', piston: 'پایین‌رو' };
  return { step: 4, name: 'تخلیه', intake: 'بسته', exhaust: 'باز', piston: 'بالارو' };
}

function ActiveScene({
  lessonId,
  onSceneReady,
}: {
  lessonId: LessonId;
  onSceneReady: () => void;
}) {
  const readyCallbackRef = useRef(onSceneReady);
  readyCallbackRef.current = onSceneReady;

  useEffect(() => {
    let rafId = 0;
    const id = requestAnimationFrame(() => {
      rafId = requestAnimationFrame(() => {
        readyCallbackRef.current();
      });
    });
    return () => {
      cancelAnimationFrame(id);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [lessonId]);

  switch (lessonId) {
    case 'esp-ebd':
      return <EspStabilityScene />;
    case 'timing-vvt':
      return <TimingVvtScene />;
    case 'brake-booster-handbrake':
      return <BrakeBoosterHandbrakeScene />;
    case 'fuel-system':
      return <FuelSystemScene />;
    case 'cooling-system':
      return <CoolingSystemScene />;
    case 'ecu-sensors':
      return <EcuSensorsScene />;
    case 'charging-ecu':
      return <ChargingEcuScene />;
    case 'steering-system':
      return <SteeringSystemScene />;
    case 'disc-brake-abs':
      return <DiscBrakeAbsScene />;
    case 'macpherson':
      return <MacPhersonScene />;
    case 'differential':
      return <DifferentialScene />;
    case 'cvt-gearbox':
      return <CvtGearboxScene />;
    case 'automatic-gearbox':
      return <AutomaticGearboxScene />;
    case 'manual-gearbox':
      return <ManualGearboxScene />;
    case 'clutch':
      return <ClutchScene />;
    case 'turbocharger':
      return <TurbochargerScene />;
    case 'inline-four':
      return <InlineFourEngineScene />;
    default:
      return <FourStrokeEngineScene />;
  }
}

export function SimulationViewport() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const activeEngineId = useSimulationStore((s) => s.activeEngineId);
  const setActiveEngineId = useSimulationStore((s) => s.setActiveEngineId);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const speedPercent = useSimulationStore((s) => s.speedPercent);
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const boostBar = useSimulationStore((s) => s.boostBar);
  const vvtAdvanceDeg = useSimulationStore((s) => s.vvtAdvanceDeg);
  const timingBeltIntact = useSimulationStore((s) => s.timingBeltIntact);
  const clutchPedalPercent = useSimulationStore((s) => s.clutchPedalPercent);
  const clutchTemp = useSimulationStore((s) => s.clutchTemp);
  const selectedGear = useSimulationStore((s) => s.selectedGear);
  const autoGearMode = useSimulationStore((s) => s.autoGearMode);
  const cvtRatioPercent = useSimulationStore((s) => s.cvtRatioPercent);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);
  const steeringAssistType = useSimulationStore((s) => s.steeringAssistType);
  const damperHealthPercent = useSimulationStore((s) => s.damperHealthPercent);
  const brakePedalPercent = useSimulationStore((s) => s.brakePedalPercent);
  const handbrakeEngaged = useSimulationStore((s) => s.handbrakeEngaged);
  const espActive = useSimulationStore((s) => s.espActive);
  const skidScenario = useSimulationStore((s) => s.skidScenario);
  const rotorTemp = useSimulationStore((s) => s.rotorTemp);
  const isWheelLocked = useSimulationStore((s) => s.isWheelLocked);
  const isAbsPulsing = useSimulationStore((s) => s.isAbsPulsing);
  const batteryVoltage = useSimulationStore((s) => s.batteryVoltage);
  const isChargingOk = useSimulationStore((s) => s.isChargingOk);
  const ckpSensorHealthy = useSimulationStore((s) => s.ckpSensorHealthy);
  const mapPressureKpa = useSimulationStore((s) => s.mapPressureKpa);
  const coolantTempC = useSimulationStore((s) => s.coolantTempC);
  const thermostatStuckClosed = useSimulationStore((s) => s.thermostatStuckClosed);
  const fuelMode = useSimulationStore((s) => s.fuelMode);

  const [isSceneReady, setIsSceneReady] = useState(false);

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true);
  }, []);

  useEffect(() => {
    setIsSceneReady(false);
  }, [activeLessonId]);

  const engine = IRANIAN_ENGINES[activeEngineId];
  const phase = getCurrentPhaseInfo(crankAngle);
  const turnNumber = crankAngle < 360 ? 1 : 2;
  const cvvtAdvanceDeg = engine.hasCvvt
    ? Math.round(Math.max(0, ((speedPercent - 20) / 80) * 24))
    : 0;

  const gearInfo = GEAR_INFO[selectedGear];
  const leftWheelRpm = Math.round(400 * (1 + (steeringPercent / 100) * 0.75));
  const rightWheelRpm = Math.round(400 * (1 - (steeringPercent / 100) * 0.75));
  const isThermostatOpen = !thermostatStuckClosed && coolantTempC >= 85;
  const cvtRatioText = (2.45 - (cvtRatioPercent / 100) * 1.92).toFixed(2);
  const steeringAngleDeg = Math.round((steeringPercent / 100) * 32);

  const badgeTitle: Record<LessonId, string> = {
    'four-stroke-cycle': `مرحله ${toPersianDigits(phase.step)} از ۴ · ${phase.name}`,
    'inline-four': 'موتور ۴ سیلندر خطی · ترتیب ۱-۳-۴-۲',
    turbocharger: 'توربوشارژر و اینترکولر · EF7-TC / M15-TC',
    'timing-vvt': 'تایمینگ، تسمه تایم و سیستم VVT',
    clutch: 'مجموعه کلاچ تک‌صفحه‌ای خشک',
    'manual-gearbox': `گیربکس دستی ۵ سرعته · ${gearInfo.label}`,
    'automatic-gearbox': `گیربکس اتوماتیک سیاره‌ای · حالت ${autoGearMode}`,
    'cvt-gearbox': 'گیربکس CVT · پولی متغیر و تسمه فولادی',
    differential: 'دیفرانسیل باز و پلوس‌ها',
    macpherson: 'سیستم تعلیق مک‌فرسون (جلو)',
    'disc-brake-abs': 'ترمز دیسکی خنک‌شونده و ABS',
    'steering-system': `فرمان ${steeringAssistType === 'eps' ? 'برقی EPS' : 'هیدرولیک'}`,
    'brake-booster-handbrake': 'بوستر، روغن و ترمز دستی',
    'esp-ebd': 'کنترل پایداری ESP و توزیع ترمز EBD',
    'charging-ecu': 'مدار شارژ دینام و مدیریت توان ECU',
    'ecu-sensors': 'سنسورهای کلیدی موتور و ECU',
    'cooling-system': 'سیستم خنک‌کاری و ترموستات',
    'fuel-system': `سوخت‌رسانی دوگانه‌سوز · ${fuelMode === 'petrol' ? 'بنزین' : 'گاز CNG'}`,
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#121314]">
      <div className="flex shrink-0 flex-col border-b border-white/[0.08] bg-[#18191b]">
        {activeLessonId === 'four-stroke-cycle' && (
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-2.5 py-2 sm:px-4 lg:flex-wrap">
            <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto py-0.5 lg:flex-wrap lg:overflow-visible lg:py-0">
              {ENGINE_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveEngineId(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:text-xs ${
                    item.id === activeEngineId
                      ? 'border-[#d97724]/80 bg-[#202225] text-[#ececee]'
                      : 'border-white/[0.06] bg-[#121314]/50 text-[#9c9ea4] hover:border-white/15 hover:bg-[#202225]/60 hover:text-[#ececee]'
                  }`}
                >
                  <span dir="ltr">{item.code.split(' ')[0]}</span>
                  <span dir="ltr" className="text-[10px] text-[#686a70]">
                    ({item.valvetrain})
                  </span>
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2.5 text-xs text-[#9c9ea4] tabular-nums sm:flex">
              <span>
                سوپاپ در سیلندر:{' '}
                <strong className="font-medium text-[#ececee]">
                  {toPersianDigits(engine.valvesPerCylinder)} عدد
                </strong>
              </span>
              {engine.hasCvvt && (
                <span className="rounded bg-[#d97724]/15 px-2 py-0.5 text-[11px] text-[#d97724]">
                  آوانس CVVT: +{toPersianDigits(cvvtAdvanceDeg)}°
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex h-9 shrink-0 items-center justify-between gap-2 overflow-x-auto px-2.5 sm:h-10 sm:px-4">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/10 bg-[#202225] px-2 text-[10px] font-medium text-[#ececee] tabular-nums sm:h-7 sm:px-2.5 sm:text-xs">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d97724]" />
              <span className="inline-block min-w-[78px] text-center sm:min-w-[94px]">
                {badgeTitle[activeLessonId]}
              </span>
            </span>

            {activeLessonId === 'timing-vvt' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                تسمه تایم:{' '}
                <strong className={timingBeltIntact ? 'text-emerald-400' : 'text-red-400'}>
                  {timingBeltIntact ? 'سالم' : 'پاره!'}
                </strong>
              </span>
            )}
            {activeLessonId === 'esp-ebd' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                ESP:{' '}
                <strong className={espActive ? 'text-emerald-400' : 'text-red-400'}>
                  {espActive ? 'فعال' : 'خاموش'}
                </strong>
              </span>
            )}
            {activeLessonId === 'brake-booster-handbrake' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                ترمز دستی:{' '}
                <strong className={handbrakeEngaged ? 'text-red-400' : 'text-emerald-400'}>
                  {handbrakeEngaged ? 'کشیده' : 'آزاد'}
                </strong>
              </span>
            )}
            {activeLessonId === 'fuel-system' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                سوخت:{' '}
                <strong className={fuelMode === 'petrol' ? 'text-[#f59e0b]' : 'text-[#38bdf8]'}>
                  {fuelMode === 'petrol' ? 'بنزین' : 'CNG'}
                </strong>
              </span>
            )}
            {activeLessonId === 'steering-system' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                سیستم:{' '}
                <strong className={steeringAssistType === 'eps' ? 'text-[#38bdf8]' : 'text-[#d97724]'}>
                  {steeringAssistType === 'eps' ? 'برقی EPS' : 'هیدرولیک'}
                </strong>
              </span>
            )}
            {activeLessonId === 'cvt-gearbox' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] tabular-nums sm:text-xs">
                نسبت: <strong className="text-[#ececee]">{toPersianDigits(cvtRatioText)} به ۱</strong>
              </span>
            )}
            {activeLessonId === 'cooling-system' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                ترموستات:{' '}
                <strong className={isThermostatOpen ? 'text-emerald-400' : 'text-red-400'}>
                  {isThermostatOpen ? 'باز' : 'بسته'}
                </strong>
              </span>
            )}
            {activeLessonId === 'ecu-sensors' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                CKP:{' '}
                <strong className={ckpSensorHealthy ? 'text-emerald-400' : 'text-red-400'}>
                  {ckpSensorHealthy ? 'فعال' : 'قطع'}
                </strong>
              </span>
            )}
            {activeLessonId === 'charging-ecu' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                شارژ:{' '}
                <strong className={isChargingOk ? 'text-emerald-400' : 'text-red-400'}>
                  {isChargingOk ? 'نرمال' : 'افت ولتاژ'}
                </strong>
              </span>
            )}
            {activeLessonId === 'disc-brake-abs' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                چرخ:{' '}
                <strong
                  className={
                    isWheelLocked
                      ? 'font-medium text-red-400'
                      : isAbsPulsing
                      ? 'font-medium text-[#d97724]'
                      : 'font-medium text-[#ececee]'
                  }
                >
                  {isWheelLocked ? 'قفل!' : isAbsPulsing ? 'ABS فعال' : 'کنترل‌شده'}
                </strong>
              </span>
            )}
            {activeLessonId === 'macpherson' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                کمک‌فنر:{' '}
                <strong className={damperHealthPercent < 40 ? 'text-[#d97724]' : 'text-[#ececee]'}>
                  {damperHealthPercent < 40 ? 'نوسان شدید' : 'سالم'}
                </strong>
              </span>
            )}
            {activeLessonId === 'differential' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                مسیر:{' '}
                <strong className="text-[#ececee]">
                  {steeringPercent === 0 ? 'مستقیم' : steeringPercent < 0 ? 'پیچ چپ' : 'پیچ راست'}
                </strong>
              </span>
            )}
            {activeLessonId === 'manual-gearbox' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] tabular-nums sm:text-xs">
                نسبت: <strong className="text-[#ececee]">{gearInfo.ratioText}</strong>
              </span>
            )}
            {activeLessonId === 'clutch' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] sm:text-xs">
                وضعیت:{' '}
                <strong
                  className={
                    clutchPedalPercent > 15 && clutchPedalPercent < 78
                      ? 'text-[#d97724]'
                      : 'text-[#ececee]'
                  }
                >
                  {clutchPedalPercent <= 15
                    ? 'درگیر'
                    : clutchPedalPercent < 78
                    ? 'نیم‌کلاچ'
                    : 'خلاص'}
                </strong>
              </span>
            )}
            {activeLessonId === 'turbocharger' && (
              <span className="shrink-0 whitespace-nowrap text-[10px] text-[#9c9ea4] tabular-nums sm:text-xs">
                بوست:{' '}
                <strong className="text-[#ececee]">{toPersianDigits(boostBar.toFixed(2))} بار</strong>
              </span>
            )}
            {(activeLessonId === 'four-stroke-cycle' || activeLessonId === 'inline-four') && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[10px] text-[#9c9ea4] tabular-nums sm:text-[11px]">
                <span>زاویه:</span>
                <strong className="inline-block w-[3.8ch] text-center text-[#ececee]">
                  {formatAngle(crankAngle)}
                </strong>
                <span>(دور {toPersianDigits(turnNumber)}/۲)</span>
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[10px] text-[#9c9ea4] tabular-nums sm:gap-3 sm:text-xs">
            {activeLessonId === 'timing-vvt' && (
              <span className="whitespace-nowrap">
                آوانس VVT: <strong className="text-[#d97724]">+{toPersianDigits(vvtAdvanceDeg)}°</strong>
              </span>
            )}
            {activeLessonId === 'esp-ebd' && (
              <span className="whitespace-nowrap">
                سناریو:{' '}
                <strong className="text-[#ececee]">
                  {skidScenario === 'normal'
                    ? 'عادی'
                    : skidScenario === 'oversteer'
                    ? 'بیش‌فرمانی'
                    : 'کم‌فرمانی'}
                </strong>
              </span>
            )}
            {activeLessonId === 'brake-booster-handbrake' && (
              <span className="whitespace-nowrap">
                پدال: <strong className="text-[#ececee]">{formatPercent(brakePedalPercent)}</strong>
              </span>
            )}
            {activeLessonId === 'fuel-system' && (
              <span className="whitespace-nowrap">
                ریل:{' '}
                <strong className="text-[#ececee]">
                  {fuelMode === 'petrol' ? '۳.۵ بار' : '۲.۰ بار'}
                </strong>
              </span>
            )}
            {activeLessonId === 'steering-system' && (
              <span className="whitespace-nowrap">
                زاویه:{' '}
                <strong className="text-[#ececee]">
                  {steeringAngleDeg === 0
                    ? '۰°'
                    : `${toPersianDigits(Math.abs(steeringAngleDeg))}°${
                        steeringAngleDeg < 0 ? 'چپ' : 'راست'
                      }`}
                </strong>
              </span>
            )}
            {activeLessonId === 'cooling-system' && (
              <>
                <span className="whitespace-nowrap">
                  دما: <strong className="text-[#ececee]">{toPersianDigits(coolantTempC)}°C</strong>
                </span>
                <span className="whitespace-nowrap">
                  فن:{' '}
                  <strong className={coolantTempC >= 95 ? 'text-[#d97724]' : 'text-[#ececee]'}>
                    {coolantTempC >= 102 ? 'تند' : coolantTempC >= 95 ? 'کند' : 'خاموش'}
                  </strong>
                </span>
              </>
            )}
            {activeLessonId === 'ecu-sensors' && (
              <>
                <span className="whitespace-nowrap">
                  MAP: <strong className="text-[#38bdf8]">{toPersianDigits(mapPressureKpa)} kPa</strong>
                </span>
                <span className="whitespace-nowrap">
                  ECT: <strong className="text-[#ececee]">{toPersianDigits(coolantTempC)}°C</strong>
                </span>
              </>
            )}
            {activeLessonId === 'charging-ecu' && (
              <span className="whitespace-nowrap">
                ولتاژ:{' '}
                <strong className={isChargingOk ? 'text-emerald-400' : 'text-red-400'}>
                  {toPersianDigits(batteryVoltage.toFixed(1))}V
                </strong>
              </span>
            )}
            {activeLessonId === 'disc-brake-abs' && (
              <span className="whitespace-nowrap">
                دیسک:{' '}
                <strong className={rotorTemp > 180 ? 'text-[#d97724]' : 'text-[#ececee]'}>
                  {toPersianDigits(rotorTemp)}°C
                </strong>
              </span>
            )}
            {activeLessonId === 'macpherson' && (
              <span className="whitespace-nowrap">
                سلامت:{' '}
                <strong className="text-[#38bdf8]">{formatPercent(damperHealthPercent)}</strong>
              </span>
            )}
            {activeLessonId === 'differential' && (
              <>
                <span className="whitespace-nowrap">
                  چپ: <strong className="text-[#38bdf8]">{toPersianDigits(leftWheelRpm)} RPM</strong>
                </span>
                <span className="whitespace-nowrap">
                  راست:{' '}
                  <strong className="text-[#f59e0b]">{toPersianDigits(rightWheelRpm)} RPM</strong>
                </span>
              </>
            )}
            {activeLessonId === 'manual-gearbox' && (
              <>
                <span className="whitespace-nowrap">
                  ورودی: <strong className="text-[#d97724]">۲۰۰۰ RPM</strong>
                </span>
                <span className="whitespace-nowrap">
                  خروجی:{' '}
                  <strong className="text-[#38bdf8]">
                    {toPersianDigits(Math.abs(gearInfo.outputRpm))} RPM
                    {gearInfo.outputRpm < 0 ? ' (معکوس)' : ''}
                  </strong>
                </span>
              </>
            )}
            {activeLessonId === 'clutch' && (
              <span className="whitespace-nowrap">
                دمای لنت:{' '}
                <strong className={clutchTemp > 140 ? 'text-[#d97724]' : 'text-[#ececee]'}>
                  {toPersianDigits(clutchTemp)}°C
                </strong>
              </span>
            )}
            {activeLessonId === 'turbocharger' && (
              <span className="whitespace-nowrap">
                وست‌گیت:{' '}
                <strong className={boostBar >= 0.72 ? 'text-[#d97724]' : 'text-[#ececee]'}>
                  {boostBar >= 0.72 ? 'باز' : 'بسته'}
                </strong>
              </span>
            )}
            {activeLessonId === 'four-stroke-cycle' && (
              <>
                <span className="whitespace-nowrap">
                  پیستون:{' '}
                  <strong className="inline-block w-[42px] text-center text-[#ececee] sm:w-[46px]">
                    {phase.piston}
                  </strong>
                </span>
                <span className="whitespace-nowrap">
                  هوا:{' '}
                  <strong
                    className={`inline-block w-[24px] text-center sm:w-[28px] ${
                      phase.intake === 'باز' ? 'text-[#d97724]' : 'text-[#ececee]'
                    }`}
                  >
                    {phase.intake}
                  </strong>
                </span>
                <span className="whitespace-nowrap">
                  دود:{' '}
                  <strong
                    className={`inline-block w-[24px] text-center sm:w-[28px] ${
                      phase.exhaust === 'باز' ? 'text-[#d97724]' : 'text-[#ececee]'
                    }`}
                  >
                    {phase.exhaust}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 cursor-grab active:cursor-grabbing">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'توقف انیمیشن' : 'ادامه انیمیشن'}
          title={isPlaying ? 'توقف' : 'ادامه حرکت'}
          className="absolute top-3 left-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#18191b]/85 text-[#ececee] backdrop-blur-sm transition-colors hover:border-[#d97724]/70 hover:bg-[#202225]"
        >
          {isPlaying ? <Pause size={16} strokeWidth={1.75} /> : <Play size={16} strokeWidth={1.75} />}
        </button>

        <button
          type="button"
          onClick={resetSimulation}
          aria-label="بازنشانی شبیه‌سازی"
          title="بازنشانی تنظیمات"
          className="absolute top-3 left-14 z-20 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#18191b]/85 text-[#ececee] backdrop-blur-sm transition-colors hover:border-[#d97724]/70 hover:bg-[#202225]"
        >
          <RotateCcw size={16} strokeWidth={1.75} />
        </button>

        {!isSceneReady && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#121314]/85 text-xs text-[#9c9ea4]">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#d97724]/30 border-t-[#d97724]" />
            <span>در حال آماده‌سازی صحنه سه‌بعدی...</span>
          </div>
        )}

        <ErrorBoundary fallbackTitle="خطا در رندر صحنه سه‌بعدی">
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: CAMERA_POSITIONS[activeLessonId], fov: 40 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <color attach="background" args={['#121314']} />
            <ambientLight intensity={0.45} />
            <directionalLight position={[5, 8, 6]} intensity={1.35} castShadow />
            <directionalLight position={[-5, 2, -4]} intensity={0.45} color="#cbd5e1" />

            <Suspense fallback={null}>
              <ActiveScene
                key={activeLessonId}
                lessonId={activeLessonId}
                onSceneReady={handleSceneReady}
              />
            </Suspense>
            <ContactShadows position={[0, -2.55, 0]} opacity={0.45} scale={10} blur={2.2} />
            <Environment files="/studio_small_03_1k.hdr" environmentIntensity={0.35} />

            <OrbitControls
              enablePan={false}
              minDistance={3.5}
              maxDistance={12}
              minPolarAngle={Math.PI * 0.2}
              maxPolarAngle={Math.PI * 0.8}
            />
          </Canvas>
        </ErrorBoundary>

        <div className="pointer-events-none absolute bottom-2 right-4 text-[11px] text-[#686a70]">
          برای چرخش بکشید · اسکرول برای بزرگ‌نمایی
        </div>
      </div>

      <div className="shrink-0">
        <ViewportControls />
      </div>
    </div>
  );
}