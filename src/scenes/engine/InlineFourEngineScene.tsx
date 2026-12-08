import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const CRANK_RADIUS = 0.55;
const CON_ROD_LENGTH = 1.65;
const BORE = 0.68;

// ترتیب احتراق واقعی موتورهای ۴ سیلندر: ۱ - ۳ - ۴ - ۲
const CYLINDERS = [
  { id: 1, x: -2.4, phaseOffset: 0 },
  { id: 2, x: -0.8, phaseOffset: 180 },
  { id: 3, x: 0.8, phaseOffset: 540 },
  { id: 4, x: 2.4, phaseOffset: 360 },
];

export function InlineFourEngineScene() {
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const speedPercent = useSimulationStore((s) => s.speedPercent);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const isCutaway = useSimulationStore((s) => s.isCutaway);
  const advanceCrankAngle = useSimulationStore((s) => s.advanceCrankAngle);

  useFrame((_, delta) => {
    if (!isPlaying || speedPercent === 0) return;
    const clampedDelta = Math.min(delta, 0.1);
    const degreesPerSecond = (speedPercent / 100) * 360;
    advanceCrankAngle(degreesPerSecond * clampedDelta);
  });

  const cylinderStates = useMemo(() => {
    return CYLINDERS.map((cyl) => {
      const localAngle = (((crankAngle + cyl.phaseOffset) % 720) + 720) % 720;
      const theta = THREE.MathUtils.degToRad(localAngle);

      const crankPinZ = CRANK_RADIUS * Math.sin(theta);
      const crankPinY = CRANK_RADIUS * Math.cos(theta);

      const wristPinY =
        crankPinY + Math.sqrt(Math.max(0.01, CON_ROD_LENGTH ** 2 - crankPinZ ** 2));

      const rodAngle = Math.atan2(crankPinZ, wristPinY - crankPinY);
      const rodCenterZ = crankPinZ / 2;
      const rodCenterY = (crankPinY + wristPinY) / 2;

      const isSparking = localAngle >= 352 && localAngle <= 375;

      const topDeckY = CRANK_RADIUS + CON_ROD_LENGTH + 0.45;
      const pistonCrownY = wristPinY + 0.32;
      const chamberHeight = Math.max(0.06, topDeckY - pistonCrownY);
      const chamberCenterY = pistonCrownY + chamberHeight / 2;

      const chamberColor = new THREE.Color('#38bdf8');
      let chamberOpacity = 0.2;

      if (localAngle < 180) {
        chamberColor.set('#38bdf8');
        chamberOpacity = 0.15 + (localAngle / 180) * 0.2;
      } else if (localAngle < 360) {
        const t = (localAngle - 180) / 180;
        chamberColor.lerpColors(new THREE.Color('#38bdf8'), new THREE.Color('#f59e0b'), t);
        chamberOpacity = 0.35 + t * 0.25;
      } else if (localAngle < 540) {
        const t = (localAngle - 360) / 180;
        chamberColor.lerpColors(new THREE.Color('#f97316'), new THREE.Color('#71717a'), t);
        chamberOpacity = 0.7 - t * 0.35;
      } else {
        const t = (localAngle - 540) / 180;
        chamberColor.set('#71717a');
        chamberOpacity = 0.3 * (1 - t);
      }

      return {
        ...cyl,
        localAngle,
        theta,
        wristPinY,
        rodAngle,
        rodCenterZ,
        rodCenterY,
        isSparking,
        topDeckY,
        chamberHeight,
        chamberCenterY,
        chamberColor,
        chamberOpacity,
      };
    });
  }, [crankAngle]);

  const mainTheta = THREE.MathUtils.degToRad(crankAngle);

  return (
    <group position={[0, -1.0, 0]}>
      {/* محور اصلی میل‌لنگ سراسری */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 6.8, 24]} />
        <meshStandardMaterial color="#6e737b" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* فلایویل (Flywheel) در انتهای میل‌لنگ */}
      <group position={[-3.55, 0, 0]} rotation={[mainTheta, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.05, 1.05, 0.22, 36]} />
          <meshStandardMaterial color="#3f434a" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* نشانگر چرخش روی فلایویل */}
        <mesh position={[-0.12, 0.65, 0]}>
          <boxGeometry args={[0.04, 0.35, 0.12]} />
          <meshStandardMaterial color="#d97724" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>

      {/* رندر هر ۴ سیلندر */}
      {cylinderStates.map((cyl) => (
        <group key={cyl.id} position={[cyl.x, 0, 0]}>
          {/* بوش سیلندر */}
          <mesh position={[0, 1.65, 0]}>
            <cylinderGeometry
              args={[
                BORE + 0.08,
                BORE + 0.08,
                2.0,
                32,
                1,
                true,
                isCutaway ? Math.PI * 0.2 : 0,
                isCutaway ? Math.PI * 1.6 : Math.PI * 2,
              ]}
            />
            <meshStandardMaterial
              color="#3a3d42"
              metalness={0.7}
              roughness={0.4}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* گاز درون سیلندر */}
          <mesh position={[0, cyl.chamberCenterY, 0]}>
            <cylinderGeometry args={[BORE - 0.02, BORE - 0.02, cyl.chamberHeight, 24]} />
            <meshStandardMaterial
              color={cyl.chamberColor}
              transparent
              opacity={cyl.chamberOpacity}
              depthWrite={false}
            />
          </mesh>

          {/* پیستون */}
          <group position={[0, cyl.wristPinY, 0]}>
            <mesh position={[0, 0.08, 0]} castShadow>
              <cylinderGeometry args={[BORE - 0.02, BORE - 0.02, 0.48, 28]} />
              <meshStandardMaterial color="#b8bec7" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[BORE - 0.01, BORE - 0.01, 0.03, 28]} />
              <meshStandardMaterial color="#1f2124" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>

          {/* شاتون */}
          <group
            position={[0, cyl.rodCenterY, cyl.rodCenterZ]}
            rotation={[cyl.rodAngle, 0, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.16, CON_ROD_LENGTH, 0.2]} />
              <meshStandardMaterial color="#8c929c" metalness={0.82} roughness={0.3} />
            </mesh>
          </group>

          {/* لنگ میل‌لنگ این سیلندر */}
          <group rotation={[cyl.theta, 0, 0]}>
            <mesh position={[0.24, CRANK_RADIUS / 2, 0]}>
              <boxGeometry args={[0.1, CRANK_RADIUS + 0.16, 0.28]} />
              <meshStandardMaterial color="#5c6168" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[-0.24, CRANK_RADIUS / 2, 0]}>
              <boxGeometry args={[0.1, CRANK_RADIUS + 0.16, 0.28]} />
              <meshStandardMaterial color="#5c6168" metalness={0.85} roughness={0.28} />
            </mesh>
            <mesh position={[0, CRANK_RADIUS, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.13, 0.13, 0.44, 16]} />
              <meshStandardMaterial color="#a1a7b0" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>

          {/* شمع و جرقه لحظه‌ای */}
          <group position={[0, cyl.topDeckY + 0.2, 0]}>
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.3, 12]} />
              <meshStandardMaterial color="#e5e7eb" metalness={0.1} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.15, 0]} visible={cyl.isSparking}>
              <sphereGeometry args={[0.14, 14, 14]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}