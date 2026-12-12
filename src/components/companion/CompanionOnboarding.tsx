import { useMemo, useState } from 'react';
import {
  Car,
  Smartphone,
  ArrowLeft,
  ShieldCheck,
  BellRing,
  AlertOctagon,
  CheckCircle2,
  User,
  CarFront,
  Compass,
} from 'lucide-react';
import {
  VEHICLE_BRANDS,
  VEHICLE_PRESETS,
  type VehicleBrand,
} from '../../data/companionMechanicData';
import {
  useCompanionStore,
  type CompanionAuthUser,
} from '../../store/useCompanionStore';
import { pullStateFromBackend } from '../../lib/rakhshStorage';
import { toPersianDigits } from '../../utils/persianFormat';

type OnboardingStep = 'auth' | 'otp' | 'profile' | 'has-car' | 'vehicle';

const USAGE_RATES = [
  { value: 1000, label: 'کم‌کار', sub: '۱,۰۰۰ کیلومتر/ماه' },
  { value: 2000, label: 'معمولی', sub: '۲,۰۰۰ کیلومتر/ماه' },
  { value: 3500, label: 'پرکار', sub: '۳,۵۰۰ کیلومتر/ماه' },
];

function normalizeDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#EA4335"
        d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.19 14.97 0 12 0 7.31 0 3.25 2.69 1.25 6.61l3.66 2.84C5.78 6.86 8.63 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.95 3.71-8.7z"
      />
      <path
        fill="#FBBC05"
        d="M4.91 14.55c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L1.25 7.53C.45 9.13 0 10.91 0 12.46s.45 3.33 1.25 4.93l3.66-2.84z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.08.72-2.45 1.16-4.22 1.16-3.37 0-6.22-1.86-7.09-4.45l-3.66 2.84C3.25 21.31 7.31 24 12 24z"
      />
    </svg>
  );
}

export function CompanionOnboarding() {
  const completeOnboarding = useCompanionStore((s) => s.completeOnboarding);
  const pullFromBackend = useCompanionStore((s) => s.pullFromBackend);

  const [step, setStep] = useState<OnboardingStep>('auth');
  const [pendingUser, setPendingUser] = useState<CompanionAuthUser | null>(null);
  const [isCheckingUser, setIsCheckingUser] = useState(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [profileError, setProfileError] = useState('');

  const [selectedBrand, setSelectedBrand] = useState<VehicleBrand>('ایران‌خودرو');
  const [presetId, setPresetId] = useState(VEHICLE_PRESETS[0].id);
  const [nickname, setNickname] = useState('');
  const [yearLabel, setYearLabel] = useState('۱۴۰۲');
  const [currentKm, setCurrentKm] = useState('50000');
  const [monthlyKmEstimate, setMonthlyKmEstimate] = useState<number>(2000);

  const brandModels = useMemo(
    () => VEHICLE_PRESETS.filter((p) => p.brand === selectedBrand),
    [selectedBrand]
  );

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeDigits(phoneInput);
    if (!/^09\d{9}$/.test(cleaned)) {
      setPhoneError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }
    setPhoneError('');
    setOtpInput('');
    setOtpError('');
    setStep('otp');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = normalizeDigits(otpInput);
    if (cleanedOtp.length < 4) {
      setOtpError('کد تایید ۴ رقمی را وارد کنید (کد آزمایشی: ۱۲۳۴).');
      return;
    }

    const cleanPhone = normalizeDigits(phoneInput);
    const baseUser: CompanionAuthUser = {
      method: 'phone',
      identifier: cleanPhone,
      displayName: toPersianDigits(cleanPhone),
    };

    setIsCheckingUser(true);
    try {
      const remoteState = await pullStateFromBackend(cleanPhone);
      const existingName = remoteState?.user?.full_name?.trim();
      const hasExistingVehicles = (remoteState?.vehicles?.length ?? 0) > 0;

      if (existingName && existingName !== 'کاربر رخش‌یار') {
        const parts = existingName.split(/\s+/);
        const fName = parts[0] || existingName;
        const lName = parts.slice(1).join(' ');
        const hydratedUser: CompanionAuthUser = {
          ...baseUser,
          firstName: fName,
          lastName: lName,
          displayName: existingName,
        };
        setPendingUser(hydratedUser);
        void pullFromBackend(cleanPhone);

        if (hasExistingVehicles) {
          completeOnboarding({
            authUser: hydratedUser,
            hasCar: true,
          });
          return;
        }

        setStep('has-car');
        return;
      }
    } finally {
      setIsCheckingUser(false);
    }

    setPendingUser(baseUser);
    setStep('profile');
  };

  const handleGoogleLogin = () => {
    setPendingUser({
      method: 'google',
      identifier: 'google-account',
      displayName: 'حساب گوگل',
    });
    setStep('profile');
  };

  const handleGuestContinue = () => {
    setPendingUser({
      method: 'guest',
      identifier: 'local-guest',
      displayName: 'کاربر مهمان',
    });
    setStep('has-car');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;

    const fName = firstName.trim();
    const lName = lastName.trim();
    const parsedAge = Number(normalizeDigits(ageInput));

    if (!fName || !lName) {
      setProfileError('لطفاً نام و نام خانوادگی خود را وارد کنید.');
      return;
    }
    if (!parsedAge || parsedAge < 15 || parsedAge > 100) {
      setProfileError('لطفاً سن معتبر (بین ۱۵ تا ۱۰۰ سال) وارد کنید.');
      return;
    }

    setProfileError('');
    const fullName = `${fName} ${lName}`;
    const nextUser: CompanionAuthUser = {
      ...pendingUser,
      firstName: fName,
      lastName: lName,
      age: parsedAge,
      displayName: fullName,
    };
    setPendingUser(nextUser);
    if (nextUser.method !== 'guest' && nextUser.identifier) {
      void pullFromBackend(nextUser.identifier);
    }
    setStep('has-car');
  };

  const handleNoCar = () => {
    if (!pendingUser) return;
    completeOnboarding({
      authUser: pendingUser,
      hasCar: false,
    });
    if (pendingUser.method !== 'guest' && pendingUser.identifier) {
      void pullFromBackend(pendingUser.identifier);
    }
  };

  const handleFinishWithVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;
    completeOnboarding({
      authUser: pendingUser,
      hasCar: true,
      vehicle: {
        nickname,
        presetId,
        yearLabel,
        currentKm: Number(normalizeDigits(currentKm)) || 0,
        monthlyKmEstimate,
      },
    });
    if (pendingUser.method !== 'guest' && pendingUser.identifier) {
      void pullFromBackend(pendingUser.identifier);
    }
  };

  const handleFinishWithSample = () => {
    if (!pendingUser) return;
    completeOnboarding({
      authUser: pendingUser,
      hasCar: true,
      useSampleVehicle: true,
    });
  };

  return (
    <div
      dir="rtl"
      className="mx-auto flex min-h-full max-w-md flex-col justify-center p-4 py-8 text-[#ececee]"
    >
      {/* مرحله ۱: صفحه خوش‌آمدگویی و ورود */}
      {step === 'auth' && (
        <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="space-y-2.5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d97724]/30 bg-[#d97724]/15 text-[#f59e0b]">
              <Car size={24} />
            </div>
            <h1 className="text-base font-medium text-[#ececee] sm:text-lg">
              به همراه ماشین خوش آمدید
            </h1>
            <p className="text-xs leading-6 text-[#9c9ea4]">
              پرونده دیجیتال خودروی شما؛ برای یادآوری سرویس‌های دوره‌ای، مدیریت بیمه و راهنمای
              فوری پشت آمپر.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/[0.06] bg-[#121314] p-2.5 text-center">
            <div className="space-y-1">
              <BellRing size={15} className="mx-auto text-[#f59e0b]" />
              <div className="text-[10px] text-[#ececee]">یادآور سرویس و بیمه</div>
            </div>
            <div className="space-y-1">
              <AlertOctagon size={15} className="mx-auto text-red-400" />
              <div className="text-[10px] text-[#ececee]">راهنمای پشت آمپر</div>
            </div>
            <div className="space-y-1">
              <ShieldCheck size={15} className="mx-auto text-emerald-400" />
              <div className="text-[10px] text-[#ececee]">کارت سلامت خودرو</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-[#202225] py-2.5 text-xs font-medium text-[#ececee] transition-colors hover:border-white/25 hover:bg-[#272a2e]"
          >
            <GoogleIcon />
            <span>ادامه با حساب گوگل</span>
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[#686a70]">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span>یا ورود با شماره موبایل</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <form onSubmit={handleSendOtp} className="space-y-2.5">
            <div className="relative">
              <Smartphone
                size={15}
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#686a70]"
              />
              <input
                type="tel"
                dir="ltr"
                placeholder="0912 345 6789"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  if (phoneError) setPhoneError('');
                }}
                className="w-full rounded-xl border border-white/10 bg-[#121314] py-2.5 pr-9 pl-3 text-left text-xs tracking-wider text-[#ececee] outline-none focus:border-[#d97724]"
              />
            </div>

            {phoneError && <div className="text-[11px] text-red-400">{phoneError}</div>}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#c2661c]"
            >
              <span>دریافت کد تایید</span>
              <ArrowLeft size={14} />
            </button>
          </form>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleGuestContinue}
              className="text-[11px] text-[#9c9ea4] underline-offset-4 hover:text-[#ececee] hover:underline"
            >
              ادامه بدون ثبت‌نام (ذخیره روی حافظه گوشی)
            </button>
          </div>
        </div>
      )}

      {/* مرحله ۱.۵: تایید کد پیامکی */}
      {step === 'otp' && (
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-[#ececee]">کد تایید را وارد کنید</h2>
            <p className="text-xs text-[#9c9ea4]">
              کد ۴ رقمی به شماره{' '}
              <strong dir="ltr" className="text-[#ececee]">
                {toPersianDigits(normalizeDigits(phoneInput))}
              </strong>{' '}
              ارسال شد.
            </p>
          </div>

          <div className="rounded-lg border border-[#38bdf8]/30 bg-[#38bdf8]/10 px-3 py-2 text-[11px] text-[#38bdf8]">
            حالت پیش‌نمایش: کد آزمایشی <strong>۱۲۳۴</strong> را وارد کنید.
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={4}
              placeholder="• • • •"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value);
                if (otpError) setOtpError('');
              }}
              className="w-full rounded-xl border border-white/10 bg-[#121314] py-2.5 text-center text-base font-medium tracking-[0.6em] text-[#ececee] outline-none focus:border-[#d97724]"
            />

            {otpError && <div className="text-[11px] text-red-400">{otpError}</div>}

            <button
              type="submit"
              disabled={isCheckingUser}
              className="w-full rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white hover:bg-[#c2661c] disabled:opacity-60"
            >
              {isCheckingUser ? 'در حال بررسی حساب...' : 'تایید و ادامه'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setStep('auth')}
            className="w-full text-center text-[11px] text-[#9c9ea4] hover:text-[#ececee]"
          >
            ویرایش شماره موبایل
          </button>
        </div>
      )}

      {/* مرحله ۲: دریافت نام، نام خانوادگی و سن */}
      {step === 'profile' && (
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d97724]/15 text-[#f59e0b]">
              <User size={18} />
            </div>
            <div>
              <h2 className="text-sm font-medium text-[#ececee]">اطلاعات فردی شما</h2>
              <p className="text-[11px] text-[#9c9ea4]">
                برای شخصی‌سازی حساب کاربری، مشخصات زیر را وارد کنید
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[11px] text-[#9c9ea4]">نام</label>
                <input
                  type="text"
                  placeholder="مثلاً آرش"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (profileError) setProfileError('');
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-[#9c9ea4]">نام خانوادگی</label>
                <input
                  type="text"
                  placeholder="مثلاً افشار"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (profileError) setProfileError('');
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-[#9c9ea4]">سن (سال)</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="مثلاً ۲۴"
                value={ageInput}
                onChange={(e) => {
                  setAgeInput(e.target.value);
                  if (profileError) setProfileError('');
                }}
                className="w-full rounded-xl border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
              />
            </div>

            {profileError && <div className="text-[11px] text-red-400">{profileError}</div>}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#c2661c]"
            >
              <span>ادامه</span>
              <ArrowLeft size={14} />
            </button>
          </form>
        </div>
      )}

      {/* مرحله ۳: پرسش درباره داشتن یا نداشتن خودرو */}
      {step === 'has-car' && (
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="space-y-1.5 text-center">
            <h2 className="text-sm font-medium text-[#ececee] sm:text-base">
              {pendingUser?.firstName
                ? `${pendingUser.firstName} عزیز، آیا در حال حاضر خودرو دارید؟`
                : 'آیا در حال حاضر خودرو دارید؟'}
            </h2>
            <p className="text-xs leading-6 text-[#9c9ea4]">
              حتی اگر خودرو ندارید، می‌توانید از راهنمای فوری چراغ‌های پشت آمپر و چک‌لیست سفر
              استفاده کنید.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => setStep('vehicle')}
              className="flex w-full items-center gap-3 rounded-xl border border-[#d97724]/50 bg-[#d97724]/15 p-3.5 text-right transition-colors hover:bg-[#d97724]/25"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d97724] text-white">
                <CarFront size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#ececee]">بله، خودرو دارم</div>
                <div className="mt-0.5 text-[11px] text-[#9c9ea4]">
                  ثبت مدل و کیلومتر برای یادآور سرویس‌ها و بیمه
                </div>
              </div>
              <ArrowLeft size={15} className="shrink-0 text-[#f59e0b]" />
            </button>

            <button
              type="button"
              onClick={handleNoCar}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#121314] p-3.5 text-right transition-colors hover:border-white/25 hover:bg-[#202225]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#202225] text-[#38bdf8]">
                <Compass size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-[#ececee]">خیر، فعلاً خودرو ندارم</div>
                <div className="mt-0.5 text-[11px] text-[#9c9ea4]">
                  ورود مستقیم به راهنمای چراغ‌های پشت آمپر و آموزش
                </div>
              </div>
              <ArrowLeft size={15} className="shrink-0 text-[#9c9ea4]" />
            </button>
          </div>
        </div>
      )}

      {/* مرحله ۴: ثبت سریع خودروی کاربر */}
      {step === 'vehicle' && (
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
            <div>
              <h2 className="text-sm font-medium text-[#ececee]">مشخصات خودروی شما</h2>
              <p className="text-[11px] text-[#9c9ea4]">
                برنامه سرویس‌ها بر اساس مدل موتور و میزان کارکرد تنظیم می‌شود
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep('has-car')}
              className="text-[11px] text-[#9c9ea4] hover:text-[#ececee]"
            >
              بازگشت
            </button>
          </div>

          <form onSubmit={handleFinishWithVehicle} className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#9c9ea4]">۱. خودروساز</label>
              <div className="flex flex-wrap gap-1.5">
                {VEHICLE_BRANDS.map((brand) => {
                  const active = selectedBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => {
                        setSelectedBrand(brand);
                        const firstModel = VEHICLE_PRESETS.find((p) => p.brand === brand);
                        if (firstModel) setPresetId(firstModel.id);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                          : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4] hover:text-[#ececee]'
                      }`}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#9c9ea4]">۲. مدل خودرو</label>
              <div className="grid max-h-32 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {brandModels.map((model) => {
                  const isSelected = presetId === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setPresetId(model.id)}
                      className={`rounded-lg border p-2 text-right transition-colors ${
                        isSelected
                          ? 'border-[#d97724] bg-[#202225] text-[#ececee]'
                          : 'border-white/[0.06] bg-[#121314] text-[#9c9ea4] hover:border-white/15 hover:text-[#ececee]'
                      }`}
                    >
                      <div className="text-xs font-medium">{model.modelName}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#9c9ea4]">
                ۳. میانگین رانندگی ماهانه (برای یادآور ماهانه)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {USAGE_RATES.map((rate) => {
                  const active = monthlyKmEstimate === rate.value;
                  return (
                    <button
                      key={rate.value}
                      type="button"
                      onClick={() => setMonthlyKmEstimate(rate.value)}
                      className={`rounded-lg border p-2 text-center transition-colors ${
                        active
                          ? 'border-[#d97724] bg-[#d97724]/15 text-[#ececee]'
                          : 'border-white/[0.08] bg-[#121314] text-[#9c9ea4] hover:text-[#ececee]'
                      }`}
                    >
                      <div className="text-xs font-medium">{rate.label}</div>
                      <div className="mt-0.5 text-[9px] opacity-80">{rate.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="نام دلخواه (مثلاً ماشین من)"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
              />
              <input
                type="text"
                placeholder="سال ساخت (۱۴۰۲)"
                value={yearLabel}
                onChange={(e) => setYearLabel(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
              />
              <input
                type="number"
                placeholder="کیلومتر فعلی"
                value={currentKm}
                onChange={(e) => setCurrentKm(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#c2661c]"
            >
              <CheckCircle2 size={15} />
              <span>ثبت خودرو و ورود به برنامه</span>
            </button>
          </form>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={handleFinishWithSample}
              className="text-[11px] text-[#9c9ea4] underline-offset-4 hover:text-[#ececee] hover:underline"
            >
              فعلاً با خودروی نمونه وارد شو
            </button>
          </div>
        </div>
      )}
    </div>
  );
}