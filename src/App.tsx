import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Wrench, Menu, X, CheckCircle2, Lock, Car, Box } from 'lucide-react';
import { CURRICULUM } from './data/curriculum';
import { useSimulationStore, type LessonId } from './store/useSimulationStore';
import { useCompanionStore } from './store/useCompanionStore';
import { initAutoRakhshSync, syncAllToBackend } from './lib/rakhshStorage';

const SimulationViewport = lazy(() =>
  import('./components/canvas/SimulationViewport').then((m) => ({
    default: m.SimulationViewport,
  }))
);
const EngineLessonsContent = lazy(() =>
  import('./components/lessons/EngineLessonsContent').then((m) => ({
    default: m.EngineLessonsContent,
  }))
);
const DrivetrainLessonsContent = lazy(() =>
  import('./components/lessons/DrivetrainLessonsContent').then((m) => ({
    default: m.DrivetrainLessonsContent,
  }))
);
const ChassisLessonsContent = lazy(() =>
  import('./components/lessons/ChassisLessonsContent').then((m) => ({
    default: m.ChassisLessonsContent,
  }))
);
const ElectricalLessonsContent = lazy(() =>
  import('./components/lessons/ElectricalLessonsContent').then((m) => ({
    default: m.ElectricalLessonsContent,
  }))
);
const CompanionMechanicView = lazy(() =>
  import('./components/companion/CompanionMechanicView').then((m) => ({
    default: m.CompanionMechanicView,
  }))
);
const VehicleDossierDrawer = lazy(() =>
  import('./components/companion/VehicleDossierDrawer').then((m) => ({
    default: m.VehicleDossierDrawer,
  }))
);

function SectionLoader({ label = 'در حال بارگذاری...' }: { label?: string }) {
  return (
    <div className="flex h-full min-h-[160px] w-full items-center justify-center text-xs text-[#9c9ea4]">
      {label}
    </div>
  );
}

const DRIVETRAIN_LESSONS: LessonId[] = [
  'clutch',
  'manual-gearbox',
  'automatic-gearbox',
  'cvt-gearbox',
  'differential',
];
const CHASSIS_LESSONS: LessonId[] = [
  'macpherson',
  'disc-brake-abs',
  'steering-system',
  'brake-booster-handbrake',
  'esp-ebd',
];
const ELECTRICAL_LESSONS: LessonId[] = [
  'charging-ecu',
  'ecu-sensors',
  'cooling-system',
  'fuel-system',
];

type AppViewMode = 'simulator' | 'companion';

const SHOW_COMPANION_FEATURE =
  import.meta.env.VITE_APP_MODE === 'mobile';

export function App() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeView, setActiveView] = useState<AppViewMode>(
    SHOW_COMPANION_FEATURE ? 'companion' : 'simulator'
  );

  const lessonsScrollRef = useRef<HTMLElement | null>(null);

  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const setActiveLessonId = useSimulationStore((s) => s.setActiveLessonId);
  const hasCompletedOnboarding = useCompanionStore((s) => s.hasCompletedOnboarding);

  const isFourStroke = activeLessonId === 'four-stroke-cycle';
  const isElectrical = ELECTRICAL_LESSONS.includes(activeLessonId);
  const isChassis = CHASSIS_LESSONS.includes(activeLessonId);
  const isDrivetrain = DRIVETRAIN_LESSONS.includes(activeLessonId);

  const isCompanionVisible = SHOW_COMPANION_FEATURE && activeView === 'companion';
  const showMenuButton = !isCompanionVisible || hasCompletedOnboarding;

  const currentChapterLabel = isElectrical
    ? 'فصل ۴ · برق، سنسورها و ECU'
    : isChassis
    ? 'فصل ۳ · تعلیق، فرمان و ترمز'
    : isDrivetrain
    ? 'فصل ۲ · سیستم انتقال قدرت'
    : 'فصل ۱ · موتور و احتراق داخلی';

  useEffect(() => {
    if (lessonsScrollRef.current) {
      lessonsScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeLessonId, activeView]);

  useEffect(() => {
    if (!showMenuButton && isDrawerOpen) {
      setIsDrawerOpen(false);
    }
  }, [showMenuButton, isDrawerOpen]);

  useEffect(() => {
    if (!SHOW_COMPANION_FEATURE) return;
    syncAllToBackend().catch(() => {});
    return initAutoRakhshSync();
  }, []);

  const handleOpenLesson = (lessonId: LessonId) => {
    setActiveLessonId(lessonId);
    setActiveView('simulator');
    setIsDrawerOpen(false);
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#121314] text-[#ececee]">
      {/* هدر آرام و مهندسی */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-white/[0.08] bg-[#18191b] px-2.5 sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          {showMenuButton && (
            <>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-[#202225] px-2 text-xs font-medium text-[#ececee] transition-colors hover:bg-[#2a2d31] sm:px-2.5"
              >
                <Menu size={15} strokeWidth={1.5} />
                <span className="hidden sm:inline">
                  {isCompanionVisible ? 'پرونده و سوابق' : 'فهرست دروس'}
                </span>
              </button>

              <div className="hidden h-4 w-px bg-white/10 xs:block sm:block" />
            </>
          )}

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#202225] text-[#d97724]">
              <Wrench size={14} strokeWidth={1.5} />
            </div>
            <span className="truncate text-xs font-medium text-[#ececee] sm:text-sm">
              {SHOW_COMPANION_FEATURE ? 'رخش‌نیک' : 'رخش‌نیک · کارگاه مکانیک'}
            </span>
          </div>
        </div>

        {/* سوییچ بین نمای فنی زنده و داشبورد همراه ماشین */}
        <div className="flex shrink-0 items-center gap-2">
          {SHOW_COMPANION_FEATURE && (
            <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#121314] p-0.5">
              <button
                type="button"
                onClick={() => setActiveView('simulator')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  activeView === 'simulator'
                    ? 'bg-[#202225] text-[#ececee]'
                    : 'text-[#9c9ea4] hover:text-[#ececee]'
                }`}
              >
                <Box size={12} strokeWidth={1.6} className="shrink-0 sm:h-3.5 sm:w-3.5" />
                <span>نمای فنی زنده</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('companion')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 sm:text-xs ${
                  activeView === 'companion'
                    ? 'bg-[#d97724]/20 text-[#f59e0b]'
                    : 'text-[#9c9ea4] hover:text-[#ececee]'
                }`}
              >
                <Car size={12} strokeWidth={1.6} className="shrink-0 sm:h-3.5 sm:w-3.5" />
                <span>رخش‌</span>
              </button>
            </div>
          )}

          {!isCompanionVisible && (
            <span className="hidden rounded-md border border-white/[0.08] bg-[#202225] px-2.5 py-1 text-xs text-[#9c9ea4] md:inline-block">
              {currentChapterLabel}
            </span>
          )}
        </div>
      </header>

      {/* منوی کشویی هوشمند */}
      {isDrawerOpen &&
        showMenuButton &&
        (isCompanionVisible ? (
          <Suspense fallback={null}>
            <VehicleDossierDrawer onClose={() => setIsDrawerOpen(false)} />
          </Suspense>
        ) : (
          <div className="fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/60" onClick={() => setIsDrawerOpen(false)} />
            <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-l border-white/10 bg-[#18191b]">
              <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-5">
                <span className="text-sm font-medium text-[#ececee]">سرفصل‌های آموزش خودرو</span>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9c9ea4] hover:bg-[#202225] hover:text-[#ececee]"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-5">
                {CURRICULUM.map((chapter) => (
                  <div key={chapter.id} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#9c9ea4]">
                      <span className="text-[#d97724]">{chapter.number}</span>
                      <span>·</span>
                      <span>{chapter.title}</span>
                    </div>
                    <div className="space-y-1.5">
                      {chapter.lessons.map((lesson) => {
                        const isReady = lesson.status === 'ready';
                        const isCurrent = !isCompanionVisible && activeLessonId === lesson.id;
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            disabled={!isReady}
                            onClick={() => handleOpenLesson(lesson.id as LessonId)}
                            className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-right transition-colors ${
                              isCurrent
                                ? 'border-[#d97724] bg-[#202225] text-[#ececee]'
                                : isReady
                                ? 'border-white/10 bg-[#121314]/80 text-[#ececee] hover:bg-[#202225]'
                                : 'cursor-not-allowed border-white/[0.06] bg-[#121314]/50 text-[#686a70]'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="text-xs font-medium">{lesson.title}</div>
                              <div className="text-[11px] opacity-80">{lesson.subtitle}</div>
                            </div>
                            {isReady ? (
                              <CheckCircle2
                                size={15}
                                strokeWidth={1.5}
                                className={`mt-0.5 shrink-0 ${
                                  isCurrent ? 'text-[#d97724]' : 'text-[#9c9ea4]'
                                }`}
                              />
                            ) : (
                              <Lock size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        ))}

      {/* بدنه اصلی */}
      {isCompanionVisible ? (
        <main className="flex-1 overflow-y-auto bg-[#121314]">
          <Suspense fallback={<SectionLoader label="در حال بارگذاری داشبورد رخش..." />}>
            <CompanionMechanicView onOpenLesson={handleOpenLesson} />
          </Suspense>
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-12">
          {/* بخش انیمیشن سه‌بعدی */}
          <section
            className={`order-1 relative flex shrink-0 flex-col overflow-hidden border-b border-white/[0.08] bg-[#121314] lg:order-2 lg:col-span-7 lg:h-full lg:border-b-0 ${
              isFourStroke ? 'h-[60dvh]' : 'h-[48dvh]'
            }`}
          >
            <Suspense fallback={<SectionLoader label="در حال بارگذاری نمای سه‌بعدی..." />}>
              <SimulationViewport />
            </Suspense>
          </section>

          {/* بخش محتوای درس و کنترل اجزا */}
          <section
            ref={lessonsScrollRef}
            className="order-2 min-h-0 flex-1 overflow-y-auto bg-[#18191b] p-5 pb-12 lg:order-1 lg:col-span-5 lg:border-l lg:border-white/[0.08] lg:p-6"
          >
            <Suspense fallback={<SectionLoader label="در حال بارگذاری محتوای درس..." />}>
              {isElectrical ? (
                <ElectricalLessonsContent />
              ) : isChassis ? (
                <ChassisLessonsContent />
              ) : isDrivetrain ? (
                <DrivetrainLessonsContent />
              ) : (
                <EngineLessonsContent />
              )}
            </Suspense>

            <section
              aria-label="سامانه‌های کارگاه رخش‌نیک"
              className="mt-4 rounded-xl border border-white/10 bg-[#121314] px-3.5 py-3 text-right text-xs text-zinc-300"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-[#d97724]">
                  سامانه‌های شبیه‌ساز رخش‌نیک
                </span>
                <span className="text-[11px] text-zinc-400">آموزش تعاملی سه‌بعدی</span>
              </div>
              <p className="leading-5 text-zinc-400">
                موتور چهارزمانه، تایمینگ و VVT، کلاچ، گیربکس دستی، گیربکس اتوماتیک و CVT،
                دیفرانسیل، تعلیق مک‌فرسون، ترمز ABS و ESP، و سیستم برق و سوخت‌رسانی.
              </p>
            </section>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;