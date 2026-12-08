import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function SteeringSystemScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const steeringPercent = useSimulationStore((s) => s.steeringPercent);
  const steeringAssistType = useSimulationStore((s) => s.steeringAssistType);

  const assistPulseRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  // چرخش چرخ‌های جلو بر اساس زاویه فرمان (حداکثر حدود ۳۲ درجه)
  const wheelYaw = -(steeringPercent / 100) * 0.56;
  const rackOffsetX = (steeringPercent / 100) * 0.45;
  const assistStrength = Math.abs(steeringPercent) / 100;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isPlaying) {
      phaseRef.current = (phaseRef.current + (1.2 + assistStrength * 3.5) * dt) % 1;
    }

    if (assistPulseRef.current) {
      assistPulseRef.current.visible = assistStrength > 0.05;
      assistPulseRef.current.position.set(
        rackOffsetX + Math.sin(phaseRef.current * Math.PI * 2) * 0.35,
        -0.45,
        0.18
      );
    }
  });

  const isEps = steeringAssistType === 'eps';
  const assistColor = isEps ? '#38bdf8' : '#d97724';

  return (
    <group position={[0, 0.15, 0]}>
      {/* ================= ستون و غربیلک فرمان (بالا) ================= */}
      <group position={[0, 1.05, 0.35]} rotation={[-wheelYaw * 0.8, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.52, 0.065, 16, 36]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.5} />
        </mesh>
        {/* میله ستون فرمان به سمت جعبه‌فرمان */}
        <mesh position={[0, -0.75, -0.25]} rotation={[0.32, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 1.55, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* ================= جعبه‌فرمان شانه‌ای و سیستم کمکی (وسط پایین) ================= */}
      <group position={[0, -0.45, 0]}>
        {/* بدنه جعبه‌فرمان */}
        <mesh castShadow>
          <boxGeometry args={[1.65, 0.26, 0.26]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.35} />
        </mesh>

        {/* میله کشویی شانه‌ای (Rack) */}
        <mesh position={[rackOffsetX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 2.55, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* واحد کمکی: موتور برقی EPS یا پمپ هیدرولیک */}
        <mesh position={[isEps ? 0.45 : -0.62, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.36, 20]} />
          <meshStandardMaterial
            color={assistColor}
            emissive={assistColor}
            emissiveIntensity={0.35}
            metalness={0.6}
            roughness={0.3}
          />
        </mesh>

        {/* نشانگر پالس نیروی کمکی */}
        <mesh ref={assistPulseRef} position={[0, 0, 0.18]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshStandardMaterial color="#fef08a" emissive={assistColor} emissiveIntensity={1.1} />
        </mesh>
      </group>

      {/* ================= چرخ چپ (چپ) ================= */}
      <group position={[-1.75, -0.45, 0]} rotation={[0, wheelYaw, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.65, 0.65, 0.34, 28]} />
          <meshStandardMaterial color="#18191b" roughness={0.85} metalness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.36, 24]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* ================= چرخ راست (راست) ================= */}
      <group position={[1.75, -0.45, 0]} rotation={[0, wheelYaw, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.65, 0.65, 0.34, 28]} />
          <meshStandardMaterial color="#18191b" roughness={0.85} metalness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.36, 24]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}