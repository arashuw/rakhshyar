import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function MacPhersonScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const roadType = useSimulationStore((s) => s.roadType);
  const damperHealthPercent = useSimulationStore((s) => s.damperHealthPercent);

  const wheelAssemblyRef = useRef<THREE.Group>(null);
  const tireMeshRef = useRef<THREE.Group>(null);
  const bodyChassisRef = useRef<THREE.Group>(null);
  const controlArmRef = useRef<THREE.Group>(null);
  const springGroupRef = useRef<THREE.Group>(null);
  const damperTubeRef = useRef<THREE.Mesh>(null);
  const bumpMeshRef = useRef<THREE.Mesh>(null);

  // متغیرهای فیزیک فنر و کمک‌فنر (جرم بدنه و سرعت عمودی آن)
  const timeRef = useRef(0);
  const bodyYRef = useRef(0);
  const bodyVelRef = useRef(0);

  // ساخت هندسه فنر لول مارپیچ (Helix) یک بار برای رندر ۶۰ فریم روان
  const springGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const turns = 6.5;
    const height = 1.6;
    const radius = 0.34;
    const segments = 140;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * turns * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 140, 0.055, 10, false);
  }, []);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const dt = Math.min(delta, 0.05);
    timeRef.current += dt;

    // محاسبه ارتفاع سطح جاده زیر چرخ بر اساس نوع جاده
    let roadHeight = 0;
    let bumpZ = -10;

    if (roadType === 'bump') {
      const cycle = (timeRef.current * 1.4) % 4.5;
      bumpZ = (cycle - 2.25) * 3.0;
      const dist = Math.abs(bumpZ);
      if (dist < 0.75) {
        roadHeight = Math.cos((dist / 0.75) * (Math.PI / 2)) * 0.52;
      }
    } else if (roadType === 'rough') {
      roadHeight =
        Math.sin(timeRef.current * 6.5) * 0.16 +
        Math.sin(timeRef.current * 13.2) * 0.09 +
        0.12;
    }

    // مدل فیزیکی فنر و کمک‌فنر (قانون هوک + میرایی ویسکوز)
    const springK = 36; // سختی فنر لول
    const dampingC = 1.2 + (damperHealthPercent / 100) * 10.5; // ضریب میرایی کمک‌فنر

    const compression = roadHeight - bodyYRef.current;
    const force = springK * compression - dampingC * bodyVelRef.current;
    bodyVelRef.current += force * dt;
    bodyYRef.current += bodyVelRef.current * dt;

    // محدود کردن حرکت بدنه در بازه واقعی
    bodyYRef.current = THREE.MathUtils.clamp(bodyYRef.current, -0.45, 0.65);

    const wheelY = roadHeight;
    const bodyY = bodyYRef.current;

    // به‌روزرسانی موقعیت چرخ و سگ‌دست
    if (wheelAssemblyRef.current) {
      wheelAssemblyRef.current.position.y = -0.8 + wheelY;
    }

    // چرخش تایر روی جاده
    if (tireMeshRef.current) {
      tireMeshRef.current.rotation.x -= dt * 3.2;
    }

    // به‌روزرسانی موقعیت بدنه و سرکمک
    if (bodyChassisRef.current) {
      bodyChassisRef.current.position.y = bodyY;
    }

    // زاویه لولایی طبق (Lower Control Arm) بین شاسی و سگ‌دست
    if (controlArmRef.current) {
      const armDeltaY = wheelY - bodyY;
      controlArmRef.current.position.y = -1.15 + bodyY;
      controlArmRef.current.rotation.z = Math.atan2(armDeltaY, 1.75);
    }

    // جمع و باز شدن فنر لول بین سگ‌دست و سرکمک
    const strutBottomY = -0.25 + wheelY;
    const strutTopY = 1.45 + bodyY;
    const currentStrutLen = Math.max(0.75, strutTopY - strutBottomY);

    if (springGroupRef.current) {
      springGroupRef.current.position.y = strutBottomY;
      springGroupRef.current.scale.y = currentStrutLen / 1.6;
    }

    // حرکت پوسته پایینی کمک‌فنر همراه با چرخ
    if (damperTubeRef.current) {
      damperTubeRef.current.position.y = -0.45 + wheelY;
    }

    // حرکت دست‌انداز روی جاده
    if (bumpMeshRef.current) {
      bumpMeshRef.current.visible = roadType === 'bump';
      bumpMeshRef.current.position.z = bumpZ;
    }
  });

  return (
    <group position={[0, -0.15, 0]} rotation={[0, -0.35, 0]}>
      {/* ================= بدنه و شاسی خودرو (متحرک با فنربندی) ================= */}
      <group ref={bodyChassisRef}>
        {/* برج کمک‌فنر / سرکمک (Strut Tower) */}
        <mesh position={[0.45, 1.55, 0]}>
          <cylinderGeometry args={[0.46, 0.52, 0.22, 28]} />
          <meshStandardMaterial color="#3f434a" metalness={0.78} roughness={0.35} />
        </mesh>

        {/* تیرچه شاسی و رام زیرموتور (Subframe) */}
        <mesh position={[-1.4, -0.1, 0]}>
          <boxGeometry args={[0.45, 3.2, 0.7]} />
          <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.45} />
        </mesh>
        <mesh position={[-0.45, 1.55, 0]}>
          <boxGeometry args={[1.9, 0.18, 0.6]} />
          <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.45} />
        </mesh>

        {/* میله کرومی کمک‌فنر (Piston Rod) متصل به سرکمک */}
        <mesh position={[0.45, 0.65, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 1.8, 20]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
        </mesh>
      </group>

      {/* ================= طبق (Lower Control Arm) ================= */}
      <group ref={controlArmRef} position={[-1.2, -1.15, 0]}>
        {/* بوش اتصال طبق به رام شاسی */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.45, 16]} />
          <meshStandardMaterial color="#d97724" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* بازوی فلزی طبق */}
        <mesh position={[0.88, 0, 0]}>
          <boxGeometry args={[1.75, 0.14, 0.32]} />
          <meshStandardMaterial color="#525760" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* سیبک طبق (Ball Joint) در سر بیرونی */}
        <mesh position={[1.72, 0.06, 0]}>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* ================= پوسته کمک‌فنر و فنر لول ================= */}
      {/* پوسته پایینی کمک‌فنر (Damper Tube) */}
      <mesh ref={damperTubeRef} position={[0.45, -0.45, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 1.35, 24]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* فنر لول (Coil Spring) با انیمیشن جمع و باز شدن */}
      <group ref={springGroupRef} position={[0.45, -0.25, 0]}>
        <mesh geometry={springGeometry} castShadow>
          <meshStandardMaterial color="#d97724" metalness={0.65} roughness={0.32} />
        </mesh>
      </group>

      {/* ================= چرخ، دیسک ترمز و سگ‌دست ================= */}
      <group ref={wheelAssemblyRef} position={[0.55, -0.8, 0]}>
        {/* سگ‌دست (Steering Knuckle) */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.38, 0.72, 0.36]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
        </mesh>

        {/* مجموعه چرخان تایر و رینگ */}
        <group ref={tireMeshRef} position={[0.68, 0, 0]}>
          {/* تایر لاستیکی */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.05, 1.05, 0.48, 36]} />
            <meshStandardMaterial color="#1f2124" metalness={0.15} roughness={0.85} />
          </mesh>
          {/* رینگ آلومینیومی */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.68, 0.68, 0.5, 24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* نشانگر چرخش روی رینگ */}
          <mesh position={[0.26, 0.35, 0]}>
            <boxGeometry args={[0.04, 0.48, 0.1]} />
            <meshStandardMaterial color="#d97724" metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      </group>

      {/* ================= سطح جاده و دست‌انداز ================= */}
      <group position={[0.6, -1.9, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[4.5, 0.1, 7.5]} />
          <meshStandardMaterial color="#1e2024" metalness={0.1} roughness={0.9} />
        </mesh>
        {/* دست‌انداز شهری متحرک */}
        <mesh ref={bumpMeshRef} position={[0.65, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 1.3, 20, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#d97724" metalness={0.2} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}