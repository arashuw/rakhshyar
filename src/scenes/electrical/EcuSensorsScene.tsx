import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

// چرخ‌دنده پالس‌ساز میل‌لنگ (۶۰ منهای ۲ دندانه در خودروهای ایران)
const TONE_WHEEL_TEETH = Array.from({ length: 28 }, (_, i) => i).filter(
  (i) => i !== 13 && i !== 14
);

export function EcuSensorsScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const mapPressureKpa = useSimulationStore((s) => s.mapPressureKpa);
  const coolantTempC = useSimulationStore((s) => s.coolantTempC);
  const ckpSensorHealthy = useSimulationStore((s) => s.ckpSensorHealthy);

  const wheelRef = useRef<THREE.Group>(null);
  const pulseInRef = useRef<THREE.Mesh>(null);
  const sprayConeRef = useRef<THREE.Mesh>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  // محاسبه غنای پاشش سوخت بر اساس MAP و دمای آب (سرد بودن موتور = پاشش بیشتر)
  const coldEnrichment = coolantTempC < 65 ? (65 - coolantTempC) / 55 : 0;
  const loadFactor = (mapPressureKpa - 25) / 75;
  const fuelRichness = Math.min(1, 0.25 + loadFactor * 0.55 + coldEnrichment * 0.35);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (isPlaying) {
      if (wheelRef.current) {
        wheelRef.current.rotation.z -= 3.2 * dt;
      }
      phaseRef.current = (phaseRef.current + 1.5 * dt) % 1;
    }

    const p = phaseRef.current;

    // پالس ورودی از سنسورها به ECU
    if (pulseInRef.current) {
      pulseInRef.current.visible = ckpSensorHealthy;
      pulseInRef.current.position.set(-1.65 + p * 1.45, 0.72, 0.14);
    }

    // پاشش مخروط سوخت انژکتور در نیمه اول سیکل
    if (sprayConeRef.current) {
      const isSpraying = ckpSensorHealthy && p < 0.48;
      sprayConeRef.current.visible = isSpraying;
      const scaleY = 0.6 + fuelRichness * 0.9;
      sprayConeRef.current.scale.set(0.7 + fuelRichness * 0.6, scaleY, 0.7 + fuelRichness * 0.6);
    }

    // جرقه شمع در نیمه دوم سیکل
    if (sparkRef.current) {
      const isSparking = ckpSensorHealthy && p >= 0.55 && p <= 0.72;
      sparkRef.current.visible = isSparking;
    }
  });

  const tempColor =
    coolantTempC < 50 ? '#38bdf8' : coolantTempC > 100 ? '#ef4444' : '#22c55e';

  return (
    <group position={[0, 0.05, 0]}>
      {/* ================= سنسور دور موتور (CKP) و چرخ‌دنده پالس‌ساز (چپ بالا) ================= */}
      <group position={[-2.05, 0.72, 0]}>
        <group ref={wheelRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.58, 0.58, 0.2, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
          </mesh>
          {TONE_WHEEL_TEETH.map((idx) => {
            const angle = (idx / 28) * Math.PI * 2;
            return (
              <group key={idx} rotation={[0, 0, angle]}>
                <mesh position={[0, 0.63, 0]}>
                  <boxGeometry args={[0.07, 0.1, 0.18]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* بدنه مغناطیسی سنسور CKP */}
        <mesh position={[0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.13, 0.13, 0.45, 16]} />
          <meshStandardMaterial
            color={ckpSensorHealthy ? '#d97724' : '#ef4444'}
            metalness={0.5}
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* ================= سنسور مپ (MAP) و دمای آب (ECT) (چپ پایین) ================= */}
      <group position={[-2.05, -1.0, 0]}>
        {/* سنسور MAP */}
        <mesh position={[-0.35, 0.25, 0]} castShadow>
          <boxGeometry args={[0.55, 0.45, 0.4]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* سنسور دمای آب ECT */}
        <mesh position={[0.4, -0.25, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.52, 16]} />
          <meshStandardMaterial
            color={tempColor}
            emissive={tempColor}
            emissiveIntensity={0.45}
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* ================= خطوط سیگنال ورودی به ECU ================= */}
      <mesh position={[-1.0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.5, 12]} />
        <meshStandardMaterial
          color={ckpSensorHealthy ? '#22c55e' : '#ef4444'}
          emissive={ckpSensorHealthy ? '#22c55e' : '#ef4444'}
          emissiveIntensity={0.3}
        />
      </mesh>
      <mesh position={[-1.0, -0.85, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.5, 12]} />
        <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.25} />
      </mesh>

      {/* پالس سیگنال ورودی */}
      <mesh ref={pulseInRef} position={[-1.65, 0.72, 0.14]}>
        <sphereGeometry args={[0.09, 14, 14]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.9} />
      </mesh>

      {/* ================= پردازشگر مرکزی ECU (مرکز) ================= */}
      <group position={[0.15, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 1.85, 0.48]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.26]}>
          <boxGeometry args={[0.62, 0.62, 0.06]} />
          <meshStandardMaterial
            color={ckpSensorHealthy ? '#d97724' : '#ef4444'}
            emissive={ckpSensorHealthy ? '#d97724' : '#ef4444'}
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>

      {/* ================= خطوط فرمان خروجی ECU ================= */}
      <mesh position={[1.35, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.35, 12]} />
        <meshStandardMaterial color="#d97724" />
      </mesh>
      <mesh position={[1.35, -0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.35, 12]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>

      {/* ================= انژکتور سوخت (راست بالا) ================= */}
      <group position={[2.15, 0.85, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.2, 0.14, 0.75, 20]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* مخروط پاشش سوخت */}
        <mesh ref={sprayConeRef} position={[0, -0.68, 0]}>
          <coneGeometry args={[0.38, 0.75, 20, 1, true]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={0.65}
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* ================= کویل و شمع جرقه (راست پایین) ================= */}
      <group position={[2.15, -0.55, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.68, 20]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* جرقه الکتریکی نوک شمع */}
        <mesh ref={sparkRef} position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.4} />
        </mesh>
      </group>
    </group>
  );
}