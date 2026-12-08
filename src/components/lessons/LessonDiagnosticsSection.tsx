import { useRef, useState } from 'react';
import { Wrench, Volume2, Play, Square, CheckCircle2 } from 'lucide-react';
import { DIAGNOSTICS_AND_SOUNDS, type SoundBankItem } from '../../data/diagnosticsAndSounds';
import type { LessonId } from '../../store/useSimulationStore';

interface LessonDiagnosticsSectionProps {
  lessonId: LessonId;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playSyntheticSound(soundId: string, onEnded: () => void) {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    onEnded();
    return null;
  }

  const ctx = new AudioCtx();
  const now = ctx.currentTime;
  const duration = 3.1;

  const finish = () => {
    setTimeout(() => {
      ctx.close().catch(() => {});
      onEnded();
    }, Math.round(duration * 1000) + 120);
  };

  switch (soundId) {
    // ۱. تیک‌تیک ظریف و سریع سوپاپ سرسیلندر
    case 'valve-tick-4stroke': {
      for (let i = 0; i < 24; i++) {
        const t = now + i * 0.125;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2100, t);
        osc.frequency.exponentialRampToValueAtTime(950, t + 0.03);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.04);
      }
      finish();
      return ctx;
    }

    // ۲. کوبش بم و سنگین یاتاقان
    case 'rod-knock-inline4': {
      for (let i = 0; i < 12; i++) {
        const t = now + i * 0.25;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        gain.gain.setValueAtTime(0.28, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      }
      finish();
      return ctx;
    }

    // ۳. سوت نشتی هوای پرفشار توربو (هوا + سوت اوج‌گیرنده)
    case 'boost-leak-whistle': {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, duration);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 14;
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.linearRampToValueAtTime(2900, now + 1.4);
      filter.frequency.linearRampToValueAtTime(2400, now + 3.0);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + duration);
      finish();
      return ctx;
    }

    // ۳-ب. شلاق زدن و تق‌تق زنجیر تایم یا فازر VVT هنگام استارت سرد (اول شدید، سپس آرام می‌شود)
    case 'timing-chain-rattle': {
      for (let i = 0; i < 22; i++) {
        const t = now + i * 0.085;
        const decayFactor = Math.max(0.08, 1 - i / 20);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(680 + (i % 3) * 140, t);
        osc.frequency.exponentialRampToValueAtTime(210, t + 0.045);

        gain.gain.setValueAtTime(0.16 * decayFactor, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.06);
      }
      finish();
      return ctx;
    }

    // ۳-ج. خرخر خشک بلبرینگ هرزگرد تسمه تایم
    case 'timing-idler-whir': {
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.linearRampToValueAtTime(760, now + 1.5);
      osc.frequency.linearRampToValueAtTime(560, now + 3.0);

      mod.frequency.setValueAtTime(42, now);
      modGain.gain.setValueAtTime(55, now);
      mod.connect(modGain);
      modGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1250;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      mod.start(now);
      osc.stop(now + duration);
      mod.stop(now + duration);
      finish();
      return ctx;
    }

    // ۴. وزوز خشک بلبرینگ کلاچ با فشردن پدال
    case 'release-bearing-whir': {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, now);
      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(35, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.25);
      gain.gain.setValueAtTime(0.09, now + 2.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + duration);
      lfo.stop(now + duration);
      finish();
      return ctx;
    }

    // ۵. زوزه بلبرینگ گیربکس دستی در حال حرکت
    case 'gearbox-bearing-hum': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.linearRampToValueAtTime(490, now + 1.6);
      osc.frequency.linearRampToValueAtTime(360, now + 3.0);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
      finish();
      return ctx;
    }

    // ۶. زوزه پمپ روغن گیربکس اتوماتیک
    case 'at-whine-pump': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(860, now + 1.2);
      osc.frequency.linearRampToValueAtTime(720, now + 3.0);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
      finish();
      return ctx;
    }

    // ۷. وزوز یکنواخت تغییر نسبت CVT
    case 'cvt-belt-whir': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1080, now + 2.8);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
      finish();
      return ctx;
    }

    // ۸. تق‌تق ریتمیک سرپلوس هنگام پیچیدن
    case 'cv-joint-click': {
      for (let i = 0; i < 14; i++) {
        const t = now + i * 0.21;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.04);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.055);
      }
      finish();
      return ctx;
    }

    // ۹. کوبش کمک‌فنر در دست‌انداز همراه با فنرزنی میراشونده
    case 'strut-thud-bump': {
      const hits = [0.1, 0.42, 0.72, 1.65, 1.98, 2.28];
      const amps = [0.3, 0.16, 0.08, 0.28, 0.14, 0.07];
      hits.forEach((offset, idx) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(98, t);
        osc.frequency.exponentialRampToValueAtTime(36, t + 0.18);
        gain.gain.setValueAtTime(amps[idx], t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.21);
      });
      finish();
      return ctx;
    }

    // ۱۰. جیغ و سوت فلزی بسیار تیز لنت ترمز
    case 'brake-pad-squeal': {
      const osc = ctx.createOscillator();
      const vibrato = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(3150, now);
      vibrato.frequency.setValueAtTime(18, now);
      vibGain.gain.setValueAtTime(65, now);

      vibrato.connect(vibGain);
      vibGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.15);
      gain.gain.setValueAtTime(0.06, now + 2.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      vibrato.start(now);
      osc.stop(now + duration);
      vibrato.stop(now + duration);
      finish();
      return ctx;
    }

    // ۱۱. ناله و زوزه پمپ فرمان هیدرولیک در انتهای فرمان
    case 'hydraulic-pump-groan': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.linearRampToValueAtTime(410, now + 1.0);
      osc.frequency.setValueAtTime(410, now + 2.2);
      osc.frequency.linearRampToValueAtTime(250, now + 3.0);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 950;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
      finish();
      return ctx;
    }

    // ۱۲. هیس مکش هوای بوستر هنگام فشردن پدال ترمز (دو بار فشار پدال)
    case 'booster-vacuum-hiss': {
      [0.1, 1.55].forEach((offset) => {
        const t = now + offset;
        const noise = ctx.createBufferSource();
        noise.buffer = createNoiseBuffer(ctx, 1.1);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 3400;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.05);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
        noise.stop(t + 1.08);
      });
      finish();
      return ctx;
    }

    // ۱۲-ب. ویزویز و پالس سریع پمپ هیدرولیک و شیرهای برقی ESP
    case 'esp-pump-buzz': {
      [0.15, 1.45].forEach((burstStart) => {
        for (let i = 0; i < 12; i++) {
          const t = now + burstStart + i * 0.055;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(340, t);
          gain.gain.setValueAtTime(0.09, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.045);
        }
      });
      finish();
      return ctx;
    }

    // ۱۳. جیرجیر پله‌ای و ناپایدار تسمه دینام
    case 'alternator-belt-squeal': {
      const bursts = [
        { start: 0.05, dur: 0.75, f1: 1850, f2: 2450 },
        { start: 1.0, dur: 0.85, f1: 1950, f2: 2600 },
        { start: 2.05, dur: 0.9, f1: 1750, f2: 2300 },
      ];
      bursts.forEach((b) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(b.f1, now + b.start);
        osc.frequency.linearRampToValueAtTime(b.f2, now + b.start + b.dur * 0.5);
        osc.frequency.linearRampToValueAtTime(b.f1 * 0.9, now + b.start + b.dur);

        gain.gain.setValueAtTime(0.001, now + b.start);
        gain.gain.linearRampToValueAtTime(0.07, now + b.start + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + b.start + b.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + b.start);
        osc.stop(now + b.start + b.dur + 0.02);
      });
      finish();
      return ctx;
    }

    // ۱۴. کلیک سریع و ظریف پاشش انژکتورها
    case 'injector-click-normal': {
      for (let i = 0; i < 36; i++) {
        const t = now + i * 0.082;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2600, t);
        gain.gain.setValueAtTime(0.038, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.025);
      }
      finish();
      return ctx;
    }

    // ۱۵. هوهوی جریان باد فن رادیاتور
    case 'radiator-fan-roar': {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, duration);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.linearRampToValueAtTime(480, now + 1.0);
      filter.frequency.setValueAtTime(480, now + 2.4);
      filter.frequency.linearRampToValueAtTime(240, now + 3.05);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + duration);
      finish();
      return ctx;
    }

    // ۱۶. وزوز کوتاه پمپ بنزین هنگام باز کردن سوئیچ (قطع شدن در ۲.۵ ثانیه)
    case 'fuel-pump-hum-prime':
    default: {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(235, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.12);
      gain.gain.setValueAtTime(0.085, now + 2.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.55);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.6);
      finish();
      return ctx;
    }
  }
}

export function LessonDiagnosticsSection({ lessonId }: LessonDiagnosticsSectionProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const data = DIAGNOSTICS_AND_SOUNDS[lessonId];
  if (!data) return null;

  const handleToggleSound = (item: SoundBankItem) => {
    if (playingId === item.id) {
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      setPlayingId(null);
      return;
    }

    ctxRef.current?.close().catch(() => {});
    setPlayingId(item.id);
    ctxRef.current = playSyntheticSound(item.id, () => {
      setPlayingId((prev) => (prev === item.id ? null : prev));
    });
  };

  return (
    <div className="mt-8 space-y-6 border-t border-white/[0.08] pt-6">
      {/* بخش علائم و علل احتمالی خرابی */}
      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <Wrench size={15} strokeWidth={1.5} className="text-[#d97724]" />
          <span>علائم و علل احتمالی خرابی</span>
        </div>

        <div className="space-y-3">
          {data.faults.map((item, idx) => (
            <div
              key={`${lessonId}-fault-${idx}`}
              className="space-y-1 rounded-lg bg-[#18191b] p-3 text-xs leading-6"
            >
              <div className="font-medium text-[#ececee]">{item.symptom}</div>
              <div className="text-[#d97724]">علت احتمالی: {item.likelyCause}</div>
              <p className="text-[#9c9ea4]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* بخش بانک صداهای غیرعادی */}
      <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121314]/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[#ececee]">
          <Volume2 size={15} strokeWidth={1.5} className="text-[#38bdf8]" />
          <span>بانک صداهای غیرعادی و عیب‌یابی شنیداری</span>
        </div>

        <div className="space-y-3">
          {data.sounds.map((snd) => {
            const isPlayingThis = playingId === snd.id;
            return (
              <div
                key={snd.id}
                className="space-y-2 rounded-lg bg-[#18191b] p-3 text-xs leading-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-[#ececee]">{snd.soundName}</div>
                  <button
                    type="button"
                    onClick={() => handleToggleSound(snd)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isPlayingThis
                        ? 'border-[#d97724] bg-[#d97724]/20 text-[#ececee]'
                        : 'border-white/10 bg-[#202225] text-[#9c9ea4] hover:text-[#ececee]'
                    }`}
                  >
                    {isPlayingThis ? <Square size={12} /> : <Play size={12} />}
                    <span>{isPlayingThis ? 'توقف صدا' : 'پخش نمونه صدا'}</span>
                  </button>
                </div>

                <div className="text-[#9c9ea4]">
                  <strong className="text-[#ececee]">زمان شنیده شدن:</strong> {snd.whenHeard}
                </div>
                <div className="text-[#9c9ea4]">
                  <strong className="text-[#38bdf8]">منشأ احتمالی:</strong> {snd.likelySource}
                </div>
                <p className="text-[#9c9ea4]">{snd.distinctionTip}</p>

                <div className="flex items-start gap-2 rounded-md border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-2 text-[11px] leading-5 text-emerald-200/90">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                  <span>
                    <strong className="text-emerald-300">تست قطعی تشخیص:</strong> {snd.diagnosticTest}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}