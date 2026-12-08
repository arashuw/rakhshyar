import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const COOLING_SLOTS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
const ABS_TEETH = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
const LUG_BOLTS = Array.from({ length: 4 }, (_, i) => (i / 4) * Math.PI * 2);

export function DiscBrakeAbsScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const brakePedalPercent = useSimulationStore((s) => s.brakePedalPercent);
  const absEnabled = useSimulationStore((s) => s.absEnabled);
  const brakeSurface = useSimulationStore((s) => s.brakeSurface);
  const setBrakeTelemetry = useSimulationStore((s) => s.setBrakeTelemetry);

  const rotorGroupRef = useRef<THREE.Group>(null);
  const rotorMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const outerPadRef = useRef<THREE.Mesh>(null);
  const innerPadRef = useRef<THREE.Mesh>(null);
  const pistonRef = useRef<THREE.Mesh>(null);
  const sensorLedMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const timeRef = useRef(0);
  const rotorTempRef = useRef(40);
  const uiSyncTimerRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;

    // آستانه قفل شدن چرخ در جاده خیس پایین‌تر (۵۵٪) و در جاده خشک بالاتر (۸۸٪) است
    const lockThreshold = brakeSurface === 'wet' ? 55 : 88;
    const overThreshold = brakePedalPercent >= lockThreshold;

    const isAbsPulsing = overThreshold && absEnabled;
    const isWheelLocked = overThreshold && !absEnabled;

    // محاسبه فشار واقعی لنت روی دیسک (در حالت ABS به‌صورت پالسی سریع باز و بسته می‌شود)
    let effectiveClamp = brakePedalPercent / 100;
    if (isAbsPulsing) {
      const pulse = (Math.sin(timeRef.current * 42) + 1) / 2; // حدود ۷ پالس در ثانیه
      effectiveClamp = 0.35 + pulse * 0.65;
    }

    // سرعت چرخش دیسک ترمز
    let spinSpeed = 4.2;
    if (isWheelLocked) {
      spinSpeed = 0; // قفل کامل چرخ!
    } else if (isAbsPulsing) {
      // در حالت ABS چرخ با سرعت کنترل‌شده و ضربه‌ای به چرخش ادامه می‌دهد
      const pulse = (Math.sin(timeRef.current * 42) + 1) / 2;
      spinSpeed = 0.7 + (1 - pulse) * 1.4;
    } else {
      spinSpeed = Math.max(0.4, 4.2 * (1 - (brakePedalPercent / 100) * 0.75));
    }

    if (rotorGroupRef.current) {
      rotorGroupRef.current.rotation.z -= spinSpeed * dt;
    }

    // حرکت فیزیکی لنت‌ها و پیستون هیدرولیک به سمت دیسک
    const padGap = 0.24 - effectiveClamp * 0.13;
    if (outerPadRef.current) {
      outerPadRef.current.position.z = padGap;
    }
    if (innerPadRef.current) {
      innerPadRef.current.position.z = -padGap;
    }
    if (pistonRef.current) {
      pistonRef.current.position.z = -padGap - 0.18;
    }

    // شبیه‌سازی داغ شدن دیسک ترمز هنگام اصطکاک (وقتی چرخ قفل است اصطکاک روی دیسک صفر می‌شود)
    const heatGeneration = isWheelLocked ? 0 : effectiveClamp * spinSpeed * 95;
    const targetTemp = 40 + heatGeneration;
    rotorTempRef.current = THREE.MathUtils.lerp(
      rotorTempRef.current,
      targetTemp,
      dt * (targetTemp > rotorTempRef.current ? 0.8 : 0.45)
    );

    if (rotorMatRef.current) {
      const heatFactor = Math.max(0, (rotorTempRef.current - 90) / 300);
      rotorMatRef.current.emissive.setRGB(heatFactor * 1.1, heatFactor * 0.22, 0);
      rotorMatRef.current.emissiveIntensity = heatFactor * 1.5;
    }

    // چشمک زدن چراغ سنسور ABS هنگام فعال شدن
    if (sensorLedMatRef.current) {
      if (isAbsPulsing) {
        const blink = Math.sin(timeRef.current * 42) > 0;
        sensorLedMatRef.current.color.set(blink ? '#f97316' : '#38bdf8');
      } else if (isWheelLocked) {
        sensorLedMatRef.current.color.set('#ef4444');
      } else {
        sensorLedMatRef.current.color.set('#38bdf8');
      }
    }

    uiSyncTimerRef.current += dt;
    if (uiSyncTimerRef.current >= 0.08) {
      uiSyncTimerRef.current = 0;
      setBrakeTelemetry(Math.round(rotorTempRef.current), isWheelLocked, isAbsPulsing);
    }
  });

  return (
    <group position={[0, 0.05, 0]} rotation={[0.18, -0.45, 0]}>
      {/* ================= مجموعه چرخان: دیسک ترمز + توپی + دنده ABS ================= */}
      <group ref={rotorGroupRef}>
        {/* صفحه اصلی دیسک ترمز (Brake Rotor) */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[1.65, 1.65, 0.2, 48]} />
          <meshStandardMaterial
            ref={rotorMatRef}
            color="#94a3b8"
            metalness={0.88}
            roughness={0.24}
          />
        </mesh>

        {/* شیارهای خنک‌کاری روی دیسک برای تشخیص واضح سرعت چرخش */}
        {COOLING_SLOTS.map((angle, i) => (
          <group key={`slot-${i}`} rotation={[0, 0, angle]}>
            <mesh position={[0, 1.2, 0.105]} rotation={[0, 0, 0.25]}>
              <boxGeometry args={[0.04, 0.55, 0.01]} />
              <meshStandardMaterial color="#1f2124" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.2, -0.105]} rotation={[0, 0, 0.25]}>
              <boxGeometry args={[0.04, 0.55, 0.01]} />
              <meshStandardMaterial color="#1f2124" roughness={0.9} />
            </mesh>
          </group>
        ))}

        {/* توپی مرکزی چرخ (Wheel Hub) */}
        <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.65, 0.72, 0.34, 32]} />
          <meshStandardMaterial color="#3f434a" metalness={0.8} roughness={0.35} />
        </mesh>

        {/* ۴ پیچ چرخ */}
        {LUG_BOLTS.map((angle, i) => (
          <group key={`bolt-${i}`} rotation={[0, 0, angle]}>
            <mesh position={[0, 0.44, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.16, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
            </mesh>
          </group>
        ))}

        {/* حلقه دندانه‌دار سنسور ABS در پشت دیسک (Tone Ring) */}
        <group position={[0, 0, -0.35]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.58, 0.58, 0.16, 32]} />
            <meshStandardMaterial color="#525760" metalness={0.85} roughness={0.3} />
          </mesh>
          {ABS_TEETH.map((angle, i) => (
            <group key={`abs-${i}`} rotation={[0, 0, angle]}>
              <mesh position={[0, 0.62, 0]}>
                <boxGeometry args={[0.06, 0.08, 0.15]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ================= کالیپر ترمز، لنت‌ها و پیستون هیدرولیک ================= */}
      <group position={[1.25, 0.35, 0]} rotation={[0, 0, -0.25]}>
        {/* بدنه اصلی کالیپر (Caliper Housing) */}
        <mesh position={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.55, 1.35, 0.92]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* شاخک بیرونی کالیپر */}
        <mesh position={[-0.12, 0, 0.36]}>
          <boxGeometry args={[0.52, 1.25, 0.16]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* شاخک داخلی کالیپر (محل پیستون) */}
        <mesh position={[-0.12, 0, -0.44]}>
          <boxGeometry args={[0.52, 1.25, 0.22]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.55} roughness={0.35} />
        </mesh>

        {/* لنت بیرونی (Outer Brake Pad) */}
        <mesh ref={outerPadRef} position={[-0.12, 0, 0.24]}>
          <boxGeometry args={[0.42, 0.96, 0.12]} />
          <meshStandardMaterial color="#d97724" metalness={0.25} roughness={0.75} />
        </mesh>

        {/* لنت داخلی (Inner Brake Pad) */}
        <mesh ref={innerPadRef} position={[-0.12, 0, -0.24]}>
          <boxGeometry args={[0.42, 0.96, 0.12]} />
          <meshStandardMaterial color="#d97724" metalness={0.25} roughness={0.75} />
        </mesh>

        {/* پیستون هیدرولیک (Hydraulic Piston) */}
        <mesh ref={pistonRef} position={[-0.12, 0, -0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.26, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
        </mesh>

        {/* شیلنگ ورود روغن ترمز به کالیپر */}
        <mesh position={[0.25, 0.85, -0.35]}>
          <cylinderGeometry args={[0.06, 0.06, 0.55, 14]} />
          <meshStandardMaterial color="#27272a" roughness={0.8} />
        </mesh>
      </group>

      {/* ================= سنسور سرعت چرخ ABS ================= */}
      <group position={[-0.95, 0.55, -0.35]} rotation={[0, 0, -0.5]}>
        <mesh>
          <cylinderGeometry args={[0.09, 0.09, 0.6, 16]} />
          <meshStandardMaterial color="#27272a" metalness={0.4} roughness={0.6} />
        </mesh>
        {/* نشانگر زنده فعالیت سنسور ABS */}
        <mesh position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshBasicMaterial ref={sensorLedMatRef} color="#38bdf8" />
        </mesh>
      </group>
    </group>
  );
}