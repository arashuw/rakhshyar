import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore, type GearId } from '../../store/useSimulationStore';

interface GearSpec {
  id: Exclude<GearId, 'N'>;
  x: number;
  inRadius: number;
  outRadius: number;
  ratio: number; // نسبت دور ورودی به خروجی (منفی برای دنده عقب)
  teethIn: number;
  teethOut: number;
}

// چیدمان ۵ دنده جلو + دنده عقب روی دو محور موازی
const GEARS: GearSpec[] = [
  { id: '1', x: -2.2, inRadius: 0.36, outRadius: 0.96, ratio: 3.45, teethIn: 10, teethOut: 22 },
  { id: '2', x: -1.3, inRadius: 0.48, outRadius: 0.84, ratio: 1.87, teethIn: 12, teethOut: 20 },
  { id: '3', x: -0.4, inRadius: 0.6, outRadius: 0.72, ratio: 1.28, teethIn: 14, teethOut: 18 },
  { id: '4', x: 0.5, inRadius: 0.68, outRadius: 0.64, ratio: 0.95, teethIn: 16, teethOut: 16 },
  { id: '5', x: 1.4, inRadius: 0.76, outRadius: 0.56, ratio: 0.77, teethIn: 18, teethOut: 14 },
  { id: 'R', x: 2.35, inRadius: 0.38, outRadius: 0.74, ratio: -3.33, teethIn: 10, teethOut: 18 },
];

function GearWheel({
  radius,
  width = 0.24,
  teeth,
  color,
  isActive,
}: {
  radius: number;
  width?: number;
  teeth: number;
  color: string;
  isActive: boolean;
}) {
  const angles = Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2);
  const activeColor = isActive ? '#d97724' : color;

  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 32]} />
        <meshStandardMaterial
          color={activeColor}
          metalness={isActive ? 0.6 : 0.82}
          roughness={isActive ? 0.32 : 0.28}
        />
      </mesh>
      {angles.map((angle, i) => (
        <group key={i} rotation={[angle, 0, 0]}>
          <mesh position={[0, radius + 0.04, 0]}>
            <boxGeometry args={[width * 0.9, 0.09, 0.08]} />
            <meshStandardMaterial color={activeColor} metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ManualGearboxScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const selectedGear = useSimulationStore((s) => s.selectedGear);

  const inputShaftRef = useRef<THREE.Group>(null);
  const outputShaftRef = useRef<THREE.Group>(null);
  const idlerGearRef = useRef<THREE.Group>(null);

  // ۳ کشویی دنده (۱-۲، ۳-۴، ۵-عقب)
  const collar12Ref = useRef<THREE.Mesh>(null);
  const collar34Ref = useRef<THREE.Mesh>(null);
  const collar5RRef = useRef<THREE.Mesh>(null);

  const activeSpec = GEARS.find((g) => g.id === selectedGear);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);

    // انیمیشن نرم حرکت کشویی‌های دنده (Synchronizer Sleeves)
    const target12 = selectedGear === '1' ? -1.98 : selectedGear === '2' ? -1.52 : -1.75;
    const target34 = selectedGear === '3' ? -0.18 : selectedGear === '4' ? 0.28 : 0.05;
    const target5R = selectedGear === '5' ? 1.62 : selectedGear === 'R' ? 2.12 : 1.87;

    if (collar12Ref.current) {
      collar12Ref.current.position.x = THREE.MathUtils.lerp(
        collar12Ref.current.position.x,
        target12,
        dt * 10
      );
    }
    if (collar34Ref.current) {
      collar34Ref.current.position.x = THREE.MathUtils.lerp(
        collar34Ref.current.position.x,
        target34,
        dt * 10
      );
    }
    if (collar5RRef.current) {
      collar5RRef.current.position.x = THREE.MathUtils.lerp(
        collar5RRef.current.position.x,
        target5R,
        dt * 10
      );
    }

    if (!isPlaying) return;

    const inputSpeed = 2.0; // سرعت ورودی ملایم برای مشاهده دقیق تفاوت دورها

    // شفت ورودی (متصل به کلاچ) همیشه می‌چرخد
    if (inputShaftRef.current) {
      inputShaftRef.current.rotation.x += inputSpeed * dt;
    }

    // چرخش دنده هرزگرد دنده عقب (هم‌جهت با خروجی، برعکس ورودی)
    if (idlerGearRef.current) {
      idlerGearRef.current.rotation.x -= inputSpeed * 0.9 * dt;
    }

    // شفت خروجی (متصل به دیفرانسیل و چرخ‌ها) متناسب با نسبت دنده می‌چرخد
    if (outputShaftRef.current && activeSpec) {
      const outputSpeed = inputSpeed / activeSpec.ratio;
      // در دنده‌های جلو جهت چرخش برعکس شفت ورودی است، و در دنده عقب به‌خاطر هرزگرد هم‌جهت می‌شود
      outputShaftRef.current.rotation.x -= outputSpeed * dt;
    }
  });

  return (
    <group position={[0, -0.1, 0]} rotation={[0, -0.22, 0]}>
      {/* ================= شفت ورودی / زیرین (متصل به موتور) ================= */}
      <group ref={inputShaftRef} position={[0, -0.72, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 6.2, 24]} />
          <meshStandardMaterial color="#6e737b" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* نشانگر نارنجی روی شفت ورودی (سرعت موتور) */}
        <mesh position={[-3.0, 0.28, 0]}>
          <boxGeometry args={[0.08, 0.42, 0.1]} />
          <meshStandardMaterial color="#d97724" metalness={0.4} roughness={0.4} />
        </mesh>

        {/* چرخ‌دنده‌های ثابت روی شفت ورودی */}
        {GEARS.map((gear) => (
          <group key={`in-${gear.id}`} position={[gear.x, 0, 0]}>
            <GearWheel
              radius={gear.inRadius}
              teeth={gear.teethIn}
              color="#525760"
              isActive={selectedGear === gear.id}
            />
          </group>
        ))}
      </group>

      {/* ================= شفت خروجی / اصلی (به سمت چرخ‌ها) ================= */}
      <group ref={outputShaftRef} position={[0, 0.72, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.15, 0.15, 6.2, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* نشانگر آبی روی شفت خروجی (سرعت و جهت چرخش چرخ‌ها) */}
        <mesh position={[3.0, 0.32, 0]}>
          <boxGeometry args={[0.08, 0.48, 0.12]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.4} />
        </mesh>

        {/* چرخ‌دنده‌های شفت خروجی */}
        {GEARS.map((gear) => (
          <group key={`out-${gear.id}`} position={[gear.x, 0, 0]}>
            <GearWheel
              radius={gear.outRadius}
              teeth={gear.teethOut}
              color="#71717a"
              isActive={selectedGear === gear.id}
            />
          </group>
        ))}
      </group>

      {/* ================= کشویی‌های دنده (Synchronizer Collars) ================= */}
      <mesh ref={collar12Ref} position={[-1.75, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.24, 24]} />
        <meshStandardMaterial
          color={selectedGear === '1' || selectedGear === '2' ? '#38bdf8' : '#94a3b8'}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      <mesh ref={collar34Ref} position={[0.05, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.24, 24]} />
        <meshStandardMaterial
          color={selectedGear === '3' || selectedGear === '4' ? '#38bdf8' : '#94a3b8'}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      <mesh ref={collar5RRef} position={[1.87, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.24, 24]} />
        <meshStandardMaterial
          color={selectedGear === '5' || selectedGear === 'R' ? '#38bdf8' : '#94a3b8'}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      {/* ================= دنده هرزگرد دنده عقب (Reverse Idler Gear) ================= */}
      <group ref={idlerGearRef} position={[2.35, -0.05, 0.58]}>
        <GearWheel
          radius={0.34}
          width={0.22}
          teeth={10}
          color="#64748b"
          isActive={selectedGear === 'R'}
        />
      </group>
    </group>
  );
}