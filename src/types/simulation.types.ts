export type EngineStroke = 'intake' | 'compression' | 'power' | 'exhaust';
export type EngineModelId = 'xu7' | 'tu5' | 'ef7' | 'm13' | 'm15' | 'tu3';

export interface EnginePartInfo {
  id: string;
  name: string;
  englishName: string;
  description: string;
  materialNote?: string;
}

export interface StrokeStepInfo {
  id: EngineStroke;
  stepNumber: number;
  title: string;
  crankAngleRange: [number, number];
  pistonDirection: 'down' | 'up';
  intakeValve: 'open' | 'shut';
  exhaustValve: 'open' | 'shut';
  summary: string;
}

export interface EngineProfile {
  id: EngineModelId;
  code: string;
  name: string;
  cars: string;
  valvetrain: 'SOHC' | 'DOHC';
  valvesPerCylinder: 2 | 4;
  hasCvvt: boolean;
  displacement: string;
  boreStroke: string;
  compressionRatio: string;
  maxPower: string;
  // مقادیر نسبی برای تغییر واقعی هندسه در مدل سه‌بعدی
  visualBore: number;
  visualCrankRadius: number;
  visualCompressionGap: number;
  technicalSummary: string;
  iranMarketNotes: string[];
}

export interface LessonData {
  id: string;
  chapter: string;
  title: string;
  subtitle: string;
  carReference: string;
  specs: {
    label: string;
    value: string;
  }[];
  overview: string[];
  strokes: StrokeStepInfo[];
  parts: EnginePartInfo[];
}