import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function CvtGearboxScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const cvtRatioPercent = useSimulationStore((s) => s.cvtRatioPercent);

  const primaryPulleyRef = useRef<THREE.Group>(null);
  const secondaryPulleyRef = useRef<THREE.Group>(null);

  // t = 0: شروع حرکت (گشتاور بالا / پولی ورودی کوچک، پولی خروجی بزرگ)
  // t = 1: سرعت بالا / اوردرایو (پولی ورودی بزرگ، پولی خروجی کوچک)
  const t = cvtRatioPercent / 100;
  const primaryRadius = 0.45 + t * 0.42;
  const secondaryRadius = 0.87 - t * 0.42;
  const inputSpeed = 4.2;
  const outputSpeed = inputSpeed * (primaryRadius / secondaryRadius);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!isPlaying) return;

    if (primaryPulleyRef.current) {
      primaryPulleyRef.current.rotation.z -= inputSpeed * dt;
    }
    if (secondaryPulleyRef.current) {
      secondaryPulleyRef.current.rotation.z -= outputSpeed * dt;
    }
  });

  return (
    <group position={[0, 0.1, 0]}>
      {/* ================= پولی ورودی / محرک (چپ) ================= */}
      <group ref={primaryPulleyRef} position={[-1.45, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[primaryRadius, primaryRadius, 0.42, 32]} />
          <meshStandardMaterial color="#d97724" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 18]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* ================= پولی خروجی / متحرک (راست) ================= */}
      <group ref={secondaryPulleyRef} position={[1.45, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[secondaryRadius, secondaryRadius, 0.42, 32]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 18]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* ================= تسمه / زنجیر فولادی رابط ================= */}
      <mesh position={[0, primaryRadius, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 2.9, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
      </mesh>
      <mesh position={[0, -primaryRadius, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 2.9, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
      </mesh>
    </group>
  );
}