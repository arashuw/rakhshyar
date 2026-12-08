import { AlertCircle, Thermometer, Cog, GitFork, Gauge } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { toPersianDigits } from '../../utils/persianFormat';
import { LessonDiagnosticsSection } from './LessonDiagnosticsSection';
import { ForeignPowertrainLab } from '../companion/ForeignPowertrainLab';

export function DrivetrainLessonsContent() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const clutchTemp = useSimulationStore((s) => s.clutchTemp);
  const selectedGear = useSimulationStore((s) => s.selectedGear);
  const autoGearMode = useSimulationStore((s) => s.autoGearMode);
  const cvtRatioPercent = useSimulationStore((s) => s.cvtRatioPercent);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);

  if (activeLessonId === 'cvt-gearbox') {
    const t = cvtRatioPercent / 100;
    const effectiveRatio = (2.45 - t * 1.92).toFixed(2);

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            الگوی گیربکس‌های اتوماتیک CVT در بازار ایران (شاهین، کوییک و ساینا اتوماتیک)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            گیربکس CVT (پولی متغیر و تسمه فولادی)
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            در گیربکس CVT خبری از دنده‌های پله‌ای ۱ تا ۵ نیست. به‌جای آن، دو جفت پولی مخروطی (ورودی نارنجی و خروجی آبی) با یک تسمه یا زنجیر فولادی به هم متصل‌اند. با نزدیک یا دور شدن دیواره‌های پولی، قطر مؤثر آن‌ها به‌صورت پیوسته تغییر می‌کند و بدون کوچک‌ترین تقه یا شوک تعویض دنده، شتاب‌گیری نرم انجام می‌شود.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Gauge size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>نسبت انتقال فعلی پولی‌ها</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              {toPersianDigits(effectiveRatio)} به ۱
            </span>
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className="text-[#ececee]">
              {cvtRatioPercent < 30
                ? 'شروع حرکت / سربالایی (پولی ورودی کوچک، خروجی بزرگ · حداکثر گشتاور)'
                : cvtRatioPercent < 70
                ? 'شتاب‌گیری میانی (تغییر پیوسته قطر پولی‌ها با دور موتور ثابت)'
                : 'سرعت بزرگراه / اوردرایو (پولی ورودی بزرگ، خروجی کوچک · کاهش مصرف سوخت)'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات کلیدی رانندگی و نگهداری گیربکس CVT در ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در گیربکس CVT هنگام تخته کردن پدال گاز، ابتدا دور موتور روی محدوده حداکثر گشتاور ثابت می‌ماند و سرعت خودرو به‌تدریج بالا می‌رود؛ این رفتار طبیعی است و نشانه بکسواد کلاچ نیست.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                استفاده از روغن مخصوص گیربکس CVT (متفاوت از روغن گیربکس اتوماتیک معمولی ATF) برای جلوگیری از سر خوردن تسمه فولادی روی پولی‌ها حیاتی است.
              </span>
            </li>
          </ul>
        </div>

        <ForeignPowertrainLab defaultMode="cvt-belt" />
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'automatic-gearbox') {
    const modeDescriptions: Record<string, string> = {
      P: 'پارک (P): کل مجموعه قفل مکانیکی شده و چرخ‌ها حرکت نمی‌کنند.',
      N: 'خلاص (N): چرخ‌دنده خورشیدی می‌چرخد اما هیچ عضوی قفل نیست؛ گشتاوری به خروجی نمی‌رسد.',
      D1: 'دنده سنگین (D1): رینگ بیرونی قفل (قرمز) است؛ خروجی با سرعت کم اما گشتاور بسیار بالا می‌چرخد.',
      D2: 'دنده مستقیم (D2): خورشیدی و رینگ به هم قفل شده‌اند؛ کل مجموعه یکپارچه (۱ به ۱) می‌چرخد.',
      D3: 'اوردرایو بزرگراه (D3): خورشیدی قفل (قرمز) است؛ رینگ خروجی سریع‌تر از دور موتور می‌چرخد.',
      R: 'دنده عقب (R): قفسه سیاره‌ای قفل (قرمز) است؛ رینگ بیرونی در جهت معکوس می‌چرخد.',
    };

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            الگوی گیربکس‌های اتوماتیک AL4 و AT6 (دنا پلاس، تارا، ۲۰۷، ۲۰۶ و ال۹۰ اتوماتیک)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            گیربکس اتوماتیک (چرخ‌دنده سیاره‌ای)
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            برخلاف گیربکس دستی، در گیربکس اتوماتیک AT هیچ چرخ‌دنده‌ای از هم جدا نمی‌شود. تمام چرخ‌دنده‌ها (خورشیدی، سیاره‌ها و رینگ بیرونی) دائماً با هم درگیرند و کامپیوتر گیربکس فقط با قفل کردن یکی از این سه عضو (از طریق کلاچ‌های چندصفحه‌ای و فشار روغن)، نسبت دنده و جهت حرکت را عوض می‌کند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <Cog size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>عضو قفل‌شده (قرمز) در حالت فعلی</span>
          </div>
          <p className="text-xs leading-6 text-[#9c9ea4]">{modeDescriptions[autoGearMode]}</p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">نقش مبدل گشتاور (Torque Converter)</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            به‌جای دیسک و صفحه کلاچ، بین موتور و گیربکس اتوماتیک قطعه‌ای به نام «توربین یا مبدل گشتاور» قرار دارد که با جریان روغن هیدرولیک (ATF) نیرو را منتقل می‌کند؛ به همین دلیل خودرو پشت چراغ قرمز با دنده D خاموش نمی‌شود.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات حیاتی نگهداری گیربکس اتوماتیک در ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                قبل از قرار دادن دسته‌دنده روی P (پارک) در شیب، ابتدا ترمز دستی را بکشید تا وزن خودرو روی پین قفل‌کننده گیربکس نیفتد.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در گیربکس‌های AL4 و AT6، تعویض به‌موقع روغن گیربکس (معمولاً هر ۴۰ تا ۵۰ هزار کیلومتر) از داغ شدن ساعت گیربکس و تقه زدن هنگام تعویض دنده جلوگیری می‌کند.
              </span>
            </li>
          </ul>
        </div>

        <ForeignPowertrainLab defaultMode="at-planetary" />
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'differential') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            ساختار دیفرانسیل در خودروهای محور جلو (پژو، سمند، پراید) و محور عقب (پیکان، آریسان)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">دیفرانسیل و پلوس‌ها</h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            هنگام پیچیدن، چرخ بیرونی باید مسیر طولانی‌تری نسبت به چرخ داخلی طی کند؛ پس باید سریع‌تر بچرخد. اگر دو چرخ به یک میله یکپارچه وصل بودند، لاستیک‌ها روی آسفالت کشیده می‌شدند و فرمان به‌سختی می‌چرخید. دیفرانسیل این اختلاف سرعت را به‌طور خودکار جبران می‌کند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <GitFork size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>جادوی دنده‌های هرزگرد (Spider Gears)</span>
          </div>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            در مسیر مستقیم (اسلایدر روی ۰٪)، دو دنده هرزگرد میانی روی محور خودشان نمی‌چرخند و فقط مثل یک قفل همراه قفسه دیفرانسیل می‌گردند. اما وقتی فرمان را می‌چرخانید، رنگ آن‌ها نارنجی شده و روی محور خود می‌چرخند تا سرعتی را که از یک چرخ کم می‌شود دقیقاً به چرخ دیگر اضافه کنند.
          </p>
          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className="text-[#ececee]">
              {steeringPercent === 0
                ? 'مسیر مستقیم (دنده‌های هرزگرد قفل و بدون چرخش داخلی)'
                : steeringPercent < 0
                ? 'پیچ به چپ (چرخ راست تندتر و چرخ چپ کندتر)'
                : 'پیچ به راست (چرخ چپ تندتر و چرخ راست کندتر)'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نقطه ضعف دیفرانسیل باز در برف و گل</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در دیفرانسیل‌های معمولی (باز)، نیرو همیشه به سمت کم‌ترین مقاومت می‌رود. اگر یکی از چرخ‌ها روی یخ یا گل بیفتد، تمام دور موتور به همان چرخ هرزگرد منتقل می‌شود و چرخ دیگر که روی آسفالت است ثابت می‌ماند!
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در خودروهای دیفرانسیل جلو (مثل ۲۰۶ و دنا)، مجموعه دیفرانسیل دقیقاً داخل پوسته گیربکس قرار دارد و نیرو را از طریق دو میله «پلوس» (با سرپلوس‌های مفصلی برای چرخش فرمان) به چرخ‌های جلو می‌رساند.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'manual-gearbox') {
    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            الگوی گیربکس‌های BE3 (پژو ۴۰۵، پارس، سمند، دنا) و MA5 (پژو ۲۰۶ و ۲۰۷)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">گیربکس دستی ۵ سرعته</h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            موتور خودرو فقط در محدوده مشخصی از دور موتور (معمولاً ۲۰۰۰ تا ۵۵۰۰ RPM) بهترین راندمان را دارد. گیربکس با تغییر نسبت چرخ‌دنده‌ها، هنگام شروع حرکت گشتاور را چند برابر می‌کند (دنده ۱) و در بزرگراه دور موتور را پایین می‌آورد (دنده ۵).
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <Cog size={15} strokeWidth={1.5} className="text-[#38bdf8]" />
            <span>عملکرد کشویی و برنجی دنده (Synchronizer)</span>
          </div>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            روی شفت خروجی (بالا)، حلقه‌های آبی‌رنگ همان «کشویی‌های دنده» هستند. تمام چرخ‌دنده‌ها دائماً با هم درگیرند اما روی شفت خروجی هرز می‌چرخند؛ وقتی دنده را عوض می‌کنید، کشویی به چپ یا راست حرکت کرده و چرخ‌دنده انتخاب‌شده (نارنجی) را به شفت خروجی قفل می‌کند.
          </p>
          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs text-[#9c9ea4]">
            دنده فعلی:{' '}
            <strong className="text-[#ececee]">
              {selectedGear === 'N'
                ? 'خلاص (هیچ کشویی قفل نیست)'
                : selectedGear === 'R'
                ? 'عقب (انتقال نیرو از طریق دنده هرزگرد جلو)'
                : `دنده ${toPersianDigits(selectedGear)} (قفل شدن شفت خروجی)`}
            </strong>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">چرا دنده عقب صدای زوزه می‌دهد؟</h2>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            دنده‌های ۱ تا ۵ برای حرکت بی‌صدا دارای دندانه‌های مورب (مارپیچ) هستند. اما برای معکوس کردن جهت چرخش در دنده عقب، یک چرخ‌دنده سوم به نام «هرزگرد» (چرخ‌دنده جلویی در سمت راست مدل) با دندانه‌های ساده بین دو شفت قرار می‌گیرد؛ درگیری مستقیم دندانه‌های ساده باعث ایجاد صدای زوزه مشخص دنده عقب می‌شود.
          </p>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات فنی و نگهداری گیربکس در بازار ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                در گیربکس‌های BE3 و MA5، استراحت دادن دست روی سردنده هنگام رانندگی باعث فشار مداوم ماهک به کشویی دنده و سایش زودهنگام برنجی‌ها (بد جا رفتن دنده) می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                دنده عقب معمولاً فاقد برنجی (سینکرونایزر) است؛ بنابراین قبل از زدن دنده عقب باید خودرو کاملاً متوقف شده باشد تا چرخ‌دنده‌ها خرد نشوند.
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
          مشترک در تمام خودروهای دنده‌دستی ایران (پراید، پژو، سمند، تیبا، دنا)
        </p>
        <h1 className="text-2xl font-medium text-[#ececee]">کلاچ، دیسک و صفحه</h1>
        <p className="text-sm leading-relaxed text-[#9c9ea4]">
          موتور خودرو همیشه در حال چرخش است، اما چرخ‌ها باید بتوانند متوقف شوند یا دنده عوض کنند. کلاچ مانند یک کلید مکانیکی اصطکاکی بین موتور و گیربکس عمل می‌کند تا گشتاور را به‌نرمی قطع و وصل کند.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <Thermometer size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>دمای زنده لنت صفحه کلاچ</span>
          </div>
          <span className="text-xs font-medium text-[#ececee] tabular-nums">
            {toPersianDigits(clutchTemp)}°C
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#202225]">
          <div
            className={`h-full transition-all duration-150 ${
              clutchTemp > 160 ? 'bg-red-500' : 'bg-[#d97724]'
            }`}
            style={{ width: `${Math.min(100, ((clutchTemp - 35) / 225) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-[#686a70] tabular-nums">
          <span>۳۵°C (عادی)</span>
          <span>۱۵۰°C (لغزش در نیم‌کلاچ)</span>
          <span>۲۶۰°C (خطر سوختن لنت)</span>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <h2 className="text-sm font-medium text-[#ececee]">چطور کار می‌کند؟</h2>
        <p className="text-xs leading-6 text-[#9c9ea4]">
          وقتی پدال کلاچ رها است (۰٪)، فنر خورشیدی با نیروی زیاد صفحه کلاچ را بین فلایویل و صفحه فشار (دیسک) قفل می‌کند؛ در نتیجه نشانگر آبی (گیربکس) هم‌سرعت نشانگر نارنجی (موتور) می‌چرخد. با فشردن پدال، دوشاخه کلاچ بلبرینگ را به شاخک‌های فنر خورشیدی فشار می‌دهد، صفحه فشار عقب می‌کشد و ارتباط موتور با گیربکس قطع می‌شود.
        </p>
      </div>

      <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>نکات فنی و رانندگی در ترافیک ایران</span>
        </div>
        <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              نگه داشتن خودرو در سربالایی یا ترافیک با «نیم‌کلاچ» (اسلایدر روی ۴۵٪) باعث اختلاف سرعت بین فلایویل و صفحه می‌شود؛ این اصطکاک شدید لنت را می‌سوزاند و بوی سوختگی تولید می‌کند.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              چهار فنر نارنجی‌رنگ روی صفحه کلاچ (فنرهای لرزه‌گیر) ضربه اولیه رها کردن کلاچ را جذب می‌کنند تا خودرو هنگام شروع حرکت لرزش نداشته باشد.
            </span>
          </li>
        </ul>
      </div>
      <LessonDiagnosticsSection lessonId={activeLessonId} />
    </div>
  );
}