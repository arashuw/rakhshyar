import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';

export function EspStabilityScene() {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const espActive = useSimulationStore((s) => s.espActive);
  const skidScenario = useSimulationStore((s) => s.skidScenario);

  const chassisGroupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const timeRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isPlaying) {
      timeRef.current += dt;
    }

    const t = timeRef.current;
    const sway = Math.sin(t * 2.8);

    let targetYaw = 0;
    let lateralDrift = 0;

    if (skidScenario === 'oversteer') {
      targetYaw = espActive ? 0.12 + sway * 0.04 : 0.62 + sway * 0.18;
      lateralDrift = espActive ? -0.1 : -0.65;
    } else if (skidScenario === 'understeer') {
      targetYaw = espActive ? -0.1 + sway * 0.03 : -0.45 + sway * 0.12;
      lateralDrift = espActive ? 0.1 : 0.65;
    }

    if (chassisGroupRef.current) {
      chassisGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        chassisGroupRef.current.rotation.y,
        targetYaw,
        0.08
      );
      chassisGroupRef.current.position.x = THREE.MathUtils.lerp(
        chassisGroupRef.current.position.x,
        lateralDrift,
        0.06
      );
    }

    wheelRefs.current.forEach((wheel, idx) => {
      if (!wheel || !isPlaying) return;
      const isBrakedByEsp =
        espActive &&
        ((skidScenario === 'oversteer' && idx === 0) ||
          (skidScenario === 'understeer' && idx === 3));
      wheel.rotation.x += (isBrakedByEsp ? 1.2 : 5.5) * dt;
    });
  });

  const wheelsConfig = [
    {
      id: 'FL',
      pos: [-0.92, -0.15, 1.25] as [number, number, number],
      braked: espActive && skidScenario === 'oversteer',
    },
    { id: 'FR', pos: [0.92, -0.15, 1.25] as [number, number, number], braked: false },
    { id: 'RL', pos: [-0.92, -0.15, -1.25] as [number, number, number], braked: false },
    {
      id: 'RR',
      pos: [0.92, -0.15, -1.25] as [number, number, number],
      braked: espActive && skidScenario === 'understeer',
    },
  ];

  const isUnstable = !espActive && skidScenario !== 'normal';

  return (
    <group position={[0, 0.1, 0]}>
      <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.76, 48, 1, -Math.PI * 0.35, Math.PI * 0.7]} />
        <meshStandardMaterial color="#38bdf8" opacity={0.45} transparent />
      </mesh>

      <group ref={chassisGroupRef}>
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[1.15, 0.16, 2.85]} />
          <meshStandardMaterial
            color={isUnstable ? '#7f1d1d' : '#1e293b'}
            metalness={0.75}
            roughness={0.35}
          />
        </mesh>

        <mesh position={[0, -0.15, 1.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 1.85, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.15, -1.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 1.85, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>

        <mesh position={[0, 0.14, 0.95]} castShadow>
          <boxGeometry args={[0.42, 0.24, 0.34]} />
          <meshStandardMaterial
            color={espActive ? '#34d399' : '#64748b'}
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        {wheelsConfig.map((w, idx) => (
          <group key={w.id} position={w.pos}>
            <mesh
              ref={(el) => {
                wheelRefs.current[idx] = el;
              }}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.38, 0.38, 0.26, 28]} />
              <meshStandardMaterial
                color={w.braked ? '#ef4444' : '#27272a'}
                metalness={0.45}
                roughness={0.55}
              />
            </mesh>

            {w.braked && (
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.45, 0.035, 12, 32]} />
                <meshStandardMaterial
                  color="#f43f5e"
                  emissive="#f43f5e"
                  emissiveIntensity={0.8}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}