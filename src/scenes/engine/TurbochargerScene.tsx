import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const BLADE_ANGLES = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

export function TurbochargerScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const isCutaway = useSimulationStore((s) => s.isCutaway);
  const throttlePercent = useSimulationStore((s) => s.throttlePercent);
  const setBoostBar = useSimulationStore((s) => s.setBoostBar);

  const rotorGroupRef = useRef<THREE.Group>(null);
  const currentBoostRef = useRef(0.1);
  const uiSyncTimerRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.1);

    // محاسبه بوست هدف (حداکثر ۰.۷۵ بار، مشابه دنا پلاس توربو استاندارد)
    const targetBoost = throttlePercent < 15 ? 0 : Math.min(0.75, ((throttlePercent - 15) / 75) * 0.75);

    // شبیه‌سازی تأخیر توربو (Turbo Lag) با حرکت نرم به سمت بوست هدف
    const lagSpeed = targetBoost > currentBoostRef.current ? 1.4 : 2.8;
    currentBoostRef.current = THREE.MathUtils.lerp(
      currentBoostRef.current,
      targetBoost,
      dt * lagSpeed
    );

    // چرخش پره‌های توربین و کمپرسور متناسب با بوست فعلی
    if (rotorGroupRef.current) {
      const angularSpeed = 2 + currentBoostRef.current * 26;
      rotorGroupRef.current.rotation.x += angularSpeed * dt;
    }

    // آپدیت عدد بوست در استور هر ۰.۰۸ ثانیه برای بهینه‌سازی رندر
    uiSyncTimerRef.current += dt;
    if (uiSyncTimerRef.current >= 0.08) {
      uiSyncTimerRef.current = 0;
      setBoostBar(Number(currentBoostRef.current.toFixed(2)));
    }
  });

  const boostRatio = Math.min(1, currentBoostRef.current / 0.75);

  return (
    <group position={[0, 0.2, 0]} rotation={[0, -0.35, 0]}>
      {/* مجموعه چرخان مرکزی (شفت + پره توربین + پره کمپرسور) */}
      <group ref={rotorGroupRef}>
        {/* شفت مشترک فولادی */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 3.2, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* چرخ توربین (بخش داغ - سمت راست) */}
        <group position={[1.35, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.42, 0.45, 24]} />
            <meshStandardMaterial color="#78716c" metalness={0.85} roughness={0.35} />
          </mesh>
          {BLADE_ANGLES.map((angle, idx) => (
            <group key={`turb-${idx}`} rotation={[angle, 0, 0]}>
              <mesh position={[0, 0.62, 0]} rotation={[0.35, 0.2, 0]}>
                <boxGeometry args={[0.36, 0.65, 0.05]} />
                <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>

        {/* چرخ کمپرسور (بخش سرد - سمت چپ) */}
        <group position={[-1.35, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.42, 0.28, 0.45, 24]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
          </mesh>
          {BLADE_ANGLES.map((angle, idx) => (
            <group key={`comp-${idx}`} rotation={[angle, 0, 0]}>
              <mesh position={[0, 0.62, 0]} rotation={[-0.35, -0.2, 0]}>
                <boxGeometry args={[0.36, 0.65, 0.04]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* محفظه یاتاقان و روغن‌کاری مرکزی (CHRA) */}
      <group position={[0, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.52, 0.52, 1.5, 32]} />
          <meshStandardMaterial color="#3f434a" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* لوله ورود روغن از بالا */}
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.75, 16]} />
          <meshStandardMaterial color="#d97724" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* لوله برگشت روغن به کارتل از پایین */}
        <mesh position={[0, -0.85, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.75, 16]} />
          <meshStandardMaterial color="#52525b" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>

      {/* پوسته حلزونی بخش داغ (توربین دود - چدنی) */}
      <mesh position={[1.35, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry
          args={[1.05, 0.36, 24, 40, isCutaway ? Math.PI * 1.45 : Math.PI * 2]}
        />
        <meshStandardMaterial
          color="#57433a"
          metalness={0.65}
          roughness={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* جریان گاز داغ ورودی به توربین */}
      <mesh position={[1.35, -1.55, 0.55]} rotation={[0.4, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.9, 20]} />
        <meshStandardMaterial
          color="#f97316"
          transparent
          opacity={0.25 + boostRatio * 0.5}
        />
      </mesh>

      {/* پوسته حلزونی بخش سرد (کمپرسور هوا - آلومینیومی) */}
      <mesh position={[-1.35, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry
          args={[1.05, 0.36, 24, 40, isCutaway ? Math.PI * 1.45 : Math.PI * 2]}
        />
        <meshStandardMaterial
          color="#94a3b8"
          metalness={0.82}
          roughness={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* جریان هوای فشرده خروجی به سمت اینترکولر */}
      <mesh position={[-1.35, -1.55, -0.55]} rotation={[-0.4, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.9, 20]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.2 + boostRatio * 0.55}
        />
      </mesh>

      {/* بلوک اینترکولر در پایین برای خنک‌سازی هوای فشرده */}
      <group position={[-1.35, -2.2, -0.8]}>
        <mesh>
          <boxGeometry args={[1.4, 0.55, 0.45]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}