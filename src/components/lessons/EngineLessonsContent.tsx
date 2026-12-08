import { BookOpen, Layers, AlertCircle, Wind } from 'lucide-react';
import { fourStrokeLesson } from '../../data/lessons/fourStrokeLesson';
import { IRANIAN_ENGINES } from '../../data/engines/iranianEngines';
import { useSimulationStore } from '../../store/useSimulationStore';
import { ValveTimingChart } from '../ui/ValveTimingChart';
import { FiringOrderMatrix } from '../ui/FiringOrderMatrix';
import { toPersianDigits } from '../../utils/persianFormat';
import { LessonDiagnosticsSection } from './LessonDiagnosticsSection';

export function EngineLessonsContent() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const activeEngineId = useSimulationStore((s) => s.activeEngineId);
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const jumpToStroke = useSimulationStore((s) => s.jumpToStroke);
  const selectedPartId = useSimulationStore((s) => s.selectedPartId);
  const setSelectedPartId = useSimulationStore((s) => s.setSelectedPartId);
  const boostBar = useSimulationStore((s) => s.boostBar);
  const vvtAdvanceDeg = useSimulationStore((s) => s.vvtAdvanceDeg);
  const timingBeltIntact = useSimulationStore((s) => s.timingBeltIntact);

  const activeEngine = IRANIAN_ENGINES[activeEngineId];
  const activeStrokeIndex = Math.floor((((crankAngle % 720) + 720) % 720) / 180);

  if (activeLessonId === 'timing-vvt') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            هم‌زمانی حرکت پیستون و سوپاپ‌ها در موتورهای تسمه‌ای، زنجیری و مجهز به VVT
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            تایمینگ، تسمه/زنجیر تایم و سیستم VVT
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            برای اینکه سوپاپ‌های هوا و دود دقیقاً در لحظه مناسب باز و بسته شوند، حرکت میل‌سوپاپ باید با میل‌لنگ قفل باشد. هر ۲ دور چرخش میل‌لنگ برابر با ۱ دور کامل میل‌سوپاپ است و این ارتباط از طریق تسمه تایم یا زنجیر تایم برقرار می‌شود.
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#ececee]">وضعیت زنده تایمینگ و فازر VVT</span>
            <span className="font-medium text-[#d97724] tabular-nums">
              آوانس: +{toPersianDigits(vvtAdvanceDeg)}°
            </span>
          </div>
          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت تسمه:{' '}
            <strong className={timingBeltIntact ? 'text-emerald-400' : 'text-red-400'}>
              {timingBeltIntact
                ? 'سالم · پولی میل‌سوپاپ دقیقاً با نصف سرعت میل‌لنگ می‌چرخد.'
                : 'پاره شده! میل‌سوپاپ متوقف شده و پیستون به سوپاپ باز برخورد می‌کند.'}
            </strong>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">
            نقش سیستم زمان‌بندی متغیر سوپاپ (VVT / CVVT)
          </h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            در موتورهای مدرن داخلی و وارداتی (مانند EF7، TU5 پلاس، تویوتا و هیوندای/کیا)، هسته داخلی پولی میل‌سوپاپ یک «فازر هیدرولیکی» است که با فشار روغن موتور و فرمان ECU، زاویه میل‌سوپاپ را در دورهای بالا تغییر می‌دهد تا هم گشتاور دور پایین حفظ شود و هم تنفس در دور بالا به حداکثر برسد.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">
            مقایسه تسمه تایم و زنجیر تایم
          </h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            <strong className="text-[#ececee]">تسمه تایم لاستیکی (مانند TU5 و XU7):</strong> عملکردی بسیار بی‌صدا و ارزان دارد، اما به‌دلیل فرسودگی لاستیک در برابر گرما و زمان، باید طبق کیلومتر کارخانه (معمولاً هر ۶۰ هزار کیلومتر) تعویض شود.
            <br />
            <strong className="text-[#ececee]">زنجیر تایم فلزی (مانند EF7 جدید، M15-TC و بسیاری از موتورهای مدرن وارداتی):</strong> داخل موتور و در حمام روغن کار می‌کند و عمر بسیار طولانی‌تری دارد، اما به کیفیت و سطح روغن موتور حساس است و در صورت تأخیر در تعویض روغن، سفت‌کن هیدرولیکی آن ضعیف می‌شود.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات حیاتی نگهداری تایمینگ و فازر VVT</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                تعویض به‌موقع کیت کامل تسمه تایم (تسمه همراه با بلبرینگ هرزگرد و تسمه‌سفت‌کن) در کیلومتر توصیه‌شده حیاتی است؛ چون قفل کردن هرزگرد باعث پارگی ناگهانی تسمه می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                فازر VVT با فشار روغن موتور کار می‌کند؛ دیر تعویض کردن روغن باعث جرم گرفتن شیر برقی OCV، صدای تق‌تق هنگام استارت سرد و افت شتاب می‌شود.
              </span>
            </li>
          </ul>
        </div>

        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'turbocharger') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            الگوی EF7-TC (دنا پلاس توربو، سورن پلاس)، M15-TC (شاهین) و موتورهای T-GDI
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">توربوشارژر و اینترکولر</h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            توربوشارژر از انرژی هدررفته گازهای داغ اگزوز استفاده می‌کند تا هوای ورودی به موتور را فشرده کند. هوای فشرده‌تر یعنی اکسیژن بیشتر در هر سیلندر، و اکسیژن بیشتر یعنی امکان سوزاندن سوخت بیشتر و تولید توان بالاتر بدون افزایش حجم موتور.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Wind size={15} strokeWidth={1.5} className="text-[#38bdf8]" />
              <span>گیج زنده فشار بوست (Boost)</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              {toPersianDigits(boostBar.toFixed(2))} Bar
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#202225]">
            <div
              className="h-full bg-[#d97724] transition-all duration-100"
              style={{ width: `${Math.min(100, (boostBar / 0.75) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[#686a70] tabular-nums">
            <span>۰.۰ بار</span>
            <span>۰.۴ بار</span>
            <span>۰.۷۵ بار (سقف کارخانه)</span>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">
            تأخیر توربو (Turbo Lag) و نقش اینترکولر
          </h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            وقتی اسلایدر پدال گاز را ناگهانی بالا می‌برید، می‌بینید که فشار بوست بلافاصله به حداکثر نمی‌رسد؛ این فاصله زمانی تا چرخش سریع پره‌ها، «تأخیر توربو» است. همچنین فشرده شدن هوا در کمپرسور دمای آن را به‌شدت بالا می‌برد؛ بنابراین هوا قبل از ورود به سیلندر از «اینترکولر» عبور می‌کند تا خنک و متراکم‌تر شود.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات حیاتی نگهداری موتورهای توربو</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                پس از رانندگی پرفشار یا جاده‌ای، ۱ تا ۲ دقیقه موتور را درجا روشن بگذارید تا جریان روغن شفت توربو را خنک کند؛ خاموش کردن ناگهانی باعث کُک شدن روغن روی یاتاقان شفت می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                به‌دلیل فشار و دمای بالای محفظه احتراق، بنزین با اکتان پایین باعث پدیده ناک (خودسوزی) و آسیب جدی به پیستون می‌شود.
              </span>
            </li>
          </ul>
        </div>

        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'inline-four') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            ساختار مشترک تمام خودروهای ۴ سیلندر خطی (XU7، TU5، EF7، M13)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            موتور ۴ سیلندر خطی و ترتیب احتراق
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            در یک موتور تک‌سیلندر، در سه کورس از چهار کورس هیچ قدرتی تولید نمی‌شود. با قرار دادن چهار سیلندر کنار هم و تنظیم میل‌لنگ با زاویه ۱۸۰ درجه، در هر نیم‌دور میل‌لنگ دقیقاً یک سیلندر احتراق انجام می‌دهد و حرکت موتور پیوسته می‌شود.
          </p>
        </div>

        <FiringOrderMatrix />

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">چرا ترتیب احتراق ۱-۳-۴-۲ است؟</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            پین‌های میل‌لنگ در سیلندرهای ۱ و ۴ هم‌جهت و در سیلندرهای ۲ و ۳ دقیقاً با اختلاف ۱۸۰ درجه مقابل آن‌ها هستند. این تقارن باعث می‌شود وقتی دو پیستون به سمت بالا می‌روند، دو پیستون دیگر به سمت پایین بروند و نیروهای لرزشی اولیه یکدیگر را خنثی کنند. همچنین اگر احتراق به ترتیب ۱-۲-۳-۴ بود، تنش شدیدی به یک سمت میل‌لنگ وارد می‌شد؛ ترتیب ۱-۳-۴-۲ فشار را به‌صورت متعادل پخش می‌کند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">نقش فلایویل (Flywheel)</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            دیسک فلزی سنگینی که در انتهای سمت چپ میل‌لنگ می‌بینید، فلایویل است. این قطعه انرژی ضربه‌ای هر احتراق را به‌صورت اینرسی چرخشی ذخیره می‌کند تا افت‌وخیز سرعت میل‌لنگ بین احتراق‌ها کاملاً نرم شود و موتور در دور آرام (Idle) نلرزد.
          </p>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#d97724]">{activeEngine.cars}</p>
        <h1 className="text-2xl font-medium text-[#ececee]">{activeEngine.name}</h1>
        <p className="text-sm leading-relaxed text-[#9c9ea4]">{activeEngine.technicalSummary}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/[0.08] bg-[#202225] p-3.5">
          <div className="mb-1 text-xs text-[#9c9ea4]">حجم موتور</div>
          <div className="text-xs font-medium text-[#ececee] tabular-nums">
            {activeEngine.displacement}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#202225] p-3.5">
          <div className="mb-1 text-xs text-[#9c9ea4]">قطر × کورس پیستون</div>
          <div className="text-xs font-medium text-[#ececee] tabular-nums">
            {activeEngine.boreStroke}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#202225] p-3.5">
          <div className="mb-1 text-xs text-[#9c9ea4]">نسبت تراکم</div>
          <div className="text-xs font-medium text-[#ececee] tabular-nums">
            {activeEngine.compressionRatio}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#202225] p-3.5">
          <div className="mb-1 text-xs text-[#9c9ea4]">حداکثر توان</div>
          <div className="text-xs font-medium text-[#ececee] tabular-nums">
            {activeEngine.maxPower}
          </div>
        </div>
      </div>

      <ValveTimingChart />

      <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>نکات فنی و نگهداری در بازار ایران</span>
        </div>
        <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
          {activeEngine.iranMarketNotes.map((note, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-[#ececee]">
            <BookOpen size={16} strokeWidth={1.5} className="text-[#9c9ea4]" />
            <h2>چهار مرحله یک چرخه</h2>
          </div>
          <span className="text-xs text-[#686a70]">برای مشاهده هر مرحله کلیک کنید</span>
        </div>

        <div className="space-y-2.5">
          {fourStrokeLesson.strokes.map((stroke, idx) => {
            const isActive = activeStrokeIndex === idx;
            return (
              <button
                key={stroke.id}
                type="button"
                onClick={() => jumpToStroke(stroke.id)}
                className={`w-full rounded-xl border p-4 text-right transition-colors ${
                  isActive
                    ? 'border-[#d97724]/60 bg-[#202225]'
                    : 'border-white/[0.08] bg-[#121314]/60 hover:border-white/15 hover:bg-[#202225]/60'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#ececee]">{stroke.title}</span>
                  <span className="rounded bg-[#18191b] px-2 py-0.5 text-xs text-[#9c9ea4] tabular-nums">
                    {toPersianDigits(stroke.crankAngleRange[0])}° تا{' '}
                    {toPersianDigits(stroke.crankAngleRange[1])}°
                  </span>
                </div>
                <p className="text-xs leading-6 text-[#9c9ea4]">{stroke.summary}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-[#ececee]">
            <Layers size={16} strokeWidth={1.5} className="text-[#9c9ea4]" />
            <h2>قطعات کلیدی</h2>
          </div>
          {selectedPartId && (
            <button
              type="button"
              onClick={() => setSelectedPartId(null)}
              className="text-xs text-[#d97724] hover:underline"
            >
              حذف انتخاب
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {fourStrokeLesson.parts.map((part) => {
            const isSelected = selectedPartId === part.id;
            return (
              <button
                key={part.id}
                type="button"
                onClick={() => setSelectedPartId(isSelected ? null : part.id)}
                className={`rounded-xl border p-3.5 text-right transition-colors ${
                  isSelected
                    ? 'border-[#d97724] bg-[#202225]'
                    : 'border-white/[0.08] bg-[#121314]/60 hover:border-white/15'
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#ececee]">{part.name}</span>
                  <span dir="ltr" className="text-[11px] text-[#686a70]">
                    {part.englishName}
                  </span>
                </div>
                <p className="text-xs leading-6 text-[#9c9ea4]">{part.description}</p>
              </button>
            );
          })}
        </div>
      </div>
      <LessonDiagnosticsSection lessonId={activeLessonId} />
    </div>
  );
}