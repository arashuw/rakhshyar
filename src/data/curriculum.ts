export interface CurriculumLesson {
  id: string;
  title: string;
  subtitle: string;
  status: 'ready' | 'upcoming';
}

export interface CurriculumChapter {
  id: string;
  number: string;
  title: string;
  lessons: CurriculumLesson[];
}

export const CURRICULUM: CurriculumChapter[] = [
  {
    id: 'ch-engine',
    number: 'فصل ۱',
    title: 'موتور و احتراق داخلی',
    lessons: [
      {
        id: 'four-stroke-cycle',
        title: 'چرخه چهارزمانه و مقایسه پیشرانه‌ها',
        subtitle: 'مکش، تراکم، احتراق، تخلیه و تفاوت ساختاری موتورها',
        status: 'ready',
      },
      {
        id: 'inline-four',
        title: 'موتور ۴ سیلندر خطی و ترتیب احتراق',
        subtitle: 'تعادل پیستون‌ها، فلایویل و ترتیب ۱-۳-۴-۲',
        status: 'ready',
      },
      {
        id: 'turbocharger',
        title: 'توربوشارژر، اینترکولر و تزریق مستقیم',
        subtitle: 'افزایش فشار هوای ورودی، خنک‌سازی و سیستم GDI',
        status: 'ready',
      },
      {
        id: 'timing-vvt',
        title: 'تایمینگ، تسمه/زنجیر تایم و سیستم VVT',
        subtitle: 'هم‌زمانی میل‌لنگ و میل‌سوپاپ و زمان‌بندی متغیر سوپاپ‌ها',
        status: 'ready',
      },
      
    ],
  },
  {
    id: 'ch-drivetrain',
    number: 'فصل ۲',
    title: 'سیستم انتقال قدرت',
    lessons: [
      {
        id: 'clutch',
        title: 'کلاچ، دیسک و صفحه',
        subtitle: 'نحوه قطع و وصل گشتاور از فلایویل و نیم‌کلاچ',
        status: 'ready',
      },
      {
        id: 'manual-gearbox',
        title: 'گیربکس دستی ۵ سرعته',
        subtitle: 'نسبت دنده‌ها، کشویی و برنجی دنده (سینکرونایزر)',
        status: 'ready',
      },
      {
        id: 'automatic-gearbox',
        title: 'گیربکس اتوماتیک (چرخ‌دنده سیاره‌ای)',
        subtitle: 'مبدل گشتاور و مکانیزم دنده‌های سیاره‌ای چندسرعته',
        status: 'ready',
      },
      {
        id: 'cvt-gearbox',
        title: 'گیربکس CVT (پولی متغیر و تسمه فولادی)',
        subtitle: 'تغییر پیوسته نسبت انتقال و دنده استارت مکانیکی',
        status: 'ready',
      },
      {
        id: 'differential',
        title: 'دیفرانسیل و پلوس‌ها',
        subtitle: 'تفاوت سرعت چرخ‌ها در پیچ و عملکرد هرزگردها',
        status: 'ready',
      },
    ],
  },
  {
    id: 'ch-chassis',
    number: 'فصل ۳',
    title: 'تعلیق، فرمان و ترمز',
    lessons: [
      {
        id: 'macpherson',
        title: 'سیستم تعلیق مک‌فرسون',
        subtitle: 'کمک‌فنر، فنر لول، طبق و سیبک در دست‌انداز',
        status: 'ready',
      },
      {
        id: 'disc-brake-abs',
        title: 'ترمز دیسکی و سیستم ABS',
        subtitle: 'کالیپر هیدرولیک، داغ شدن دیسک و جلوگیری از قفل چرخ',
        status: 'ready',
      },
      {
        id: 'steering-system',
        title: 'فرمان هیدرولیک و فرمان برقی (EPS)',
        subtitle: 'جعبه‌فرمان شانه‌ای، پمپ هیدرولیک و موتور کمکی برقی',
        status: 'ready',
      },
      {
        id: 'brake-booster-handbrake',
        title: 'ترمز دستی، بوستر ترمز و روغن ترمز',
        subtitle: 'تقویت خلأ بوستر، مدار هیدرولیک و قفل مکانیکی ترمز دستی',
        status: 'ready',
      },
        {
        id: 'esp-ebd',
        title: 'سیستم کنترل پایداری (ESP) و توزیع ترمز (EBD)',
        subtitle: 'جلوگیری از انحراف در پیچ و کنترل ترمز هر چرخ به‌صورت مستقل',
        status: 'ready',
      },
    ],
  },
  {
    id: 'ch-electrical',
    number: 'فصل ۴',
    title: 'برق، سنسورها و ECU',
    lessons: [
      {
        id: 'charging-ecu',
        title: 'مدار شارژ، دینام و پیشرانه‌های هیبریدی',
        subtitle: 'تولید ولتاژ، مدیریت توان ECU و بازیابی انرژی (Regen)',
        status: 'ready',
      },
      {
        id: 'ecu-sensors',
        title: 'سنسورهای کلیدی موتور و سیگنال به ECU',
        subtitle: 'سنسور دور موتور (CKP)، مپ (MAP)، دما (ECT) و پاشش انژکتور',
        status: 'ready',
      },
      {
        id: 'cooling-system',
        title: 'سیستم خنک‌کاری، ترموستات و فن رادیاتور',
        subtitle: 'گردش آب، دمای باز شدن ترموستات و فن دور کند/تند',
        status: 'ready',
      },
      {
        id: 'fuel-system',
        title: 'سیستم سوخت‌رسانی و دوگانه‌سوز (بنزین / CNG)',
        subtitle: 'پمپ بنزین، رگلاتور فشار گاز و تفاوت پاشش در سوخت دوم',
        status: 'ready',
      },
    ],
  },
];