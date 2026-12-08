import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const ROTOR_SLOTS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2);

export function ChargingEcuScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const engineRpmPercent = useSimulationStore((s) => s.engineRpmPercent);
  const electricalLoadPercent = useSimulationStore((s) => s.electricalLoadPercent);
  const setElectricalTelemetry = useSimulationStore((s) => s.setElectricalTelemetry);

  const rotorRef = useRef<THREE.Group>(null);
  const pulse1Ref = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);
  const pulsePhaseRef = useRef(0);
  const currentVoltageRef = useRef(14.1);
  const timerRef = useRef(0);

  // ظرفیت تولید دینام با افزایش دور موتور بالا می‌رود؛ بار الکتریکی زیاد در دور پایین باعث افت ولتاژ می‌شود
  const alternatorOutput = 0.25 + (engineRpmPercent / 100) * 1.15;
  const loadDemand = 0.2 + (electricalLoadPercent / 100) * 1.1;
  const netBalance = alternatorOutput - loadDemand;
  const isChargingOk = netBalance >= -0.05;
  const targetVoltage = isChargingOk
    ? Math.min(14.4, 13.7 + Math.min(0.7, netBalance * 0.65))
    : Math.max(11.6, 12.6 + netBalance * 0.9);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (isPlaying) {
      const spinSpeed = 1.2 + (engineRpmPercent / 100) * 14;
      if (rotorRef.current) {
        rotorRef.current.rotation.z -= spinSpeed * dt;
      }

      // حرکت پالس جریان در مسیر دینام -> ECU و مصرف‌کننده‌ها
      const flowSpeed = Math.max(0.35, alternatorOutput * 1.6);
      pulsePhaseRef.current = (pulsePhaseRef.current + flowSpeed * dt) % 1;
    }

    const p1 = pulsePhaseRef.current;
    const p2 = (pulsePhaseRef.current + 0.5) % 1;

    // مسیر افقی از دینام (x = -1.7) به سمت ماژول ECU (x = 1.6)
    if (pulse1Ref.current) {
      pulse1Ref.current.position.set(-1.5 + p1 * 3.0, 0.65, 0.12);
    }
    if (pulse2Ref.current) {
      pulse2Ref.current.position.set(-1.5 + p2 * 3.0, 0.65, 0.12);
    }

    currentVoltageRef.current = THREE.MathUtils.lerp(
      currentVoltageRef.current,
      targetVoltage,
      dt * 4
    );

    timerRef.current += dt;
    if (timerRef.current >= 0.12) {
      timerRef.current = 0;
      setElectricalTelemetry(Number(currentVoltageRef.current.toFixed(1)), isChargingOk);
    }
  });

  const statusColor = isChargingOk ? '#22c55e' : '#ef4444';

  return (
    <group position={[0, 0.05, 0]}>
      {/* ================= دینام (Alternator - چپ) ================= */}
      <group position={[-1.85, 0.45, 0]}>
        {/* بدنه آلومینیومی دینام */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.78, 0.78, 0.95, 28]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* سیم‌پیچ مسی استاتور */}
        <mesh position={[0, 0, 0.25]}>
          <torusGeometry args={[0.56, 0.11, 12, 32]} />
          <meshStandardMaterial color="#d97724" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* روتور دوار داخلی */}
        <group ref={rotorRef} position={[0, 0, 0.52]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.22, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
          </mesh>
          {ROTOR_SLOTS.map((angle, i) => (
            <group key={i} rotation={[0, 0, angle]}>
              <mesh position={[0, 0.34, 0]}>
                <boxGeometry args={[0.08, 0.18, 0.16]} />
                <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ================= باتری ۱۲ ولت (پایین چپ) ================= */}
      <group position={[-1.85, -1.15, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.35, 0.85, 0.8]} />
          <meshStandardMaterial color="#272a30" metalness={0.3} roughness={0.6} />
        </mesh>
        {/* سرقطب مثبت (+) قرمز و منفی (-) آبی */}
        <mesh position={[-0.38, 0.52, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.22, 16]} />
          <meshStandardMaterial color="#ef4444" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.38, 0.52, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.22, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.35} />
        </mesh>
      </group>

      {/* ================= کابل‌های اصلی و پالس جریان ================= */}
      <mesh position={[-1.85, -0.32, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.95, 12]} />
        <meshStandardMaterial color="#ef4444" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 3.0, 12]} />
        <meshStandardMaterial color={statusColor} emissive={statusColor} emissiveIntensity={0.35} />
      </mesh>

      <mesh ref={pulse1Ref} position={[-1.5, 0.65, 0.12]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.9} />
      </mesh>
      <mesh ref={pulse2Ref} position={[0, 0.65, 0.12]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.9} />
      </mesh>

      {/* ================= یونیت ECU (راست بالا) ================= */}
      <group position={[1.75, 0.65, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.25, 1.05, 0.45]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* نشانگر وضعیت مدار شارژ روی ECU */}
        <mesh position={[0, 0, 0.25]}>
          <sphereGeometry args={[0.16, 18, 18]} />
          <meshStandardMaterial
            color={statusColor}
            emissive={statusColor}
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>

      {/* ================= مصرف‌کننده‌های برقی (راست پایین) ================= */}
      <group position={[1.75, -1.15, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.25, 0.82, 0.65]} />
          <meshStandardMaterial color="#202225" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.35]}>
          <boxGeometry args={[0.95, 0.45, 0.08]} />
          <meshStandardMaterial
            color={electricalLoadPercent > 70 ? '#d97724' : '#38bdf8'}
            emissive={electricalLoadPercent > 70 ? '#d97724' : '#38bdf8'}
            emissiveIntensity={0.2 + (electricalLoadPercent / 100) * 0.7}
          />
        </mesh>
      </group>
    </group>
  );
}