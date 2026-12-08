import { AlertCircle, Zap, Cpu, Activity, Thermometer, Flame } from 'lucide-react';
import { useSimulationStore } from '../../store/useSimulationStore';
import { toPersianDigits } from '../../utils/persianFormat';
import { LessonDiagnosticsSection } from './LessonDiagnosticsSection';
import { ForeignPowertrainLab } from '../companion/ForeignPowertrainLab';

export function ElectricalLessonsContent() {
  const activeLessonId = useSimulationStore((s) => s.activeLessonId);
  const batteryVoltage = useSimulationStore((s) => s.batteryVoltage);
  const isChargingOk = useSimulationStore((s) => s.isChargingOk);
  const engineRpmPercent = useSimulationStore((s) => s.engineRpmPercent);
  const electricalLoadPercent = useSimulationStore((s) => s.electricalLoadPercent);
  const mapPressureKpa = useSimulationStore((s) => s.mapPressureKpa);
  const coolantTempC = useSimulationStore((s) => s.coolantTempC);
  const ckpSensorHealthy = useSimulationStore((s) => s.ckpSensorHealthy);
  const thermostatStuckClosed = useSimulationStore((s) => s.thermostatStuckClosed);
  const fuelMode = useSimulationStore((s) => s.fuelMode);

  if (activeLessonId === 'fuel-system') {
    const isPetrol = fuelMode === 'petrol';

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            خودروهای پایه گازسوز و دوگانه‌سوز ایران (EF7 دوگانه، سمند، پژو ۴۰۵، پارس، تیبا و پراید)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            سیستم سوخت‌رسانی و دوگانه‌سوز (بنزین / CNG)
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            در خودروهای دوگانه‌سوز، دو مسیر مستقل تامین سوخت وجود دارد: پمپ بنزین داخل باک که بنزین را با فشار حدود ۳.۵ بار به ریل سوخت می‌رساند، و مخزن تحت فشار CNG (حدود ۲۰۰ بار) که از طریق رگلاتور کاهنده فشار و شیر برقی وارد ریل انژکتور گاز و منیفولد می‌شود.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Flame size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>مدار فعال فعلی</span>
            </div>
            <span
              className={`text-xs font-medium ${
                isPetrol ? 'text-[#f59e0b]' : 'text-[#38bdf8]'
              }`}
            >
              {isPetrol ? 'بنزین (مدار مایع)' : 'گاز طبیعی فشرده (CNG)'}
            </span>
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className="text-[#ececee]">
              {isPetrol
                ? 'پمپ بنزین فعال است، ریل سوخت بنزین تغذیه می‌شود و شیر برقی مخزن گاز بسته است.'
                : 'پاشش انژکتورهای بنزین قطع شده و گاز پس از کاهش فشار در رگلاتور به منیفولد تزریق می‌شود.'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات کلیدی نگهداری خودروهای دوگانه‌سوز در ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                حتی اگر همیشه با گاز رانندگی می‌کنید، همواره حداقل یک‌چهارم باک بنزین نگه دارید؛ چون در بسیاری از خودروهای دوگانه‌سوز، پمپ بنزین روشن می‌ماند و بنزین نقش خنک‌کننده و روان‌کننده پمپ را دارد.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                شمع، وایر شمع و کویل سالم در حالت گاز اهمیت دوچندان دارند؛ چون مخلوط گاز و هوا مقاومت الکتریکی بالاتری نسبت به بخار بنزین دارد و کوچک‌ترین ضعف در مدار جرقه باعث ریپ زدن می‌شود.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'cooling-system') {
    const isThermostatOpen = !thermostatStuckClosed && coolantTempC >= 85;
    const fanStateText =
      coolantTempC >= 102
        ? 'فن دور تند روشن (دمای بحرانی / ترافیک سنگین)'
        : coolantTempC >= 95
        ? 'فن دور کند روشن (کنترل دمای کاری بالا)'
        : 'فن خاموش';

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            مدیریت دمای موتور در گرما و ترافیک (XU7، TU3، TU5، EF7 و محصولات ایران‌خودرو و سایپا)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            سیستم خنک‌کاری، ترموستات و فن رادیاتور
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            موتور برای رسیدن سریع به دمای کاری استاندارد (حدود ۸۵ تا ۹۵ درجه) و جلوگیری از جوش آوردن به هماهنگی واترپمپ، ترموستات، رادیاتور و فن‌ها نیاز دارد. قبل از باز شدن ترموستات، آب در دور کوتاه داخل موتور می‌چرخد تا زودتر گرم شود و بعد از آن وارد رادیاتور می‌شود.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Thermometer size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>وضعیت زنده ترموستات و فن رادیاتور</span>
            </div>
            <span className="text-xs font-medium text-[#ececee] tabular-nums">
              {toPersianDigits(coolantTempC)}°C
            </span>
          </div>

          <div className="space-y-1.5 rounded-lg bg-[#18191b] px-3 py-2.5 text-xs leading-6 text-[#9c9ea4]">
            <div>
              ترموستات:{' '}
              <strong className={isThermostatOpen ? 'text-emerald-400' : 'text-red-400'}>
                {thermostatStuckClosed
                  ? 'گیر کرده روی بسته! (آب وارد رادیاتور نمی‌شود و خطر جوش آوردن بالاست)'
                  : isThermostatOpen
                  ? 'باز (گردش کامل آب بین موتور و رادیاتور)'
                  : 'بسته (گردش کوتاه داخلی برای گرم شدن سریع‌تر موتور)'}
              </strong>
            </div>
            <div>
              وضعیت فن: <strong className="text-[#ececee]">{fanStateText}</strong>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکات حیاتی جلوگیری از جوش آوردن در ایران</span>
          </div>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                استفاده از آب معمولی به‌جای ضدیخ/آب رادیاتور استاندارد، هم نقطه جوش آب را پایین می‌آورد و هم باعث رسوب و زنگ‌زدگی مجاری موتور و رادیاتور می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
              <span>
                اگر در ترافیک یا سربالایی دمای آب سریع بالا رفت اما رادیاتور یا لوله برگشت نسبتاً خنک بود، احتمال گیر کردن ترموستات یا هوا داشتن سیستم خنک‌کاری جدی است.
              </span>
            </li>
          </ul>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  if (activeLessonId === 'ecu-sensors') {
    const coldEnrichment = coolantTempC < 65 ? (65 - coolantTempC) / 55 : 0;
    const loadFactor = (mapPressureKpa - 25) / 75;
    const injectionPulseMs = ckpSensorHealthy
      ? (2.4 + loadFactor * 6.8 + coldEnrichment * 3.2).toFixed(1)
      : '۰.۰';

    return (
      <div className="mx-auto max-w-xl space-y-8 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#d97724]">
            سیستم‌های مدیریت موتور زیمنس، بوش، والئو و کروز (پژو، سمند، دنا، پراید و تیبا)
          </p>
          <h1 className="text-2xl font-medium text-[#ececee]">
            سنسورهای کلیدی موتور و سیگنال به ECU
          </h1>
          <p className="text-sm leading-relaxed text-[#9c9ea4]">
            کامپیوتر خودرو (ECU) مثل مغز عمل می‌کند: لحظه‌به‌لحظه اطلاعات را از سنسورها می‌گیرد و بر اساس آن تصمیم می‌گیرد انژکتور چند میلی‌ثانیه باز بماند و شمع دقیقاً در چه زاویه‌ای جرقه بزند.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
              <Activity size={15} strokeWidth={1.5} className="text-[#d97724]" />
              <span>خروجی زنده ECU به انژکتور و شمع</span>
            </div>
            <span
              className={`text-xs font-medium tabular-nums ${
                ckpSensorHealthy ? 'text-[#38bdf8]' : 'text-red-400'
              }`}
            >
              پاشش: {toPersianDigits(injectionPulseMs)} ms
            </span>
          </div>

          <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs leading-6 text-[#9c9ea4]">
            وضعیت فعلی:{' '}
            <strong className={ckpSensorHealthy ? 'text-[#ececee]' : 'text-red-400'}>
              {!ckpSensorHealthy
                ? 'سنسور دور موتور (CKP) قطع است! ECU فرمان پاشش سوخت و جرقه را کاملاً متوقف کرد (موتور استارت می‌خورد ولی روشن نمی‌شود).'
                : coolantTempC < 50
                ? 'موتور سرد (سنسور ECT): ECU مخلوط سوخت را غنی‌تر کرده تا موتور در هوای سرد خاموش نشود.'
                : mapPressureKpa > 75
                ? 'بار سنگین / دریچه گاز باز (سنسور MAP): پاشش سوخت به حداکثر رسیده است.'
                : 'کارکرد نرمال در دمای کاری استاندارد موتور.'}
            </strong>
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <h2 className="text-sm font-medium text-[#ececee]">نقش سه سنسور حیاتی در مدل</h2>
          <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#d97724]" />
              <span>
                <strong className="text-[#ececee]">سنسور دور موتور (CKP):</strong> از روی دنده‌های فلایویل (پالس‌ساز ۶۰-۲) سرعت و موقعیت پیستون را می‌خواند. تنها سنسوری است که خرابی آن باعث روشن نشدن کامل خودرو می‌شود.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#38bdf8]" />
              <span>
                <strong className="text-[#ececee]">سنسور فشار منیفولد (MAP):</strong> میزان خلأ یا فشار هوای ورودی را می‌سنجد تا ECU مقدار دقیق هوای واردشده به سیلندر را محاسبه کند.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
              <span>
                <strong className="text-[#ececee]">سنسور دمای آب (ECT):</strong> دمای موتور را گزارش می‌دهد تا علاوه بر تنظیم پاشش سوخت، فرمان روشن شدن دور کند و تند فن رادیاتور صادر شود.
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>نکته عیب‌یابی در خودروهای ایرانی</span>
          </div>
          <p className="text-xs leading-6 text-[#9c9ea4]">
            در خودروهایی مثل پژو ۴۰۵، پارس و سمند، خرابی سنسور دمای آب (فشنگی آب) یکی از دلایل رایج بد روشن شدن خودرو در صبح یا روشن نشدن به‌موقع فن و جوش آوردن است.
          </p>
        </div>
        <LessonDiagnosticsSection lessonId={activeLessonId} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8 pb-6">
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#d97724]">
          بررسی عملکرد دینام، باتری ۱۲ ولت و مدیریت توان در خودروهای ایران
        </p>
        <h1 className="text-2xl font-medium text-[#ececee]">
          مدار شارژ، دینام و مدیریت توان ECU
        </h1>
        <p className="text-sm leading-relaxed text-[#9c9ea4]">
          در خودروهای مدرن، برق فقط برای روشن شدن استارت نیست؛ ECU، انژکتورها، کویل‌ها، پمپ بنزین و سنسورها برای کار دقیق به ولتاژ پایدار نیاز دارند. وقتی موتور روشن است، دینام وظیفه تولید برق و شارژ باتری را بر عهده می‌گیرد.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/70 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
            <Zap size={15} strokeWidth={1.5} className="text-[#d97724]" />
            <span>ولتاژ زنده مدار و وضعیت شارژ</span>
          </div>
          <span
            className={`text-xs font-medium tabular-nums ${
              isChargingOk ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {toPersianDigits(batteryVoltage.toFixed(1))} V
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[#202225]">
          <div
            className={`h-full transition-all duration-150 ${
              isChargingOk ? 'bg-emerald-400' : 'bg-red-500'
            }`}
            style={{
              width: `${Math.min(100, Math.max(0, ((batteryVoltage - 11.0) / 3.6) * 100))}%`,
            }}
          />
        </div>

        <div className="rounded-lg bg-[#18191b] px-3 py-2 text-xs text-[#9c9ea4]">
          وضعیت فعلی:{' '}
          <strong className={isChargingOk ? 'text-emerald-400' : 'text-red-400'}>
            {isChargingOk
              ? 'شارژ پایدار (ولتاژ در محدوده استاندارد ۱۳.۷ تا ۱۴.۴ ولت)'
              : 'کسری توان / افت ولتاژ (مصرف‌کننده‌ها بیشتر از توان دینام در این دور موتور است)'}
          </strong>
        </div>

        <div className="flex justify-between text-[11px] text-[#686a70] tabular-nums">
          <span>دور موتور: {toPersianDigits(engineRpmPercent)}٪</span>
          <span>بار برقی: {toPersianDigits(electricalLoadPercent)}٪</span>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <Cpu size={15} strokeWidth={1.5} className="text-[#38bdf8]" />
          <span>واکنش ECU به افت ولتاژ</span>
        </div>
        <p className="text-xs leading-6 text-[#9c9ea4]">
          اگر دور موتور پایین باشد (مثلاً درجا در ترافیک) و هم‌زمان کولر، نور بالا و گرم‌کن شیشه عقب روشن باشند، ولتاژ ممکن است زیر ۱۲.۵ ولت بیفتد. ECU افت ولتاژ را تشخیص می‌دهد و برای حفظ عملکرد انژکتور و جرقه، ممکن است دور آرام را کمی بالا ببرد یا بارهای غیرضروری را مدیریت کند.
        </p>
      </div>

      <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <AlertCircle size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>نکات کاربردی در خودروهای بازار ایران</span>
        </div>
        <ul className="space-y-2 text-xs leading-6 text-[#9c9ea4]">
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              روشن ماندن چراغ باتری در صفحه کیلومتر هنگام روشن بودن موتور، معمولاً نشانه عدم شارژ صحیح توسط دینام یا آفتامات (رگولاتور ولتاژ) است.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#686a70]" />
            <span>
              شل بودن یا ساییدگی تسمه دینام باعث سر خوردن پولی در دورهای بالا یا هنگام روشن شدن کمپرسور کولر و افت شارژ می‌شود.
            </span>
          </li>
        </ul>
      </div>

      <ForeignPowertrainLab defaultMode="hybrid" />
      <LessonDiagnosticsSection lessonId={activeLessonId} />
    </div>
  );
}