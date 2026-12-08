import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const RING_TEETH = Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2);
const BEVEL_TEETH = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

export function DifferentialScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);

  const pinionRef = useRef<THREE.Group>(null);
  const carrierRef = useRef<THREE.Group>(null);
  const spiderTopRef = useRef<THREE.Group>(null);
  const spiderBottomRef = useRef<THREE.Group>(null);
  const leftAxleRef = useRef<THREE.Group>(null);
  const rightAxleRef = useRef<THREE.Group>(null);

  // نسبت اختلاف سرعت بین چرخ چپ و راست بر اساس زاویه فرمان
  // steeringPercent < 0 : پیچ به چپ (چرخ چپ کند، چرخ راست تند)
  // steeringPercent > 0 : پیچ به راست (چرخ راست کند، چرخ چپ تند)
  const diffFactor = (steeringPercent / 100) * 0.75;

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.1);
    const carrierSpeed = 1.4; // سرعت چرخش کرانویل و قفسه دیفرانسیل

    // پینیون (ورودی از گیربکس) با نسبت ۳.۵ برابر سریع‌تر می‌چرخد
    if (pinionRef.current) {
      pinionRef.current.rotation.z += carrierSpeed * 3.5 * dt;
    }

    // کرانویل و قفسه دیفرانسیل
    if (carrierRef.current) {
      carrierRef.current.rotation.x += carrierSpeed * dt;
    }

    // سرعت واقعی پلوس چپ و راست
    const leftSpeed = carrierSpeed * (1 + diffFactor);
    const rightSpeed = carrierSpeed * (1 - diffFactor);

    if (leftAxleRef.current) {
      leftAxleRef.current.rotation.x += leftSpeed * dt;
    }
    if (rightAxleRef.current) {
      rightAxleRef.current.rotation.x += rightSpeed * dt;
    }

    // چرخش دنده‌های هرزگرد (Spider Gears) فقط زمانی که اختلاف سرعت وجود دارد
    const spiderSpin = carrierSpeed * diffFactor * 1.6;
    if (spiderTopRef.current) {
      spiderTopRef.current.rotation.y += spiderSpin * dt;
    }
    if (spiderBottomRef.current) {
      spiderBottomRef.current.rotation.y -= spiderSpin * dt;
    }
  });

  return (
    <group position={[0, 0, 0]} rotation={[0.25, -0.35, 0]}>
      {/* ================= پینیون ورودی از گیربکس (محور Z) ================= */}
      <group ref={pinionRef} position={[-0.78, 0, 2.05]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 1.5, 20]} />
          <meshStandardMaterial color="#6e737b" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* سر مخروطی پینیون */}
        <mesh position={[0, 0, -0.78]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.42, 0.36, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* نشانگر چرخش پینیون */}
        <mesh position={[0, 0.25, 0.55]}>
          <boxGeometry args={[0.08, 0.25, 0.14]} />
          <meshStandardMaterial color="#d97724" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>

      {/* ================= کرانویل (Ring Gear) و قفسه دیفرانسیل ================= */}
      <group ref={carrierRef}>
        {/* کرانویل (چرخ‌دنده بزرگ سمت چپ قفسه) */}
        <group position={[-0.78, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.45, 1.45, 0.22, 44]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.3} />
          </mesh>
          {RING_TEETH.map((angle, i) => (
            <group key={`ring-${i}`} rotation={[angle, 0, 0]}>
              <mesh position={[0.06, 1.48, 0]}>
                <boxGeometry args={[0.18, 0.09, 0.1]} />
                <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>

        {/* بازوهای قفسه دیفرانسیل (Carrier Frame) */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[1.65, 0.12, 0.24]} />
          <meshStandardMaterial color="#3f434a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.92, 0]}>
          <boxGeometry args={[1.65, 0.12, 0.24]} />
          <meshStandardMaterial color="#3f434a" metalness={0.8} roughness={0.35} />
        </mesh>

        {/* محور عمودی دنده‌های هرزگرد */}
        <mesh position={[0.1, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 1.8, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* دنده هرزگرد بالایی (Spider Gear Top) */}
        <group ref={spiderTopRef} position={[0.1, 0.56, 0]}>
          <mesh>
            <cylinderGeometry args={[0.36, 0.26, 0.22, 20]} />
            <meshStandardMaterial
              color={steeringPercent !== 0 ? '#d97724' : '#94a3b8'}
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
          {BEVEL_TEETH.map((angle, i) => (
            <group key={`st-${i}`} rotation={[0, angle, 0]}>
              <mesh position={[0.32, -0.04, 0]}>
                <boxGeometry args={[0.08, 0.12, 0.06]} />
                <meshStandardMaterial
                  color={steeringPercent !== 0 ? '#d97724' : '#94a3b8'}
                  metalness={0.8}
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* دنده هرزگرد پایینی (Spider Gear Bottom) */}
        <group ref={spiderBottomRef} position={[0.1, -0.56, 0]}>
          <mesh>
            <cylinderGeometry args={[0.26, 0.36, 0.22, 20]} />
            <meshStandardMaterial
              color={steeringPercent !== 0 ? '#d97724' : '#94a3b8'}
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
          {BEVEL_TEETH.map((angle, i) => (
            <group key={`sb-${i}`} rotation={[0, angle, 0]}>
              <mesh position={[0.32, 0.04, 0]}>
                <boxGeometry args={[0.08, 0.12, 0.06]} />
                <meshStandardMaterial
                  color={steeringPercent !== 0 ? '#d97724' : '#94a3b8'}
                  metalness={0.8}
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ================= پلوس و چرخ سمت چپ ================= */}
      <group ref={leftAxleRef}>
        {/* دنده سرپلوس چپ (Side Gear Left) */}
        <mesh position={[-0.44, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.46, 0.24, 24]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* میله پلوس چپ */}
        <mesh position={[-1.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 2.6, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* چرخ / دیسک سمت چپ با نشانگر آبی */}
        <group position={[-3.0, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.05, 1.05, 0.36, 36]} />
            <meshStandardMaterial color="#27272a" metalness={0.3} roughness={0.8} />
          </mesh>
          <mesh position={[-0.19, 0.55, 0]}>
            <boxGeometry args={[0.05, 0.55, 0.16]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      </group>

      {/* ================= پلوس و چرخ سمت راست ================= */}
      <group ref={rightAxleRef}>
        {/* دنده سرپلوس راست (Side Gear Right) */}
        <mesh position={[0.64, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.46, 0.32, 0.24, 24]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* میله پلوس راست */}
        <mesh position={[1.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 2.4, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* چرخ / دیسک سمت راست با نشانگر زرد/نارنجی */}
        <group position={[3.0, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.05, 1.05, 0.36, 36]} />
            <meshStandardMaterial color="#27272a" metalness={0.3} roughness={0.8} />
          </mesh>
          <mesh position={[0.19, 0.55, 0]}>
            <boxGeometry args={[0.05, 0.55, 0.16]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
}