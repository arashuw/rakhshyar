import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const RING_TEETH = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
const DAMPER_SPRINGS = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
const DIAPHRAGM_FINGERS = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

export function ClutchScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const isCutaway = useSimulationStore((s) => s.isCutaway);
  const clutchPedalPercent = useSimulationStore((s) => s.clutchPedalPercent);
  const setClutchTemp = useSimulationStore((s) => s.setClutchTemp);

  const engineSideRef = useRef<THREE.Group>(null);
  const gearboxSideRef = useRef<THREE.Group>(null);
  const frictionMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const tempRef = useRef(35);
  const uiSyncTimerRef = useRef(0);

  const pedalRatio = clutchPedalPercent / 100;
  const engagement = Math.max(0, 1 - clutchPedalPercent / 82);
  const isSlipping = clutchPedalPercent > 15 && clutchPedalPercent < 78;

  // افزایش فاصله جدایش قطعات برای دید واضح‌تر هنگام گرفتن پدال کلاچ
  const pressurePlateRetract = pedalRatio * 0.52;
  const discSeparation = pedalRatio * 0.26;
  const bearingPush = pedalRatio * 0.45;
  const forkAngle = -0.18 + pedalRatio * 0.38;

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.1);
    const engineSpeed = 1.35; // سرعت ملایم و کاملاً قابل بررسی

    if (engineSideRef.current) {
      engineSideRef.current.rotation.x += engineSpeed * dt;
    }

    if (gearboxSideRef.current) {
      gearboxSideRef.current.rotation.x += engineSpeed * engagement * dt;
    }

    const targetTemp = isSlipping ? 260 : 35;
    const rate = isSlipping ? 0.55 : 0.9;
    tempRef.current = THREE.MathUtils.lerp(tempRef.current, targetTemp, dt * rate);

    if (frictionMatRef.current) {
      const heatFactor = Math.max(0, (tempRef.current - 55) / 205);
      frictionMatRef.current.emissive.setRGB(heatFactor * 0.9, heatFactor * 0.25, 0);
      frictionMatRef.current.emissiveIntensity = heatFactor * 1.4;
    }

    uiSyncTimerRef.current += dt;
    if (uiSyncTimerRef.current >= 0.1) {
      uiSyncTimerRef.current = 0;
      setClutchTemp(Math.round(tempRef.current));
    }
  });

  return (
    <group position={[0, 0.1, 0]} rotation={[0, -0.42, 0]}>
      {/* بخش متصل به موتور (فلایویل + دیسک) */}
      <group ref={engineSideRef}>
        <mesh position={[-2.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 1.4, 24]} />
          <meshStandardMaterial color="#6e737b" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* فلایویل و دنده استارت */}
        <group position={[-1.4, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.55, 1.55, 0.28, 44]} />
            <meshStandardMaterial color="#3f434a" metalness={0.82} roughness={0.32} />
          </mesh>
          {RING_TEETH.map((angle, i) => (
            <group key={`tooth-${i}`} rotation={[angle, 0, 0]}>
              <mesh position={[0, 1.58, 0]}>
                <boxGeometry args={[0.18, 0.09, 0.12]} />
                <meshStandardMaterial color="#525760" metalness={0.85} roughness={0.28} />
              </mesh>
            </group>
          ))}
          <mesh position={[-0.15, 0.95, 0]}>
            <boxGeometry args={[0.04, 0.45, 0.14]} />
            <meshStandardMaterial color="#d97724" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>

        {/* صفحه فشار دیسک */}
        <group position={[-0.35 + pressurePlateRetract, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.32, 1.32, 0.2, 40]} />
            <meshStandardMaterial color="#5a606a" metalness={0.84} roughness={0.28} />
          </mesh>
        </group>

        {/* فنر خورشیدی */}
        <group position={[0.26, 0, 0]}>
          {DIAPHRAGM_FINGERS.map((angle, i) => (
            <group key={`finger-${i}`} rotation={[angle, 0, 0]}>
              <mesh
                position={[0.08 - pedalRatio * 0.12, 0.72, 0]}
                rotation={[0, 0, 0.18 - pedalRatio * 0.42]}
              >
                <boxGeometry args={[0.05, 0.68, 0.14]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </group>

        {/* پوسته بیرونی دیسک: فقط وقتی «برش مقطعی» خاموش باشد نمایش داده می‌شود */}
        {!isCutaway && (
          <mesh position={[-0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.46, 1.52, 1.15, 40, 1, true]} />
            <meshStandardMaterial
              color="#2c2f34"
              metalness={0.75}
              roughness={0.4}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>

      {/* بخش متصل به گیربکس (صفحه کلاچ + شفت ورودی) */}
      <group ref={gearboxSideRef}>
        <group position={[-0.95 + discSeparation, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.28, 1.28, 0.12, 40]} />
            <meshStandardMaterial
              ref={frictionMatRef}
              color="#78716c"
              metalness={0.3}
              roughness={0.75}
            />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.82, 0.82, 0.14, 32]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          {DAMPER_SPRINGS.map((angle, i) => (
            <group key={`spring-${i}`} rotation={[angle, 0, 0]}>
              <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.09, 0.09, 0.34, 14]} />
                <meshStandardMaterial color="#d97724" metalness={0.75} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.08, 0.92, 0]}>
            <boxGeometry args={[0.04, 0.36, 0.12]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>

        {/* شفت ورودی گیربکس */}
        <mesh position={[1.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.17, 0.17, 4.1, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>

      {/* بلبرینگ کلاچ */}
      <group position={[0.96 - bearingPush, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.42, 0.24, 28]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 28]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* دوشاخه کلاچ */}
      <group position={[1.38, -1.15, 0]} rotation={[0, 0, forkAngle]}>
        <mesh position={[-0.25, 0.95, 0]}>
          <boxGeometry args={[0.16, 2.2, 0.22]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.4, 16]} />
          <meshStandardMaterial color="#d97724" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}