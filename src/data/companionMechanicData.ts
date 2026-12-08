export interface MaintenanceTemplate {
  id: string;
  title: string;
  category: 'موتور و روانکار' | 'انتقال قدرت و تسمه' | 'ترمز و جلوبندی' | 'برق و خنک‌کاری';
  intervalKm: number;
  intervalMonths: number;
  warningKm: number;
  standardNote: string;
  relatedLessonId?: string;
}

export type VehicleBrand = 'ایران‌خودرو' | 'سایپا' | 'رنو و پارس‌خودرو' | 'سایر';

export const VEHICLE_BRANDS: VehicleBrand[] = [
  'ایران‌خودرو',
  'سایپا',
  'رنو و پارس‌خودرو',
  'سایر',
];

export interface VehiclePreset {
  id: string;
  brand: VehicleBrand;
  modelName: string;
  powertrainNote: string;
  customIntervals?: Record<string, { intervalKm?: number; intervalMonths?: number; standardNote?: string }>;
}

export interface TripChecklistTemplate {
  id: string;
  title: string;
  group: 'پیش از سفر بین‌شهری' | 'فصلی و دوره‌ای';
  tip: string;
  relatedLessonId?: string;
}

export const VEHICLE_PRESETS: VehiclePreset[] = [
  // --- ایران‌خودرو ---
  {
    id: '206-tip2',
    brand: 'ایران‌خودرو',
    modelName: 'پژو ۲۰۶ تیپ ۲ (TU3)',
    powertrainNote: 'موتور TU3 · حساس به سیستم خنک‌کاری، واشر سرسیلندر و سرویس منظم روغن',
    customIntervals: {
      'engine-oil': { intervalKm: 6000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: '206-tip5',
    brand: 'ایران‌خودرو',
    modelName: 'پژو ۲۰۶ تیپ ۵ (TU5)',
    powertrainNote: 'موتور TU5 تداخلی · حساس به تسمه تایم، ضدیخ و سلامت کویل/شمع',
    customIntervals: {
      'engine-oil': { intervalKm: 6000, intervalMonths: 4 },
      'timing-belt': {
        intervalKm: 60000,
        intervalMonths: 36,
        standardNote: 'در موتور TU5 تداخلی، تعویض به‌موقع تسمه تایم و هرزگردها حیاتی است.',
      },
    },
  },
  {
    id: '207-mt',
    brand: 'ایران‌خودرو',
    modelName: 'پژو ۲۰۷ دستی',
    powertrainNote: 'موتور TU5/TU5P · گیربکس دستی · تمرکز بر تسمه تایم، لنت و شمع',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: '207-at',
    brand: 'ایران‌خودرو',
    modelName: 'پژو ۲۰۷ اتوماتیک',
    powertrainNote: 'موتور TU5/TU5P · گیربکس اتوماتیک · حساس به تعویض به‌موقع روغن گیربکس ATF',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
      'gearbox-oil': {
        intervalKm: 40000,
        intervalMonths: 36,
        standardNote: 'تعویض به‌موقع روغن گیربکس اتوماتیک از تقه زدن و داغ شدن ساعت گیربکس جلوگیری می‌کند.',
      },
    },
  },
  {
    id: 'peugeot-405',
    brand: 'ایران‌خودرو',
    modelName: 'پژو ۴۰۵ (XU7)',
    powertrainNote: 'موتور XU7 · حساس به دمای آب، ضدیخ استاندارد و سلامت فن رادیاتور',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'coolant-antifreeze': { intervalKm: 30000, intervalMonths: 18 },
    },
  },
  {
    id: 'peugeot-pars-xu7',
    brand: 'ایران‌خودرو',
    modelName: 'پژو پارس (XU7 / XU7P)',
    powertrainNote: 'موتور XU7/XU7P · تمرکز بر سیستم خنک‌کاری، جلوبندی و روغن موتور منظم',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'coolant-antifreeze': { intervalKm: 30000, intervalMonths: 18 },
    },
  },
  {
    id: 'peugeot-pars-tu5',
    brand: 'ایران‌خودرو',
    modelName: 'پژو پارس (TU5)',
    powertrainNote: 'موتور TU5 · حساس به تسمه تایم و کیفیت روغن موتور',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'samand-xu7',
    brand: 'ایران‌خودرو',
    modelName: 'سمند LX (XU7)',
    powertrainNote: 'موتور XU7 · حساس به دمای کاری، رادیاتور و جلوبندی',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
    },
  },
  {
    id: 'samand-ef7',
    brand: 'ایران‌خودرو',
    modelName: 'سمند (EF7)',
    powertrainNote: 'موتور EF7 · حساس به کیفیت روغن موتور، تسمه تایم و سیستم خنک‌کاری',
    customIntervals: {
      'engine-oil': { intervalKm: 6000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'soren-plus',
    brand: 'ایران‌خودرو',
    modelName: 'سورن پلاس',
    powertrainNote: 'موتور EF7/XU7P · سرویس منظم روغن، فیلترها و سیستم خنک‌کاری',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'dena-plus',
    brand: 'ایران‌خودرو',
    modelName: 'دنا / دنا پلاس (تنفس طبیعی)',
    powertrainNote: 'موتور EF7 · حساس به تسمه تایم، شمع و روغن موتور استاندارد',
    customIntervals: {
      'engine-oil': { intervalKm: 6000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'dena-plus-turbo',
    brand: 'ایران‌خودرو',
    modelName: 'دنا پلاس توربو',
    powertrainNote: 'موتور EF7-TC · بسیار حساس به بازه کوتاه تعویض روغن، اکتان بنزین و خنک‌کاری توربو',
    customIntervals: {
      'engine-oil': {
        intervalKm: 5000,
        intervalMonths: 3,
        standardNote: 'در موتور توربو تعویض روغن هر ۵ هزار کیلومتر برای سلامت محور توربین حیاتی است.',
      },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
      'spark-plugs': { intervalKm: 20000, intervalMonths: 18 },
    },
  },
  {
    id: 'tara-mt',
    brand: 'ایران‌خودرو',
    modelName: 'تارا دستی',
    powertrainNote: 'موتور TU5P · فرمان برقی EPS · تمرکز بر تسمه تایم و سلامت باتری',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'tara-at',
    brand: 'ایران‌خودرو',
    modelName: 'تارا اتوماتیک',
    powertrainNote: 'موتور TU5P · گیربکس ۶ سرعته AT6 · حساس به روغن گیربکس و تسمه تایم',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
      'gearbox-oil': { intervalKm: 45000, intervalMonths: 36 },
    },
  },
  {
    id: 'rana-plus',
    brand: 'ایران‌خودرو',
    modelName: 'رانا / رانا پلاس',
    powertrainNote: 'موتور TU5/TU5P · حساس به تسمه تایم و سرویس‌های منظم روانکار',
    customIntervals: {
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },

  // --- سایپا ---
  {
    id: 'pride',
    brand: 'سایپا',
    modelName: 'پراید',
    powertrainNote: 'موتور M13 · اقتصادی و پرتردد · توجه ویژه به لنت، کمک‌فنر، تسمه‌ها و جلوبندی',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 55000, intervalMonths: 36 },
    },
  },
  {
    id: 'tiba',
    brand: 'سایپا',
    modelName: 'تیبا',
    powertrainNote: 'موتور M15 · تمرکز بر روغن موتور، تسمه تایم، لنت و کمک‌فنر',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 55000, intervalMonths: 36 },
    },
  },
  {
    id: 'saina',
    brand: 'سایپا',
    modelName: 'ساینا',
    powertrainNote: 'موتور M15 · سرویس دوره‌ای منظم روغن، فیلترها و سیستم ترمز',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 55000, intervalMonths: 36 },
    },
  },
  {
    id: 'quick-mt',
    brand: 'سایپا',
    modelName: 'کوییک دستی',
    powertrainNote: 'موتور M15 · گیربکس دستی · تمرکز بر تسمه تایم، جلوبندی و روغن موتور',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'timing-belt': { intervalKm: 55000, intervalMonths: 36 },
    },
  },
  {
    id: 'quick-cvt',
    brand: 'سایپا',
    modelName: 'کوییک اتوماتیک (CVT)',
    powertrainNote: 'موتور M15 · گیربکس CVT · حساس به تعویض به‌موقع روغن مخصوص CVT',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
      'gearbox-oil': {
        intervalKm: 40000,
        intervalMonths: 36,
        standardNote: 'استفاده از روغن مخصوص گیربکس CVT برای سلامت تسمه فولادی و پولی‌ها ضروری است.',
      },
    },
  },
  {
    id: 'shahin-mt',
    brand: 'سایپا',
    modelName: 'شاهین دستی (توربو)',
    powertrainNote: 'موتور M15-TC توربو · حساس به روغن موتور هر ۵ هزار کیلومتر و کیفیت بنزین',
    customIntervals: {
      'engine-oil': {
        intervalKm: 5000,
        intervalMonths: 3,
        standardNote: 'به‌دلیل وجود توربوشارژر، تعویض روغن در بازه ۵ هزار کیلومتر توصیه می‌شود.',
      },
      'spark-plugs': { intervalKm: 20000, intervalMonths: 18 },
    },
  },
  {
    id: 'shahin-cvt',
    brand: 'سایپا',
    modelName: 'شاهین اتوماتیک (CVT)',
    powertrainNote: 'موتور توربو و گیربکس CVT · حساس به روغن موتور، بنزین باکیفیت و روغن CVT',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 3 },
      'gearbox-oil': {
        intervalKm: 40000,
        intervalMonths: 36,
        standardNote: 'در گیربکس CVT استفاده از روغن مخصوص CVT و بازرسی دوره‌ای آن حیاتی است.',
      },
    },
  },
  {
    id: 'atlas',
    brand: 'سایپا',
    modelName: 'اطلس',
    powertrainNote: 'موتور M15GSI · سرویس منظم روغن، فیلترها و سیستم خنک‌کاری',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
    },
  },
  {
    id: 'sahand',
    brand: 'سایپا',
    modelName: 'سهند',
    powertrainNote: 'موتور M15GSI · سرویس منظم روغن، تسمه تایم و ترمزها',
    customIntervals: {
      'engine-oil': { intervalKm: 5000, intervalMonths: 4 },
    },
  },

  // --- رنو و پارس‌خودرو ---
  {
    id: 'l90',
    brand: 'رنو و پارس‌خودرو',
    modelName: 'تندر ۹۰ (L90)',
    powertrainNote: 'موتور K4M · بسیار بادوام · حساس به تسمه تایم و شمع استاندارد',
    customIntervals: {
      'engine-oil': { intervalKm: 7000, intervalMonths: 6 },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
    },
  },
  {
    id: 'sandero',
    brand: 'رنو و پارس‌خودرو',
    modelName: 'رنو ساندرو',
    powertrainNote: 'موتور K4M · حساس به تسمه تایم و در مدل اتوماتیک تعویض روغن گیربکس',
    customIntervals: {
      'engine-oil': { intervalKm: 7000, intervalMonths: 6 },
      'timing-belt': { intervalKm: 60000, intervalMonths: 36 },
      'gearbox-oil': { intervalKm: 45000, intervalMonths: 36 },
    },
  },

  // --- سایر ---
  {
    id: 'other-car',
    brand: 'سایر',
    modelName: 'سایر خودروها (استاندارد عمومی)',
    powertrainNote: 'بر اساس استانداردهای عمومی نگهداری خودرو تنظیم شده است',
  },
];

export const BASE_MAINTENANCE_TEMPLATES: MaintenanceTemplate[] = [
  {
    id: 'engine-oil',
    title: 'روغن موتور و فیلتر روغن',
    category: 'موتور و روانکار',
    intervalKm: 6000,
    intervalMonths: 4,
    warningKm: 800,
    standardNote: 'در شرایط رانندگی شهری پرترافیک یا گرم، تعویض بین ۵ تا ۷ هزار کیلومتر یا هر ۳ تا ۴ ماه مرسوم است.',
    relatedLessonId: 'four-stroke-cycle',
  },
  {
    id: 'air-cabin-filter',
    title: 'فیلتر هوا و فیلتر کابین',
    category: 'موتور و روانکار',
    intervalKm: 10000,
    intervalMonths: 6,
    warningKm: 1000,
    standardNote: 'گردوغبار جاده‌ها و هوای شهری فیلتر هوا را سریع‌تر می‌گیرد؛ تمیزی آن به تنفس موتور و مصرف سوخت کمک می‌کند.',
    relatedLessonId: 'ecu-sensors',
  },
  {
    id: 'timing-belt',
    title: 'تسمه تایم و هرزگردها',
    category: 'انتقال قدرت و تسمه',
    intervalKm: 60000,
    intervalMonths: 36,
    warningKm: 4000,
    standardNote: 'یکی از حیاتی‌ترین سرویس‌هاست؛ پارگی یا رد کردن دنده آن می‌تواند آسیب سنگینی به موتور بزند.',
    relatedLessonId: 'four-stroke-cycle',
  },
  {
    id: 'front-brake-pads',
    title: 'لنت ترمز جلو و بازرسی دیسک',
    category: 'ترمز و جلوبندی',
    intervalKm: 25000,
    intervalMonths: 18,
    warningKm: 2500,
    standardNote: 'بسته به سبک رانندگی و مسیر (شهر/سرازیری) ممکن است زودتر یا دیرتر تمام شود؛ صدای سوت یا کاهش ضخامت را جدی بگیرید.',
    relatedLessonId: 'disc-brake-abs',
  },
  {
    id: 'gearbox-oil',
    title: 'روغن گیربکس (دستی / اتوماتیک / CVT)',
    category: 'انتقال قدرت و تسمه',
    intervalKm: 45000,
    intervalMonths: 36,
    warningKm: 3000,
    standardNote: 'بررسی سطح و سلامت روغن گیربکس از نرمی تعویض دنده و سلامت پولی‌ها/دنده‌ها محافظت می‌کند.',
    relatedLessonId: 'manual-gearbox',
  },
  {
    id: 'spark-plugs',
    title: 'شمع‌ها و کنترل وایر/کویل',
    category: 'برق و خنک‌کاری',
    intervalKm: 25000,
    intervalMonths: 24,
    warningKm: 2000,
    standardNote: 'جرقه سالم باعث احتراق کامل، شتاب بهتر و کاهش مصرف سوخت (به‌ویژه در خودروهای دوگانه‌سوز و توربو) می‌شود.',
    relatedLessonId: 'inline-four',
  },
  {
    id: 'coolant-antifreeze',
    title: 'ضدیخ و مایع خنک‌کننده رادیاتور',
    category: 'برق و خنک‌کاری',
    intervalKm: 40000,
    intervalMonths: 24,
    warningKm: 3000,
    standardNote: 'استفاده از ضدیخ استاندارد در تمام فصول نقطه جوش را بالا می‌برد و از خوردگی و رسوب جلوگیری می‌کند.',
    relatedLessonId: 'cooling-system',
  },
  {
    id: 'brake-fluid',
    title: 'روغن ترمز (DOT4 / استاندارد خودرو)',
    category: 'ترمز و جلوبندی',
    intervalKm: 40000,
    intervalMonths: 24,
    warningKm: 3000,
    standardNote: 'روغن ترمز به مرور رطوبت جذب می‌کند؛ تعویض دوره‌ای آن از افت نقطه جوش و اسفنجی شدن پدال جلوگیری می‌کند.',
    relatedLessonId: 'brake-booster-handbrake',
  },
  {
    id: 'battery-check',
    title: 'بررسی سلامت باتری و مدار شارژ',
    category: 'برق و خنک‌کاری',
    intervalKm: 20000,
    intervalMonths: 12,
    warningKm: 1500,
    standardNote: 'ولتاژ شارژ دینام و سلامت باتری را پیش از شروع سرما یا گرمای شدید کنترل کنید.',
    relatedLessonId: 'charging-ecu',
  },
];

export function getTemplatesForPreset(presetId: string): MaintenanceTemplate[] {
  const preset = VEHICLE_PRESETS.find((p) => p.id === presetId);
  return BASE_MAINTENANCE_TEMPLATES.map((tpl) => {
    const override = preset?.customIntervals?.[tpl.id];
    if (!override) return tpl;
    return {
      ...tpl,
      intervalKm: override.intervalKm ?? tpl.intervalKm,
      intervalMonths: override.intervalMonths ?? tpl.intervalMonths,
      standardNote: override.standardNote ?? tpl.standardNote,
    };
  });
}

export const TRIP_CHECKLIST_TEMPLATES: TripChecklistTemplate[] = [
  {
    id: 'chk-oil-level',
    title: 'کنترل سطح و کیفیت روغن موتور',
    group: 'پیش از سفر بین‌شهری',
    tip: 'در سطح صاف و پس از توقف چند دقیقه‌ای موتور با گیج بررسی شود.',
    relatedLessonId: 'four-stroke-cycle',
  },
  {
    id: 'chk-coolant-level',
    title: 'بررسی سطح آب/ضدیخ رادیاتور و منبع انبساط',
    group: 'پیش از سفر بین‌شهری',
    tip: 'در موتور سرد بررسی شود و از سلامت شیلنگ‌ها و روشن شدن فن اطمینان حاصل شود.',
    relatedLessonId: 'cooling-system',
  },
  {
    id: 'chk-brake-fluid-pads',
    title: 'کنترل روغن ترمز، لنت‌ها و سلامت پدال',
    group: 'پیش از سفر بین‌شهری',
    tip: 'پیش از مسیرهای کوهستانی یا بین‌شهری، وضعیت ترمزها و زاپاس را چک کنید.',
    relatedLessonId: 'disc-brake-abs',
  },
  {
    id: 'chk-tires-spare',
    title: 'تنظیم باد لاستیک‌ها (شامل زاپاس) و بررسی آج',
    group: 'پیش از سفر بین‌شهری',
    tip: 'باد لاستیک را در حالت سرد و مطابق برچسب درب خودرو تنظیم کنید.',
    relatedLessonId: 'macpherson',
  },
  {
    id: 'chk-fuel-cng',
    title: 'تکمیل سوخت و بررسی وضعیت مدار بنزین/CNG',
    group: 'پیش از سفر بین‌شهری',
    tip: 'در خودروهای دوگانه‌سوز، برای سلامت پمپ بنزین باک بنزین را خیلی خالی نگذارید.',
    relatedLessonId: 'fuel-system',
  },
  {
    id: 'chk-seasonal-antifreeze',
    title: 'تنظیم نسبت ضدیخ و شیشه‌شور برای فصل',
    group: 'فصلی و دوره‌ای',
    tip: 'پیش از افت دما در پاییز و زمستان یا گرمای شدید تابستان بازبینی شود.',
    relatedLessonId: 'cooling-system',
  },
  {
    id: 'chk-battery-lights',
    title: 'تست ولتاژ شارژ دینام، باتری و چراغ‌ها',
    group: 'فصلی و دوره‌ای',
    tip: 'در مسیرهای شبانه یا هوای سرد، سلامت باتری و مدار شارژ اهمیت بیشتری دارد.',
    relatedLessonId: 'charging-ecu',
  },
];