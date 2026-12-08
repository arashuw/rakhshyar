import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function BrakeBoosterHandbrakeScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const brakePedalPercent = useSimulationStore((s) => s.brakePedalPercent);
  const handbrakeEngaged = useSimulationStore((s) => s.handbrakeEngaged);

  const wheelRef = useRef<THREE.Group>(null);
  const fluidPulseRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  const pedalRatio = brakePedalPercent / 100;
  // وقتی ترمز دستی کشیده باشد یا فشار پدال ترمز زیاد باشد، چرخ متوقف می‌شود
  const wheelSpinSpeed = handbrakeEngaged ? 0 : Math.max(0, 4.2 * (1 - pedalRatio * 0.95));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!isPlaying) return;

    if (wheelRef.current && wheelSpinSpeed > 0) {
      wheelRef.current.rotation.z -= wheelSpinSpeed * dt;
    }

    if (pedalRatio > 0.05 || handbrakeEngaged) {
      phaseRef.current = (phaseRef.current + (1.4 + pedalRatio * 3) * dt) % 1;
    }

    if (fluidPulseRef.current) {
      const hasPressure = pedalRatio > 0.05;
      fluidPulseRef.current.visible = hasPressure;
      if (hasPressure) {
        fluidPulseRef.current.position.set(-1.35 + phaseRef.current * 2.55, 0.2, 0.14);
      }
    }
  });

  return (
    <group position={[0, 0.1, 0]}>
      {/* ================= بوستر خلأ و مخزن روغن ترمز (چپ) ================= */}
      <group position={[-1.75, 0.2, 0]}>
        {/* مخزن روغن ترمز روی پمپ */}
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[0.55, 0.32, 0.36]} />
          <meshStandardMaterial
            color="#f59e0b"
            transparent
            opacity={0.75}
            roughness={0.2}
          />
        </mesh>

        {/* محفظه دیافراگم بوستر ترمز */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.68, 0.68, 0.58, 28]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* پمپ ترمز جلو بوستر */}
        <mesh position={[0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.42, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* لوله فشار روغن ترمز */}
      <mesh position={[-0.15, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 1.95, 12]} />
        <meshStandardMaterial
          color={pedalRatio > 0.05 ? '#ef4444' : '#475569'}
          emissive={pedalRatio > 0.05 ? '#ef4444' : '#000000'}
          emissiveIntensity={pedalRatio > 0.05 ? 0.35 : 0}
        />
      </mesh>

      {/* پالس فشار روغن */}
      <mesh ref={fluidPulseRef} position={[-1.35, 0.2, 0.14]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#fecaca" emissive="#ef4444" emissiveIntensity={1.1} />
      </mesh>

      {/* ================= مکانیزم ترمز دستی و کابل (پایین وسط) ================= */}
      <group position={[0.1, -1.05, 0]}>
        {/* اهرم ترمز دستی */}
        <mesh
          position={[0, 0.15, 0]}
          rotation={[0, 0, handbrakeEngaged ? 0.55 : -0.15]}
          castShadow
        >
          <boxGeometry args={[0.82, 0.12, 0.14]} />
          <meshStandardMaterial
            color={handbrakeEngaged ? '#ef4444' : '#64748b'}
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
        {/* کابل ترمز دستی به سمت چرخ */}
        <mesh position={[0.85, 0.22, 0]} rotation={[0, 0, 0.25]}>
          <cylinderGeometry args={[0.025, 0.025, 1.25, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* ================= چرخ و کالیپر قفل‌شونده (راست) ================= */}
      <group position={[1.75, 0.05, 0]}>
        <group ref={wheelRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.78, 0.34, 28]} />
            <meshStandardMaterial color="#18191b" roughness={0.85} metalness={0.1} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.36, 28]} />
            <meshStandardMaterial
              color={handbrakeEngaged || pedalRatio > 0.7 ? '#ef4444' : '#94a3b8'}
              metalness={0.8}
              roughness={0.28}
            />
          </mesh>
        </group>

        {/* کالیپر / قفل ترمز */}
        <mesh position={[0.56, 0.35, 0]} castShadow>
          <boxGeometry args={[0.26, 0.42, 0.42]} />
          <meshStandardMaterial
            color={handbrakeEngaged ? '#ef4444' : '#d97724'}
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}