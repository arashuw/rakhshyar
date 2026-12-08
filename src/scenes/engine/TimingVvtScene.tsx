import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

const CRANK_TEETH = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);
const CAM_TEETH = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2);
const BELT_LUGS = Array.from({ length: 28 }, (_, i) => i / 28);

export function TimingVvtScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const vvtAdvanceDeg = useSimulationStore((s) => s.vvtAdvanceDeg);
  const timingBeltIntact = useSimulationStore((s) => s.timingBeltIntact);

  const crankGroupRef = useRef<THREE.Group>(null);
  const camOuterRef = useRef<THREE.Group>(null);
  const camPhaserCoreRef = useRef<THREE.Group>(null);
  const valveRef = useRef<THREE.Group>(null);
  const pistonRef = useRef<THREE.Mesh>(null);
  const beltPhaseRef = useRef(0);
  const lugRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // با بالا بردن اسلایدر VVT، دور موتور و سرعت چرخش هم محسوس‌تر می‌شود
    const crankOmega = 2.4 + (vvtAdvanceDeg / 28) * 3.8;

    if (isPlaying) {
      beltPhaseRef.current += crankOmega * dt;
    }

    const crankAngle = beltPhaseRef.current;
    // اغراق بصری کنترل‌شده (۲.۲ برابر) تا جابه‌جایی زاویه فازر نسبت به پولی کاملاً با چشم دیده شود
    const advanceRad = ((vvtAdvanceDeg * 2.2) * Math.PI) / 180;
    const camBaseAngle = timingBeltIntact ? crankAngle * 0.5 : 0;
    const camAngle = camBaseAngle + advanceRad;

    if (crankGroupRef.current) {
      crankGroupRef.current.rotation.z = -crankAngle;
    }
    if (camOuterRef.current) {
      camOuterRef.current.rotation.z = -camBaseAngle;
    }
    if (camPhaserCoreRef.current) {
      camPhaserCoreRef.current.rotation.z = -camAngle;
    }

    // حرکت پیستون
    const pistonY = -1.18 + Math.cos(crankAngle) * 0.36;
    if (pistonRef.current) {
      pistonRef.current.position.y = pistonY;
    }

    // حرکت باز و بسته شدن سوپاپ (وقتی تسمه پاره است سوپاپ در حالت باز قفل می‌شود)
    const camLift = timingBeltIntact
      ? Math.max(0, Math.sin(camAngle)) * 0.42
      : 0.42;
    if (valveRef.current) {
      valveRef.current.position.y = 0.42 - camLift;
    }

    // حرکت تسمه تایم
    BELT_LUGS.forEach((baseT, idx) => {
      const mesh = lugRefs.current[idx];
      if (!mesh) return;
      mesh.visible = timingBeltIntact;
      if (!timingBeltIntact) return;

      const t = (baseT + crankAngle * 0.045) % 1;
      const angle = t * Math.PI * 2;
      const x = Math.cos(angle) * 0.92 - 0.55;
      const y = Math.sin(angle) * 1.48 - 0.05;
      mesh.position.set(x, y, 0);
      mesh.rotation.z = angle + Math.PI / 2;
    });
  });

  const isValvePistonCollision = !timingBeltIntact;

  return (
    <group position={[0.1, 0, 0]} rotation={[0.18, -0.32, 0]}>
      {/* ================= پولی میل‌سوپاپ + فازر VVT (بالا - قطر ۲x) ================= */}
      <group position={[-0.55, 0.85, 0]}>
        {/* حلقه بیرونی آبی + نشانگر مبنا روی پولی */}
        <group ref={camOuterRef}>
          <mesh>
            <torusGeometry args={[0.88, 0.09, 14, 48]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* نشانگر سفید مبنا روی حلقه بیرونی */}
          <mesh position={[0, 0.88, 0.14]}>
            <boxGeometry args={[0.08, 0.22, 0.08]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
          </mesh>
          {CAM_TEETH.map((a, i) => (
            <group key={`cam-t-${i}`} rotation={[0, 0, a]}>
              <mesh position={[0, 0.98, 0]}>
                <boxGeometry args={[0.07, 0.08, 0.28]} />
                <meshStandardMaterial color="#38bdf8" metalness={0.82} roughness={0.25} />
              </mesh>
            </group>
          ))}
        </group>

        {/* هسته داخلی بنفش (فازر VVT) + نشانگر نارنجی برای دیدن اختلاف زاویه */}
        <group ref={camPhaserCoreRef}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.56, 0.56, 0.34, 32]} />
            <meshStandardMaterial color="#a78bfa" metalness={0.75} roughness={0.28} />
          </mesh>
          {/* نشانگر نارنجی روی هسته فازر (با تغییر اسلایدر از نشانگر سفید جلو می‌زند) */}
          <mesh position={[0, 0.46, 0.2]}>
            <boxGeometry args={[0.08, 0.24, 0.08]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.5} />
          </mesh>
          {[0, 1, 2, 3].map((spoke) => (
            <group key={`vane-${spoke}`} rotation={[0, 0, (spoke * Math.PI) / 2]}>
              <mesh position={[0, 0.65, 0]}>
                <boxGeometry args={[0.1, 0.32, 0.24]} />
                <meshStandardMaterial color="#c4b5fd" metalness={0.8} roughness={0.25} />
              </mesh>
            </group>
          ))}
          <mesh position={[1.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.14, 0.14, 2.2, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[2.0, 0.08, 0]} scale={[1, 1.45, 1]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.2, 0.26, 24]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* ================= پولی میل‌لنگ (پایین - قطر ۱x و سرعت ۲x) ================= */}
      <group position={[-0.55, -0.95, 0]} ref={crankGroupRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.44, 0.44, 0.34, 28]} />
          <meshStandardMaterial color="#d97724" metalness={0.8} roughness={0.25} />
        </mesh>
        {CRANK_TEETH.map((a, i) => (
          <group key={`crank-t-${i}`} rotation={[0, 0, a]}>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[0.07, 0.08, 0.28]} />
              <meshStandardMaterial color="#d97724" metalness={0.82} roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh position={[1.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.16, 2.0, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
        </mesh>
      </group>

      {/* ================= تسمه تایم ================= */}
      {BELT_LUGS.map((_, i) => (
        <mesh
          key={`belt-lug-${i}`}
          ref={(el) => {
            lugRefs.current[i] = el;
          }}
        >
          <boxGeometry args={[0.12, 0.24, 0.32]} />
          <meshStandardMaterial color="#334155" metalness={0.3} roughness={0.7} />
        </mesh>
      ))}

      {/* ================= سوپاپ و پیستون سمت راست ================= */}
      <group position={[1.45, 0, 0]}>
        <mesh position={[0, 0.62, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.45, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.3} />
        </mesh>

        <group ref={valveRef} position={[0, 0.42, 0]}>
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 14]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <cylinderGeometry args={[0.24, 0.18, 0.08, 24]} />
            <meshStandardMaterial
              color={timingBeltIntact ? '#34d399' : '#ef4444'}
              emissive={timingBeltIntact ? '#000000' : '#ef4444'}
              emissiveIntensity={timingBeltIntact ? 0 : 0.7}
              metalness={0.75}
              roughness={0.25}
            />
          </mesh>
        </group>

        <mesh ref={pistonRef} position={[0, -1.18, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.46, 28]} />
          <meshStandardMaterial
            color={isValvePistonCollision ? '#fca5a5' : '#94a3b8'}
            metalness={0.82}
            roughness={0.28}
          />
        </mesh>
      </group>
    </group>
  );
}