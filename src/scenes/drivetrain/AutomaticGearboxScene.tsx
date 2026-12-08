import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const SUN_TEETH = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);
const PLANET_TEETH = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
const RING_TEETH = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2);
const PLANET_ANGLES = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

export function AutomaticGearboxScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const autoGearMode = useSimulationStore((s) => s.autoGearMode);

  const sunRef = useRef<THREE.Group>(null);
  const carrierRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);
  const planetRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.05);
    const inputSpeed = 2.2;

    let sunSpeed = 0;
    let carrierSpeed = 0;
    let ringSpeed = 0;
    let planetSelfSpeed = 0;

    // معادلات واقعی چرخ‌دنده سیاره‌ای (نسبت دنده رینگ به خورشیدی ≈ ۲.۵)
    switch (autoGearMode) {
      case 'P':
        // پارک: کل مجموعه قفل است
        break;
      case 'N':
        // خلاص: خورشیدی می‌چرخد ولی هیچ عضوی قفل نیست، خروجی ثابت
        sunSpeed = inputSpeed;
        planetSelfSpeed = -inputSpeed * 1.4;
        ringSpeed = -inputSpeed * 0.4;
        break;
      case 'D1':
        // دنده سنگین (شروع حرکت): رینگ بیرونی قفل، خورشیدی ورودی، قفسه خروجی کند با گشتاور بالا
        sunSpeed = inputSpeed;
        ringSpeed = 0;
        carrierSpeed = inputSpeed * 0.29;
        planetSelfSpeed = -inputSpeed * 0.95;
        break;
      case 'D2':
        // دنده مستقیم (۱ به ۱): خورشیدی و رینگ به هم قفل، کل مجموعه یکپارچه می‌چرخد
        sunSpeed = inputSpeed;
        carrierSpeed = inputSpeed;
        ringSpeed = inputSpeed;
        planetSelfSpeed = 0;
        break;
      case 'D3':
        // اوردرایو (بزرگراه): خورشیدی قفل، قفسه ورودی، رینگ خروجی سریع‌تر از موتور
        sunSpeed = 0;
        carrierSpeed = inputSpeed;
        ringSpeed = inputSpeed * 1.4;
        planetSelfSpeed = inputSpeed * 1.25;
        break;
      case 'R':
        // دنده عقب: قفسه سیاره‌ای قفل، خورشیدی ورودی، رینگ در جهت معکوس می‌چرخد
        sunSpeed = inputSpeed;
        carrierSpeed = 0;
        ringSpeed = -inputSpeed * 0.42;
        planetSelfSpeed = -inputSpeed * 1.35;
        break;
    }

    if (sunRef.current) sunRef.current.rotation.z -= sunSpeed * dt;
    if (carrierRef.current) carrierRef.current.rotation.z -= carrierSpeed * dt;
    if (ringRef.current) ringRef.current.rotation.z -= ringSpeed * dt;

    planetRefs.current.forEach((planet) => {
      if (planet) planet.rotation.z -= planetSelfSpeed * dt;
    });
  });

  const isRingLocked = autoGearMode === 'D1' || autoGearMode === 'P';
  const isCarrierLocked = autoGearMode === 'R' || autoGearMode === 'P';
  const isSunLocked = autoGearMode === 'D3' || autoGearMode === 'P';

  return (
    <group position={[0, 0.05, 0]} rotation={[0.25, -0.35, 0]}>
      {/* ================= چرخ‌دنده خورشیدی (Sun Gear - مرکز) ================= */}
      <group ref={sunRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.56, 0.42, 32]} />
          <meshStandardMaterial
            color={isSunLocked ? '#ef4444' : '#d97724'}
            metalness={0.75}
            roughness={0.28}
          />
        </mesh>
        {/* شفت ورودی از مبدل گشتاور */}
        <mesh position={[0, 0, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 1.3, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {SUN_TEETH.map((angle, i) => (
          <group key={`sun-${i}`} rotation={[0, 0, angle]}>
            <mesh position={[0, 0.6, 0]}>
              <boxGeometry args={[0.1, 0.12, 0.38]} />
              <meshStandardMaterial
                color={isSunLocked ? '#ef4444' : '#d97724'}
                metalness={0.78}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ================= قفسه و ۳ چرخ‌دنده سیاره‌ای (Planet Carrier) ================= */}
      <group ref={carrierRef}>
        {/* صفحه مثلثی/حلقه‌ای اتصال محور سیاره‌ها در جلو */}
        <mesh position={[0, 0, 0.32]}>
          <torusGeometry args={[1.04, 0.07, 12, 36]} />
          <meshStandardMaterial
            color={isCarrierLocked ? '#ef4444' : '#94a3b8'}
            metalness={0.82}
            roughness={0.28}
          />
        </mesh>

        {PLANET_ANGLES.map((angle, idx) => {
          const x = Math.cos(angle) * 1.04;
          const y = Math.sin(angle) * 1.04;
          return (
            <group key={`planet-holder-${idx}`} position={[x, y, 0]}>
              {/* پین محور چرخ‌دنده سیاره‌ای */}
              <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.62, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
              </mesh>

              {/* خود چرخ‌دنده سیاره‌ای */}
              <group
                ref={(el) => {
                  planetRefs.current[idx] = el;
                }}
              >
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.38, 0.38, 0.38, 24]} />
                  <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.28} />
                </mesh>
                {PLANET_TEETH.map((tAngle, ti) => (
                  <group key={`pt-${idx}-${ti}`} rotation={[0, 0, tAngle]}>
                    <mesh position={[0, 0.42, 0]}>
                      <boxGeometry args={[0.09, 0.1, 0.34]} />
                      <meshStandardMaterial color="#38bdf8" metalness={0.78} roughness={0.28} />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
          );
        })}
      </group>

      {/* ================= رینگ بیرونی (Ring Gear) ================= */}
      <group ref={ringRef}>
        <mesh>
          <torusGeometry args={[1.64, 0.16, 16, 48]} />
          <meshStandardMaterial
            color={isRingLocked ? '#ef4444' : '#525760'}
            metalness={0.82}
            roughness={0.3}
          />
        </mesh>
        {/* دندانه‌های داخلی رینگ */}
        {RING_TEETH.map((angle, i) => (
          <group key={`ring-${i}`} rotation={[0, 0, angle]}>
            <mesh position={[0, 1.48, 0]}>
              <boxGeometry args={[0.09, 0.1, 0.32]} />
              <meshStandardMaterial
                color={isRingLocked ? '#ef4444' : '#64748b'}
                metalness={0.84}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}
        {/* نشانگر چرخش روی رینگ بیرونی */}
        <mesh position={[0, 1.84, 0]}>
          <boxGeometry args={[0.16, 0.16, 0.28]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}