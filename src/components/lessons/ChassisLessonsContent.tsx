import { AlertCircle, Activity, ShieldAlert, Compass, Lock } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { toPersianDigits } from '../../utils/persianFormat';
import { LessonDiagnosticsSection } from './LessonDiagnosticsSection';

export function ChassisLessonsContent() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const damperHealthPercent = useSimulationStore((s) => s.damperHealthPercent);
  const rotorTemp = useSimulationStore((s) => s.rotorTemp);
  const isWheelLocked = useSimulationStore((s) => s.isWheelLocked);
  const isAbsPulsing = useSimulationStore((s) => s.isAbsPulsing);
  const absEnabled = useSimulationStore((s) => s.absEnabled);
  const steeringAssistType = useSimulationStore((s) => s.steeringAssistType);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);
  const brakePedalPercent = useSimulationStore((s) => s.brakePedalPercent);
  const handbrakeEngaged = useSimulationStore((s) => s.handbrakeEngaged);
  const espActive = useSimulationStore((s) => s.espActive);
  const skidScenario = useSimulationStore((s) => s.skidScenario);

  if (activeLessonId === 'esp-ebd') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            سیستم‌های کنترل پایداری الکترونیکی (ESP / ESC) و توزیع الکترونیکی نیروی ترمز (EBD)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            سیستم کنترل پایداری (ESP) و توزیع ترمز (EBD)
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            سیستم ABS فقط از قفل شدن چرخ‌ها هنگام ترمزگیری جلوگیری می‌کند، اما ESP پا را فراتر می‌گذارد و مسیر حرکت خودرو را در پیچ‌ها و مانورهای ناگهانی کنترل می‌کند تا خودرو دچار سر خوردن جانبی یا چرخش ناخواسته نشود.
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#ececee]">وضعیت زنده کنترل پایداری</span>
            <span
              className={`font-medium ${espActive ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {espActive ? 'ESP فعال' : 'ESP خاموش'}
            </span>
          </div>
          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            واکنش سامانه:{' '}
            <strong className="text-[#ececee]">
              {!espActive
                ? 'سامانه خاموش است؛ در صورت سر خوردن در پیچ، ترمز اصلاح‌گر تک‌چرخ وارد مدار نمی‌شود.'
                : skidScenario === 'oversteer'
                ? 'بیش‌فرمانی تشخیص داده شد: اعمال ترمز روی چرخ جلو-بیرونی برای جلوگیری از چرخش عقب خودرو.'
                : skidScenario === 'understeer'
                ? 'کم‌فرمانی تشخیص داده شد: اعمال ترمز روی چرخ عقب-داخلی برای کمک به پیچیدن دماغه خودرو.'
                : 'خودرو در مسیر عادی است و سنسورهای ژیروسکوپ و زاویه فرمان پایداری را پایش می‌کنند.'}
            </strong>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">تفاوت عملکرد EBD و ESP</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            <strong className="text-[#ececee]">توزیع نیروی ترمز (EBD):</strong> بر اساس تقسیم وزن و بار سرنشینان، فشار ترمز بین محور جلو و عقب را تنظیم می‌کند تا هنگام ترمز شدید عقب خودرو منحرف نشود.
            <br />
            <strong className="text-[#ececee]">کنترل پایداری (ESP):</strong> زاویه فرمان را با چرخش واقعی بدنه مقایسه می‌کند و در صورت شروع انحراف، با ترمز گرفتن روی یک چرخ خاص و کاهش گشتاور موتور، خودرو را به مسیر برمی‌گرداند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">
            کم‌فرمانی (Understeer) در برابر بیش‌فرمانی (Oversteer)
          </h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            <strong className="text-[#ececee]">کم‌فرمانی (شایع در خودروهای دیفرانسیل جلو):</strong> فرمان را می‌چرخانید اما دماغه خودرو به سمت بیرون پیچ سر می‌خورد. ESP با ترمز گرفتن روی <span className="text-[#ececee]">چرخ عقب-داخلی</span> خودرو را به داخل پیچ می‌کشد.
            <br />
            <strong className="text-[#ececee]">بیش‌فرمانی (سر خوردن عقب خودرو):</strong> عقب خودرو به سمت بیرون پیچ پرتاب می‌شود و خطر اسپین شدن وجود دارد. ESP با ترمز گرفتن روی <span className="text-[#ececee]">چرخ جلو-بیرونی</span> گشتاور چرخشی را خنثی کرده و خودرو را صاف می‌کند.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <ShieldAlert size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات کاربردی و هشدارهای پشت آمپر</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                چشمک زدن چراغ ماشین سر خورده هنگام پیچیدن یا روی جاده لغزنده به معنای وارد مدار شدن ESP برای نجات خودرو است؛ در این لحظه فرمان را ناگهانی برنگردانید.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                تنظیم نبودن زاویه فرمان (میزان فرمان) پس از تعمیرات جلوبندی می‌تواند باعث ارسال سیگنال اشتباه از سنسور زاویه فرمان به واحد ESP و روشن شدن خطای سیستم پایداری شود.
              </span>
            </li>
          </ul>
        </div>

        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'brake-booster-handbrake') {
    const boosterAssistKg = Math.round(brakePedalPercent * 3.8);

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            مدار تقویت ترمز و ترمز پارک مکانیکی در تمام خودروهای سواری ایران
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            ترمز دستی، بوستر ترمز و روغن ترمز
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            نیروی پای راننده به‌تنهایی برای متوقف کردن خودروی بیش از یک تُن کافی نیست. بوستر ترمز با استفاده از خلأ موتور نیروی پای شما را چند برابر می‌کند، روغن ترمز این فشار را بدون تراکم به چرخ‌ها می‌رساند و ترمز دستی یک مدار مکانیکی مستقل با سیم فولادی است.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Lock size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>وضعیت بوستر و ترمز دستی</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              تقویت بوستر: {toPersianDigits(boosterAssistKg)} kgf
            </span>
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className={handbrakeEngaged ? 'text-red-400' : 'text-[#ececee]'}>
              {handbrakeEngaged
                ? 'ترمز دستی کشیده است؛ سیم فولادی اهرم کالیپر را قفل کرده و چرخ بدون نیاز به روغن ترمز قفل شده است.'
                : brakePedalPercent > 5
                ? 'دیافراگم بوستر نیروی پدال را تقویت کرده و پیستون پمپ ترمز، روغن را به کالیپر فشار می‌دهد.'
                : 'پدال رها و ترمز دستی آزاد است.'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات حیاتی ایمنی و نگهداری در ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                روغن ترمز جاذب رطوبت است؛ تعویض نکردن آن (معمولاً هر ۲ سال یا ۴۰ هزار کیلومتر) نقطه جوش را پایین می‌آورد و در سرازیری‌ها باعث بخار شدن روغن و «خالی کردن ترمز» می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                وقتی موتور خاموش است، خلأ بوستر پس از دو بار ترمز گرفتن تمام می‌شود و پدال سفت می‌شود؛ این طبیعی است و نشانه خرابی بوستر نیست.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'steering-system') {
    const isEps = steeringAssistType === 'eps';
    const steerDeg = Math.round((steeringPercent / 100) * 32);

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            مقایسه فرمان هیدرولیک (پژو، سمند، پراید، ال۹۰) و فرمان برقی EPS (دنا پلاس، تارا، شاهین)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            فرمان هیدرولیک و فرمان برقی (EPS)
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            هر دو سیستم در پایین از «جعبه‌فرمان شانه‌ای (Rack & Pinion)» استفاده می‌کنند تا چرخش غربیلک فرمان را به حرکت خطی چرخ‌ها تبدیل کنند. تفاوت اصلی در منبع نیروی کمکی است: فشار روغن هیدرولیک با تسمه موتور یا موتور الکتریکی هوشمند روی ستون فرمان.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Compass size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>مکانیزم فعال در مدل</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              زاویه چرخ: {toPersianDigits(Math.abs(steerDeg))}°{' '}
              {steerDeg === 0 ? '' : steerDeg < 0 ? 'به چپ' : 'به راست'}
            </span>
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className="text-[#ececee]">
              {isEps
                ? 'فرمان برقی (EPS): موتور الکتریکی روی ستون فرمان فقط هنگام چرخاندن فرمان وارد مدار می‌شود و با افزایش سرعت خودرو، فرمان را برای ایمنی بیشتر سفت‌تر می‌کند.'
                : 'فرمان هیدرولیک: پمپ هیدرولیک با تسمه موتور دائماً روغن پرفشار را به شیر کنترل و جک جعبه‌فرمان می‌فرستد.'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات کلیدی نگهداری فرمان در خودروهای ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در فرمان‌های هیدرولیک (به‌خصوص خانواده پژو و سمند)، نگه داشتن فرمان در انتهای کورس (ته‌فرمان) برای بیش از چند ثانیه فشار روغن را به اوج می‌رساند و به پمپ و شیلنگ‌ها آسیب می‌زند.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                فرمان برقی (EPS) روغن هیدرولیک و پمپ تسمه‌ای ندارد؛ بنابراین هم مصرف سوخت را کمی کاهش می‌دهد و هم مشکل نشتی روغن هیدرولیک و صدای زوزه پمپ را حذف می‌کند.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'disc-brake-abs') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            سیستم ترمز جلو (دیسکی خنک‌شونده در دنا، تارا، سمند، ۲۰۶ و پراید)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">ترمز دیسکی و سیستم ABS</h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            ترمز انرژی حرکتی خودرو را به گرما تبدیل می‌کند. وقتی پدال ترمز را فشار می‌دهید، فشار روغن هیدرولیک پیستون کالیپر را به لنت‌ها می‌فشارد تا دیسک چرخان را در بر بگیرند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <ShieldAlert size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>وضعیت چسبندگی لاستیک و دمای دیسک</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              {toPersianDigits(rotorTemp)}°C
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#202225]">
            <div
              className={`h-full transition-all duration-150 ${
                rotorTemp > 220 ? 'bg-red-500' : 'bg-[#d97724]'
              }`}
              style={{ width: `${Math.min(100, ((rotorTemp - 40) / 280) * 100)}%` }}
            />
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong
              className={
                isWheelLocked
                  ? 'text-red-400'
                  : isAbsPulsing
                  ? 'text-[#d97724]'
                  : 'text-[#ececee]'
              }
            >
              {isWheelLocked
                ? 'چرخ قفل شده است! (ABS خاموش است؛ خودرو روی جاده سر می‌خورد و فرمان‌پذیری از بین رفته)'
                : isAbsPulsing
                ? 'مدولاسیون ABS فعال است (قطع و وصل سریع فشار ترمز برای جلوگیری از قفل شدن چرخ و حفظ فرمان‌پذیری)'
                : absEnabled
                ? 'ترمزگیری عادی و پایدار (ABS آماده وارد مدار شدن در آستانه قفل)'
                : 'هشدار: سیستم ABS غیرفعال است'}
            </strong>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">چرا چرخ قفل‌شده دیرتر متوقف می‌شود؟</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            اصطکاک ایستایی (وقتی لاستیک هنوز روی آسفالت می‌چرخد) از اصطکاک لغزشی (وقتی چرخ قفل شده و روی زمین کشیده می‌شود) بیشتر است. علاوه بر این، چرخ قفل‌شده هیچ واکنشی به چرخش فرمان نشان نمی‌دهد. سیستم ABS با حسگر دنده‌ای پشت توپی چرخ، لحظه قفل شدن را تشخیص داده و تا ۱۵ بار در ثانیه فشار ترمز را قطع و وصل می‌کند.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات کلیدی نگهداری ترمز در خودروهای ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                پس از رانندگی طولانی در سرازیری‌ها (مثل جاده چالوس یا هراز) که دیسک ترمز قرمز و بسیار داغ است (رنگ نارنجی در مدل)، از پاشیدن آب سرد روی چرخ‌ها خودداری کنید؛ شوک حرارتی باعث تاب برداشتن دیسک و لرزش فرمان هنگام ترمز می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                هنگام فعال شدن ABS، لرزش و ضربه‌های سریع زیر پدال ترمز کاملاً طبیعی است؛ هرگز پای خود را از روی پدال برندارید.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8 pb-6">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#d97724]">
          تعلیق جلو در اکثر خودروهای سواری ایران (پژو ۴۰۵، پارس، سمند، دنا، ۲۰۶، تارا و ال۹۰)
        </p>
        <h1 className="text-2xl font-medium text-[#ececee]">سیستم تعلیق مک‌فرسون</h1>
        <p className="text-sm leading-relaxed text-[#9c9ea4]">
          سیستم تعلیق دو وظیفه هم‌زمان دارد: جذب ضربه‌های دست‌انداز برای راحتی سرنشینان و نگه داشتن چرخ روی آسفالت برای حفظ تعادل و فرمان‌پذیری. در طراحی مک‌فرسون، کمک‌فنر و فنر لول یکپارچه هستند و هم‌زمان نقش محور چرخش فرمان را هم ایفا می‌کنند.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <Activity size={15} strokeWidth={1.5} className="text-[#38bdf8]" />
            <span>تفاوت وظیفه فنر لول و کمک‌فنر</span>
          </div>
          <span className="text-xs font-medium text-[#ececee] tabular-nums">
            سلامت کمک‌فنر: {toPersianDigits(damperHealthPercent)}٪
          </span>
        </div>
        <p className="text-xs leading-6 text-[#9c9ea4]">
          <strong className="text-[#ececee]">فنر لول (نارنجی):</strong> وزن خودرو را تحمل می‌کند و ضربه دست‌انداز را جمع می‌کند. اگر کمک‌فنر وجود نداشت، فنر پس از هر دست‌انداز تا مدت‌ها بالا و پایین می‌پرید.
          <br />
          <strong className="text-[#ececee]">کمک‌فنر (میله کرومی داخلی):</strong> با عبور دادن روغن از سوپاپ‌های باریک، انرژی نوسان فنر را می‌گیرد و اتاق خودرو را فوراً آرام می‌کند. اسلایدر سلامت کمک‌فنر را روی ۱۵٪ بگذارید تا «بازی کردن» اتاق بعد از دست‌انداز را ببینید.
        </p>
      </div>

      <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>نکات عیب‌یابی جلوبندی در خیابان‌های ایران</span>
        </div>
        <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              <strong className="text-[#ececee]">صدای تق‌تق در دست‌اندازهای ریز:</strong> معمولاً از خرابی «سیبک زیر کمک» یا «بوش‌های طبق» (قطعه مثلثی پایین) است که لقی پیدا کرده‌اند.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              <strong className="text-[#ececee]">شیرجه زدن جلوی خودرو هنگام ترمز شدید:</strong> نشانه ضعیف شدن کمک‌فنرهای جلو و افزایش خط ترمز است.
            </span>
          </li>
        </ul>
      </div>
      <LessonDiagnosticsSection lessonId={activeLessonId} />
    </div>
  );
}