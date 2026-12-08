import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const FAN_BLADES = Array.from({ length: 7 }, (_, i) => (i / 7) * Math.PI * 2);

export function CoolingSystemScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const coolantTempC = useSimulationStore((s) => s.coolantTempC);
  const thermostatStuckClosed = useSimulationStore((s) => s.thermostatStuckClosed);

  const fanRef = useRef<THREE.Group>(null);
  const flowPulseRef = useRef<THREE.Mesh>(null);
  const phaseRef = useRef(0);

  // ترموستات استاندارد معمولاً در حدود ۸۲ تا ۸۹ درجه باز می‌شود
  const isThermostatOpen = !thermostatStuckClosed && coolantTempC >= 85;
  // فن دور کند معمولاً حوالی ۹۵ درجه و فن دور تند حوالی ۱۰۲ درجه روشن می‌شود
  const fanSpeed = coolantTempC >= 102 ? 15 : coolantTempC >= 95 ? 7.5 : 0;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (isPlaying) {
      if (fanRef.current && fanSpeed > 0) {
        fanRef.current.rotation.z -= fanSpeed * dt;
      }
      phaseRef.current = (phaseRef.current + 1.4 * dt) % 1;
    }

    if (flowPulseRef.current) {
      const p = phaseRef.current;
      if (isThermostatOpen) {
        // گردش بزرگ: حرکت از بلوک موتور (چپ) به رادیاتور (راست) و برگشت پایین
        if (p < 0.45) {
          flowPulseRef.current.position.set(-1.5 + (p / 0.45) * 3.1, 0.65, 0.14);
        } else if (p < 0.55) {
          flowPulseRef.current.position.set(1.6, 0.65 - ((p - 0.45) / 0.1) * 1.4, 0.14);
        } else {
          flowPulseRef.current.position.set(1.6 - ((p - 0.55) / 0.45) * 3.1, -0.75, 0.14);
        }
      } else {
        // گردش کوتاه داخلی در اطراف بلوک موتور
        flowPulseRef.current.position.set(-1.55, -0.55 + Math.sin(p * Math.PI * 2) * 0.75, 0.14);
      }
    }
  });

  const tempColor =
    coolantTempC >= 102 ? '#ef4444' : coolantTempC >= 85 ? '#f59e0b' : '#38bdf8';

  return (
    <group position={[0, 0.05, 0]}>
      {/* ================= بلوک موتور و واترپمپ (چپ) ================= */}
      <group position={[-1.65, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.35, 1.55, 0.95]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* ترموستات روی خروجی آب موتور */}
        <mesh position={[0.72, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.35, 20]} />
          <meshStandardMaterial
            color={isThermostatOpen ? '#22c55e' : '#ef4444'}
            emissive={isThermostatOpen ? '#22c55e' : '#ef4444'}
            emissiveIntensity={0.45}
          />
        </mesh>
      </group>

      {/* ================= لوله‌های رفت و برگشت آب ================= */}
      <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 12]} />
        <meshStandardMaterial
          color={isThermostatOpen ? tempColor : '#475569'}
          emissive={isThermostatOpen ? tempColor : '#000000'}
          emissiveIntensity={isThermostatOpen ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, -0.75, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 12]} />
        <meshStandardMaterial color={isThermostatOpen ? '#38bdf8' : '#475569'} />
      </mesh>

      {/* پالس جریان آب */}
      <mesh ref={flowPulseRef} position={[-1.5, 0.65, 0.14]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={0.9} />
      </mesh>

      {/* ================= رادیاتور و پروانه فن (راست) ================= */}
      <group position={[1.75, -0.05, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.45, 1.85, 1.45]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* پروانه فن رادیاتور */}
        <group ref={fanRef} position={[-0.3, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.16, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
          </mesh>
          {FAN_BLADES.map((angle, idx) => (
            <group key={idx} rotation={[0, 0, angle]}>
              <mesh position={[0, 0.44, 0]}>
                <boxGeometry args={[0.18, 0.52, 0.04]} />
                <meshStandardMaterial
                  color={fanSpeed > 10 ? '#ef4444' : fanSpeed > 0 ? '#f59e0b' : '#64748b'}
                  metalness={0.4}
                  roughness={0.45}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}