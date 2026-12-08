import { create } from 'zustand';
import { EngineModelId, EngineStroke } from '../types/simulation.types';

export type LessonId =
  | 'four-stroke-cycle'
  | 'inline-four'
  | 'turbocharger'
  | 'timing-vvt'
  | 'clutch'
  | 'manual-gearbox'
  | 'automatic-gearbox'
  | 'cvt-gearbox'
  | 'differential'
  | 'macpherson'
  | 'disc-brake-abs'
  | 'steering-system'
  | 'brake-booster-handbrake'
  | 'esp-ebd'
  | 'charging-ecu'
  | 'ecu-sensors'
  | 'cooling-system'
  | 'fuel-system';

export type GearId = 'N' | '1' | '2' | '3' | '4' | '5' | 'R';
export type AutoGearMode = 'P' | 'R' | 'N' | 'D1' | 'D2' | 'D3';
export type RoadType = 'smooth' | 'bump' | 'rough';
export type BrakeSurface = 'dry' | 'wet';
export type SteeringAssistType = 'hydraulic' | 'eps';
export type FuelMode = 'petrol' | 'cng';
export type SkidScenario = 'normal' | 'oversteer' | 'understeer';

interface SimulationState {
  activeLessonId: LessonId;
  activeEngineId: EngineModelId;
  isPlaying: boolean;
  speedPercent: number;
  crankAngle: number;
  stopEachStroke: boolean;
  isCutaway: boolean;
  selectedPartId: string | null;

  throttlePercent: number;
  boostBar: number;

  vvtAdvanceDeg: number;
  timingBeltIntact: boolean;

  clutchPedalPercent: number;
  clutchTemp: number;

  selectedGear: GearId;
  autoGearMode: AutoGearMode;
  cvtRatioPercent: number;

  steeringPercent: number;
  steeringAssistType: SteeringAssistType;

  roadType: RoadType;
  damperHealthPercent: number;

  brakePedalPercent: number;
  absEnabled: boolean;
  brakeSurface: BrakeSurface;
  rotorTemp: number;
  isWheelLocked: boolean;
  isAbsPulsing: boolean;
  handbrakeEngaged: boolean;

  espActive: boolean;
  skidScenario: SkidScenario;

  engineRpmPercent: number;
  electricalLoadPercent: number;
  batteryVoltage: number;
  isChargingOk: boolean;

  mapPressureKpa: number;
  coolantTempC: number;
  ckpSensorHealthy: boolean;

  thermostatStuckClosed: boolean;
  fuelMode: FuelMode;

  setActiveLessonId: (id: LessonId) => void;
  setActiveEngineId: (id: EngineModelId) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setSpeedPercent: (speed: number) => void;
  setCrankAngle: (angle: number) => void;
  advanceCrankAngle: (deltaDegrees: number) => void;
  setStopEachStroke: (stop: boolean) => void;
  toggleCutaway: () => void;
  setSelectedPartId: (id: string | null) => void;
  setThrottlePercent: (val: number) => void;
  setBoostBar: (val: number) => void;
  setVvtAdvanceDeg: (deg: number) => void;
  setTimingBeltIntact: (intact: boolean) => void;
  setClutchPedalPercent: (val: number) => void;
  setClutchTemp: (val: number) => void;
  setSelectedGear: (gear: GearId) => void;
  setAutoGearMode: (mode: AutoGearMode) => void;
  setCvtRatioPercent: (val: number) => void;
  setSteeringPercent: (val: number) => void;
  setSteeringAssistType: (assist: SteeringAssistType) => void;
  setRoadType: (road: RoadType) => void;
  setDamperHealthPercent: (val: number) => void;
  setBrakePedalPercent: (val: number) => void;
  setAbsEnabled: (enabled: boolean) => void;
  setBrakeSurface: (surface: BrakeSurface) => void;
  setBrakeTelemetry: (temp: number, locked: boolean, pulsing: boolean) => void;
  setHandbrakeEngaged: (engaged: boolean) => void;
  setEspActive: (active: boolean) => void;
  setSkidScenario: (scenario: SkidScenario) => void;
  setEngineRpmPercent: (val: number) => void;
  setElectricalLoadPercent: (val: number) => void;
  setElectricalTelemetry: (voltage: number, chargingOk: boolean) => void;
  setMapPressureKpa: (val: number) => void;
  setCoolantTempC: (val: number) => void;
  setCkpSensorHealthy: (healthy: boolean) => void;
  setThermostatStuckClosed: (stuck: boolean) => void;
  setFuelMode: (mode: FuelMode) => void;
  jumpToStroke: (stroke: EngineStroke) => void;
  resetSimulation: () => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  activeLessonId: 'four-stroke-cycle',
  activeEngineId: 'tu5',
  isPlaying: true,
  speedPercent: 40,
  crankAngle: 0,
  stopEachStroke: false,
  isCutaway: true,
  selectedPartId: null,
  throttlePercent: 35,
  boostBar: 0.1,
  vvtAdvanceDeg: 12,
  timingBeltIntact: true,
  clutchPedalPercent: 0,
  clutchTemp: 35,
  selectedGear: '1',
  autoGearMode: 'D1',
  cvtRatioPercent: 25,
  steeringPercent: 0,
  steeringAssistType: 'hydraulic',
  roadType: 'bump',
  damperHealthPercent: 90,
  brakePedalPercent: 0,
  absEnabled: true,
  brakeSurface: 'wet',
  rotorTemp: 40,
  isWheelLocked: false,
  isAbsPulsing: false,
  handbrakeEngaged: false,
  espActive: true,
  skidScenario: 'oversteer',
  engineRpmPercent: 35,
  electricalLoadPercent: 40,
  batteryVoltage: 14.1,
  isChargingOk: true,
  mapPressureKpa: 42,
  coolantTempC: 88,
  ckpSensorHealthy: true,
  thermostatStuckClosed: false,
  fuelMode: 'petrol',

  setActiveLessonId: (activeLessonId) => set({ activeLessonId, selectedPartId: null }),
  setActiveEngineId: (activeEngineId) => set({ activeEngineId }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setSpeedPercent: (speedPercent) =>
    set({ speedPercent: Math.max(0, Math.min(100, speedPercent)) }),

  setCrankAngle: (angle) =>
    set({ crankAngle: ((angle % 720) + 720) % 720 }),

  advanceCrankAngle: (deltaDegrees) => {
    const { crankAngle, stopEachStroke, isPlaying } = get();
    if (!isPlaying || deltaDegrees <= 0) return;

    const prevStrokeIndex = Math.floor(crankAngle / 180);
    const nextRawAngle = crankAngle + deltaDegrees;
    const nextStrokeIndex = Math.floor(nextRawAngle / 180);

    if (stopEachStroke && nextStrokeIndex > prevStrokeIndex) {
      const boundaryAngle = (nextStrokeIndex * 180) % 720;
      set({ crankAngle: boundaryAngle, isPlaying: false });
      return;
    }

    set({ crankAngle: nextRawAngle % 720 });
  },

  setStopEachStroke: (stopEachStroke) => set({ stopEachStroke }),
  toggleCutaway: () => set((state) => ({ isCutaway: !state.isCutaway })),
  setSelectedPartId: (selectedPartId) => set({ selectedPartId }),
  setThrottlePercent: (throttlePercent) =>
    set({ throttlePercent: Math.max(0, Math.min(100, throttlePercent)) }),
  setBoostBar: (boostBar) => set({ boostBar }),
  setVvtAdvanceDeg: (vvtAdvanceDeg) =>
    set({ vvtAdvanceDeg: Math.max(0, Math.min(28, vvtAdvanceDeg)) }),
  setTimingBeltIntact: (timingBeltIntact) => set({ timingBeltIntact }),
  setClutchPedalPercent: (clutchPedalPercent) =>
    set({ clutchPedalPercent: Math.max(0, Math.min(100, clutchPedalPercent)) }),
  setClutchTemp: (clutchTemp) => set({ clutchTemp }),
  setSelectedGear: (selectedGear) => set({ selectedGear }),
  setAutoGearMode: (autoGearMode) => set({ autoGearMode }),
  setCvtRatioPercent: (cvtRatioPercent) =>
    set({ cvtRatioPercent: Math.max(0, Math.min(100, cvtRatioPercent)) }),
  setSteeringPercent: (steeringPercent) =>
    set({ steeringPercent: Math.max(-100, Math.min(100, steeringPercent)) }),
  setSteeringAssistType: (steeringAssistType) => set({ steeringAssistType }),
  setRoadType: (roadType) => set({ roadType }),
  setDamperHealthPercent: (damperHealthPercent) =>
    set({ damperHealthPercent: Math.max(10, Math.min(100, damperHealthPercent)) }),
  setBrakePedalPercent: (brakePedalPercent) =>
    set({ brakePedalPercent: Math.max(0, Math.min(100, brakePedalPercent)) }),
  setAbsEnabled: (absEnabled) => set({ absEnabled }),
  setBrakeSurface: (brakeSurface) => set({ brakeSurface }),
  setBrakeTelemetry: (rotorTemp, isWheelLocked, isAbsPulsing) =>
    set({ rotorTemp, isWheelLocked, isAbsPulsing }),
  setHandbrakeEngaged: (handbrakeEngaged) => set({ handbrakeEngaged }),
  setEspActive: (espActive) => set({ espActive }),
  setSkidScenario: (skidScenario) => set({ skidScenario }),
  setEngineRpmPercent: (engineRpmPercent) =>
    set({ engineRpmPercent: Math.max(0, Math.min(100, engineRpmPercent)) }),
  setElectricalLoadPercent: (electricalLoadPercent) =>
    set({ electricalLoadPercent: Math.max(0, Math.min(100, electricalLoadPercent)) }),
  setElectricalTelemetry: (batteryVoltage, isChargingOk) =>
    set({ batteryVoltage, isChargingOk }),
  setMapPressureKpa: (mapPressureKpa) =>
    set({ mapPressureKpa: Math.max(25, Math.min(100, mapPressureKpa)) }),
  setCoolantTempC: (coolantTempC) =>
    set({ coolantTempC: Math.max(10, Math.min(115, coolantTempC)) }),
  setCkpSensorHealthy: (ckpSensorHealthy) => set({ ckpSensorHealthy }),
  setThermostatStuckClosed: (thermostatStuckClosed) => set({ thermostatStuckClosed }),
  setFuelMode: (fuelMode) => set({ fuelMode }),

  jumpToStroke: (stroke) => {
    const startAngles: Record<EngineStroke, number> = {
      intake: 15,
      compression: 195,
      power: 375,
      exhaust: 555,
    };
    set({ crankAngle: startAngles[stroke], isPlaying: false });
  },

  resetSimulation: () =>
    set({
      isPlaying: true,
      speedPercent: 40,
      crankAngle: 0,
      stopEachStroke: false,
      isCutaway: true,
      selectedPartId: null,
      throttlePercent: 35,
      boostBar: 0.1,
      vvtAdvanceDeg: 12,
      timingBeltIntact: true,
      clutchPedalPercent: 0,
      clutchTemp: 35,
      selectedGear: '1',
      autoGearMode: 'D1',
      cvtRatioPercent: 25,
      steeringPercent: 0,
      steeringAssistType: 'hydraulic',
      roadType: 'bump',
      damperHealthPercent: 90,
      brakePedalPercent: 0,
      absEnabled: true,
      brakeSurface: 'wet',
      rotorTemp: 40,
      isWheelLocked: false,
      isAbsPulsing: false,
      handbrakeEngaged: false,
      espActive: true,
      skidScenario: 'oversteer',
      engineRpmPercent: 35,
      electricalLoadPercent: 40,
      batteryVoltage: 14.1,
      isChargingOk: true,
      mapPressureKpa: 42,
      coolantTempC: 88,
      ckpSensorHealthy: true,
      thermostatStuckClosed: false,
      fuelMode: 'petrol',
    }),
}));