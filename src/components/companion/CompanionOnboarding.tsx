import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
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
import {
  clearAccessToken,
  getAuthHeaders,
  pullStateFromBackend,
  setAccessToken,
} from '../../lib/rakhshStorage';
import { toPersianDigits } from '../../utils/persianFormat';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          prompt: (
            momentListener?: (notification: {
              isNotDisplayed: () => boolean;
              isSkippedMoment: () => boolean;
            }) => void
          ) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'continue_with' | 'signin_with' | 'signup_with';
            }
          ) => void;
        };
      };
    };
  }
}

type OnboardingStep = 'auth' | 'otp' | 'profile' | 'has-car' | 'vehicle';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ||
  'http://127.0.0.1:8000';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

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

const OTP_COOLDOWN_STORAGE_KEY = 'rakhshnic_otp_cooldowns';

function loadSavedCooldowns(): Record<string, number> {
  try {
    const raw = localStorage.getItem(OTP_COOLDOWN_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    const active: Record<string, number> = {};
    for (const [phone, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && ts > now) active[phone] = ts;
    }
    return active;
  } catch {
    return {};
  }
}

function extractRetrySeconds(detail?: string, retryAfterHeader?: string | null): number {
  const fromHeader = Number(retryAfterHeader);
  if (Number.isFinite(fromHeader) && fromHeader > 0) return Math.ceil(fromHeader);
  if (detail) {
    const latin = detail
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const match = latin.match(/(\d+)/);
    if (match) {
      const secs = Number(match[1]);
      if (secs > 0 && secs <= 3600) return secs;
    }
  }
  return 60;
}

export function CompanionOnboarding() {
  const completeOnboarding = useCompanionStore((s) => s.completeOnboarding);
  const pullFromBackend = useCompanionStore((s) => s.pullFromBackend);

  const [step, setStep] = useState<OnboardingStep>('auth');
  const [pendingUser, setPendingUser] = useState<CompanionAuthUser | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isCheckingUser, setIsCheckingUser] = useState(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const [cooldownMap, setCooldownMap] = useState<Record<string, number>>(() =>
    loadSavedCooldowns()
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const otpSendingRef = useRef(false);

  const cleanedPhone = normalizeDigits(phoneInput);
  const cooldownRemaining = Math.max(
    0,
    Math.ceil(((cooldownMap[cleanedPhone] ?? 0) - nowMs) / 1000)
  );
  const hasActiveCooldown = Object.values(cooldownMap).some((ts) => ts > nowMs);

  const setPhoneCooldown = (phone: string, seconds: number) => {
    const now = Date.now();
    setNowMs(now);
    setCooldownMap((prev) => {
      const next = { ...prev, [phone]: now + seconds * 1000 };
      try {
        localStorage.setItem(OTP_COOLDOWN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!hasActiveCooldown) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveCooldown]);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [profileError, setProfileError] = useState('');

  const [selectedBrand, setSelectedBrand] = useState<VehicleBrand>('ایران‌خودرو');
  const [presetId, setPresetId] = useState(VEHICLE_PRESETS[0].id);
  const [customModelName, setCustomModelName] = useState('');
  const [nickname, setNickname] = useState('');
  const [yearLabel, setYearLabel] = useState('۱۴۰۲');
  const [currentKm, setCurrentKm] = useState('50000');
  const [monthlyKmEstimate, setMonthlyKmEstimate] = useState<number>(2000);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleInitializedRef = useRef(false);

  const brandModels = useMemo(
    () => VEHICLE_PRESETS.filter((p) => p.brand === selectedBrand),
    [selectedBrand]
  );

  const handleGoogleCredential = async (credential: string) => {
    setPhoneError('');
    setIsCheckingUser(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.user?.id || !data?.access_token) {
        setPhoneError(data?.detail || 'ورود با حساب گوگل ناموفق بود.');
        return;
      }

      setAccessToken(String(data.access_token));

      const googleUserId: string = data.user.id;
      const googleEmail: string | undefined = data.user.email || undefined;

      const remoteState = await pullStateFromBackend(googleUserId, API_BASE_URL);
      const rawName: string = (
        remoteState?.user?.full_name ||
        data.user.full_name ||
        ''
      ).trim();

      const hasValidName = Boolean(rawName && rawName !== 'کاربر رخش‌نیک');
      const hasExistingVehicles = (remoteState?.vehicles?.length ?? 0) > 0;

      const parts = hasValidName ? rawName.split(/\s+/) : [];
      const fName = parts[0] || '';
      const lName = parts.slice(1).join(' ');

      setFirstName(fName);
      setLastName(lName);
      setProfileError('');

      const baseUser: CompanionAuthUser = {
        method: 'google',
        identifier: googleUserId,
        email: googleEmail,
        firstName: fName || undefined,
        lastName: lName || undefined,
        displayName: hasValidName ? rawName : googleEmail || 'کاربر گوگل',
      };

      setPendingUser(baseUser);
      void pullFromBackend(googleUserId);

      if (hasValidName && hasExistingVehicles) {
        completeOnboarding({
          authUser: baseUser,
          hasCar: true,
          skipVehicleCreation: true,
        });
        return;
      }

      if (hasValidName) {
        setStep('has-car');
        return;
      }

      setStep('profile');
    } catch {
      setPhoneError('ارتباط با سرور بک‌اند برقرار نشد.');
    } finally {
      setIsCheckingUser(false);
    }
  };

  // مقداردهی اولیه ورود بومی گوگل در اندروید
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !GOOGLE_CLIENT_ID) return;
    void SocialLogin.initialize({
      google: {
        webClientId: GOOGLE_CLIENT_ID,
      },
    });
  }, []);

  // مقداردهی ورود گوگل در نسخه وب
  useEffect(() => {
    if (step !== 'auth' || !GOOGLE_CLIENT_ID || Capacitor.isNativePlatform()) return;

    const initGoogle = () => {
      if (!window.google || !googleBtnRef.current) return;
      if (!googleInitializedRef.current) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              void handleGoogleCredential(response.credential);
            }
          },
        });
        googleInitializedRef.current = true;
      }
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        text: 'continue_with',
        width: 320,
      });
    };

    if (window.google) {
      initGoogle();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);
  }, [step]);

  const handleGoogleClick = async () => {
    setPhoneError('');
    if (!GOOGLE_CLIENT_ID) {
      setPhoneError('VITE_GOOGLE_CLIENT_ID در فایل محیطی تنظیم نشده است.');
      return;
    }

    // ورود بومی روی اپلیکیشن اندروید (بدون مرورگر و صفحه سفید)
    if (Capacitor.isNativePlatform()) {
      try {
        setIsCheckingUser(true);
        const res = await SocialLogin.login({
          provider: 'google',
          options: {},
        });
        const idToken = (res.result as { idToken?: string })?.idToken;
        if (idToken) {
          await handleGoogleCredential(idToken);
        } else {
          setPhoneError('توکن تایید گوگل دریافت نشد.');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        setPhoneError(`خطای گوگل: ${msg}`);
      } finally {
        setIsCheckingUser(false);
      }
      return;
    }

    // منطق قبلی برای نسخه وب
    if (!window.google?.accounts?.id) {
      setPhoneError('سرویس ورود گوگل هنوز لود نشده است، لحظه‌ای صبر کنید.');
      return;
    }

    const fallbackBtn = googleBtnRef.current?.querySelector(
      'div[role="button"]'
    ) as HTMLElement | null;

    if (fallbackBtn) {
      fallbackBtn.click();
      return;
    }

    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        const btn = googleBtnRef.current?.querySelector(
          'div[role="button"]'
        ) as HTMLElement | null;
        btn?.click();
      }
    });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpSendingRef.current) return;

    const cleaned = normalizeDigits(phoneInput);
    if (!/^09\d{9}$/.test(cleaned)) {
      setPhoneError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }

    const remainingMs = (cooldownMap[cleaned] ?? 0) - Date.now();
    if (remainingMs > 0) {
      setPhoneError(
        `لطفاً ${toPersianDigits(String(Math.ceil(remainingMs / 1000)))} ثانیه دیگر دوباره تلاش کنید.`
      );
      return;
    }

    setPhoneError('');
    setOtpInput('');
    setOtpError('');
    otpSendingRef.current = true;
    setIsSendingOtp(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: cleaned }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 429) {
          const waitSeconds = extractRetrySeconds(
            data?.detail,
            res.headers.get('Retry-After')
          );
          setPhoneCooldown(cleaned, waitSeconds);
        }
        setPhoneError(data?.detail || 'ارسال کد تایید با خطا مواجه شد.');
        return;
      }
      setPhoneCooldown(cleaned, 60);
      setStep('otp');
    } catch {
      setPhoneError('ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید و دوباره بزنید.');
    } finally {
      otpSendingRef.current = false;
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = normalizeDigits(otpInput);
    if (cleanedOtp.length !== 6) {
      setOtpError('کد تایید ۶ رقمی را وارد کنید.');
      return;
    }

    const cleanPhone = normalizeDigits(phoneInput);
    setOtpError('');
    setIsCheckingUser(true);

    try {
      const verifyRes = await fetch(`${API_BASE_URL}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: cleanPhone, code: cleanedOtp }),
      });
      const verifyData = await verifyRes.json().catch(() => null);
      if (!verifyRes.ok || !verifyData?.verified || !verifyData?.access_token) {
        setOtpError(verifyData?.detail || 'کد تایید معتبر نیست.');
        return;
      }

      setAccessToken(String(verifyData.access_token));

      const baseUser: CompanionAuthUser = {
        method: 'phone',
        identifier: cleanPhone,
        displayName: toPersianDigits(cleanPhone),
      };

      const remoteState = await pullStateFromBackend(cleanPhone, API_BASE_URL);
      const existingName = remoteState?.user?.full_name?.trim();
      const hasExistingVehicles = (remoteState?.vehicles?.length ?? 0) > 0;

      if (existingName && existingName !== 'کاربر رخش‌نیک') {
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
            skipVehicleCreation: true,
          });
          return;
        }

        setStep('has-car');
        return;
      }

      setPendingUser(baseUser);
      setStep('profile');
    } catch {
      setOtpError('ارتباط با سرور برقرار نشد. مجدداً تلاش کنید.');
    } finally {
      setIsCheckingUser(false);
    }
  };

  const handleGuestContinue = () => {
    clearAccessToken();
    setPendingUser({
      method: 'guest',
      identifier: 'local-guest',
      displayName: 'کاربر مهمان',
    });
    setStep('has-car');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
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
      const derivedEmail = nextUser.identifier.startsWith('google:')
        ? nextUser.identifier.slice('google:'.length)
        : nextUser.email || null;

      try {
        const profileRes = await fetch(`${API_BASE_URL}/users/profile`, {
          method: 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            id: nextUser.identifier,
            full_name: fullName,
            email: derivedEmail,
          }),
        });
        if (profileRes.status === 401) {
          clearAccessToken();
          setProfileError('نشست کاربری منقضی شده است. لطفاً دوباره وارد شوید.');
          return;
        }
      } catch {
        // در صورت خطای شبکه، اطلاعات محلی حفظ می‌شود
      }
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

    const isOtherCar = selectedBrand === 'سایر' || presetId === 'other-car';
    const trimmedCustom = customModelName.trim();
    if (isOtherCar && !trimmedCustom) return;

    const effectiveNickname = isOtherCar
      ? nickname.trim() || trimmedCustom
      : nickname.trim();

    completeOnboarding({
      authUser: pendingUser,
      hasCar: true,
      vehicle: {
        nickname: effectiveNickname,
        presetId: isOtherCar ? 'other-car' : presetId,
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
      {step === 'auth' && (
        <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="space-y-2.5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d97724]/30 bg-[#d97724]/15 text-[#f59e0b]">
              <Car size={24} />
            </div>
            <h1 className="text-base font-medium text-[#ececee] sm:text-lg">
              به رخش‌نیک خوش آمدید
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

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isCheckingUser}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.12] bg-[#121314] px-4 py-2.5 text-xs font-medium text-[#ececee] transition-all hover:border-[#d97724]/60 hover:bg-[#1e2024] active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>
                {isCheckingUser ? 'در حال تایید حساب گوگل...' : 'ورود سریع با حساب گوگل'}
              </span>
            </button>

            <div ref={googleBtnRef} className="hidden" aria-hidden="true" />

            {!GOOGLE_CLIENT_ID && (
              <div className="text-center text-[11px] text-amber-400">
                VITE_GOOGLE_CLIENT_ID در فایل محیطی تنظیم نشده است.
              </div>
            )}
          </div>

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
              disabled={isSendingOtp || cooldownRemaining > 0}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#c2661c] disabled:opacity-60"
            >
              <span>
                {isSendingOtp
                  ? 'در حال ارسال کد...'
                  : cooldownRemaining > 0
                    ? `ارسال مجدد تا ${toPersianDigits(String(cooldownRemaining))} ثانیه دیگر`
                    : 'دریافت کد تایید'}
              </span>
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

      {step === 'otp' && (
        <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#18191b] p-5 shadow-xl">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-[#ececee]">کد تایید را وارد کنید</h2>
            <p className="text-xs text-[#9c9ea4]">
              کد ۶ رقمی تایید به شماره{' '}
              <strong dir="ltr" className="text-[#ececee]">
                {toPersianDigits(normalizeDigits(phoneInput))}
              </strong>{' '}
              ارسال شد.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              placeholder="• • • • • •"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value);
                if (otpError) setOtpError('');
              }}
              className="w-full rounded-xl border border-white/10 bg-[#121314] py-2.5 text-center text-base font-medium tracking-[0.45em] text-[#ececee] outline-none focus:border-[#d97724]"
            />

            {otpError && <div className="text-[11px] text-red-400">{otpError}</div>}

            <button
              type="submit"
              disabled={isCheckingUser}
              className="w-full rounded-xl bg-[#d97724] py-2.5 text-xs font-medium text-white hover:bg-[#c2661c] disabled:opacity-60"
            >
              {isCheckingUser ? 'در حال بررسی کد و حساب...' : 'تایید و ادامه'}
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
                  placeholder="مثلاً رضا"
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
                  placeholder="مثلا رحمانی"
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
                        setCustomModelName('');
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
              <label className="text-[11px] font-medium text-[#9c9ea4]">
                {selectedBrand === 'سایر'
                  ? '۲. نام خودروی خود را وارد کنید'
                  : '۲. مدل خودرو'}
              </label>

              {selectedBrand === 'سایر' ? (
                <input
                  type="text"
                  required
                  placeholder="مثلاً: مزدا ۳، جک S5، تیگو ۷..."
                  value={customModelName}
                  onChange={(e) => setCustomModelName(e.target.value)}
                  className="w-full rounded-lg border border-[#d97724]/50 bg-[#121314] px-3 py-2 text-xs text-[#ececee] outline-none focus:border-[#d97724]"
                />
              ) : (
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
              )}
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