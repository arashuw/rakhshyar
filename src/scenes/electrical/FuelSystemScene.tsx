import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function FuelSystemScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const fuelMode = useSimulationStore((s) => s.fuelMode);

  const pulseRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  const isPetrol = fuelMode === 'petrol';
  const activeColor = isPetrol ? '#f59e0b' : '#38bdf8';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isPlaying) {
      phaseRef.current = (phaseRef.current + 1.5 * dt) % 1;
    }

    if (pulseRef.current) {
      const p = phaseRef.current;
      const startY = isPetrol ? 0.65 : -0.65;
      if (p < 0.7) {
        const t = p / 0.7;
        pulseRef.current.position.set(-1.65 + t * 1.65, startY, 0.14);
      } else {
        const t = (p - 0.7) / 0.3;
        pulseRef.current.position.set(0, startY + (0 - startY) * t, 0.14);
      }
    }
  });

  return (
    <group position={[0, 0.05, 0]}>
      {/* ================= مسیر بالایی: مخزن و پمپ بنزین ================= */}
      <group position={[-1.85, 0.65, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.95, 0.62, 0.7]} />
          <meshStandardMaterial
            color={isPetrol ? '#d97724' : '#334155'}
            metalness={0.5}
            roughness={0.4}
          />
        </mesh>
      </group>

      <mesh position={[-0.8, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.35, 12]} />
        <meshStandardMaterial
          color={isPetrol ? '#f59e0b' : '#475569'}
          emissive={isPetrol ? '#f59e0b' : '#000000'}
          emissiveIntensity={isPetrol ? 0.35 : 0}
        />
      </mesh>

      {/* ================= مسیر پایینی: مخزن و رگلاتور گاز CNG ================= */}
      <group position={[-1.85, -0.65, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 1.15, 24]} />
          <meshStandardMaterial
            color={!isPetrol ? '#0284c7' : '#334155'}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
      </group>

      <mesh position={[-0.8, -0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 1.35, 12]} />
        <meshStandardMaterial
          color={!isPetrol ? '#38bdf8' : '#475569'}
          emissive={!isPetrol ? '#38bdf8' : '#000000'}
          emissiveIntensity={!isPetrol ? 0.35 : 0}
        />
      </mesh>

      {/* ================= شیر سوئیچ / ریل سوخت (مرکز) ================= */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.55, 1.55, 0.45]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* پالس حرکت سوخت */}
      <mesh ref={pulseRef} position={[-1.65, 0.65, 0.14]}>
        <sphereGeometry args={[0.095, 14, 14]} />
        <meshStandardMaterial color="#fef08a" emissive={activeColor} emissiveIntensity={1.0} />
      </mesh>

      {/* ================= منیفولد ورودی و انژکتورها (راست) ================= */}
      <group position={[1.75, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.15, 0.85, 0.85]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
        </mesh>
        <mesh position={[-0.65, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 1.25, 12]} />
          <meshStandardMaterial
            color={activeColor}
            emissive={activeColor}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>
    </group>
  );
}