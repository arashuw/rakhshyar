import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulationStore } from '../../store/useSimulationStore';
import { IRANIAN_ENGINES } from '../../data/engines/iranianEngines';

const CON_ROD_LENGTH = 2.15;

const INTAKE_COLOR = new THREE.Color('#38bdf8');
const COMPRESSION_COLOR = new THREE.Color('#f59e0b');
const COMBUSTION_COLOR = new THREE.Color('#f97316');
const EXHAUST_COLOR = new THREE.Color('#71717a');

interface FourStrokeEngineSceneProps {
  onSceneReady?: () => void;
}

export function FourStrokeEngineScene({ onSceneReady }: FourStrokeEngineSceneProps) {
  const activeEngineId = useSimulationStore((s) => s.activeEngineId);
  const crankAngle = useSimulationStore((s) => s.crankAngle);
  const speedPercent = useSimulationStore((s) => s.speedPercent);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const isCutaway = useSimulationStore((s) => s.isCutaway);
  const selectedPartId = useSimulationStore((s) => s.selectedPartId);
  const advanceCrankAngle = useSimulationStore((s) => s.advanceCrankAngle);

  const engine = IRANIAN_ENGINES[activeEngineId];
  const sparkRef = useRef<THREE.Mesh>(null);
  const chamberMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hasNotifiedReadyRef = useRef(false);

  useEffect(() => {
    hasNotifiedReadyRef.current = false;
  }, [onSceneReady]);

  useFrame((_, delta) => {
    if (!hasNotifiedReadyRef.current) {
      hasNotifiedReadyRef.current = true;
      onSceneReady?.();
    }

    if (!isPlaying || speedPercent === 0) return;
    const clampedDelta = Math.min(delta, 0.1);
    const degreesPerSecond = (speedPercent / 100) * 360;
    advanceCrankAngle(degreesPerSecond * clampedDelta);
  });

  const kinematics = useMemo(() => {
    const crankRadius = engine.visualCrankRadius;
    const bore = engine.visualBore;
    const compressionGap = engine.visualCompressionGap;

    const normalizedAngle = ((crankAngle % 720) + 720) % 720;
    const theta = THREE.MathUtils.degToRad(normalizedAngle);
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const crankPinX = crankRadius * sinT;
    const crankPinY = crankRadius * cosT;

    const wristPinY =
      crankPinY + Math.sqrt(Math.max(0.01, CON_ROD_LENGTH ** 2 - crankPinX ** 2));

    const rodAngle = Math.atan2(crankPinX, wristPinY - crankPinY);
    const rodCenterX = crankPinX / 2;
    const rodCenterY = (crankPinY + wristPinY) / 2;

    const cvvtAdvanceDeg = engine.hasCvvt ? Math.max(0, ((speedPercent - 20) / 80) * 24) : 0;
    const intakeEffectiveAngle = (normalizedAngle + cvvtAdvanceDeg) % 720;

    const camAngleRad = theta / 2;
    const intakeCamAngleRad = THREE.MathUtils.degToRad(intakeEffectiveAngle) / 2;

    let intakeLift = 0;
    if (intakeEffectiveAngle >= 0 && intakeEffectiveAngle <= 185) {
      intakeLift = Math.sin((intakeEffectiveAngle / 185) * Math.PI) * 0.28;
    }

    let exhaustLift = 0;
    if (normalizedAngle >= 535 && normalizedAngle <= 720) {
      exhaustLift = Math.sin(((normalizedAngle - 535) / 185) * Math.PI) * 0.28;
    }

    const isSparking = normalizedAngle >= 355 && normalizedAngle <= 378;

    const topDeckY = crankRadius + CON_ROD_LENGTH + compressionGap;
    const pistonCrownY = wristPinY + 0.42;
    const chamberHeight = Math.max(0.08, topDeckY - pistonCrownY);
    const chamberCenterY = pistonCrownY + chamberHeight / 2;

    const chamberColor = new THREE.Color();
    let chamberOpacity = 0.25;
    let emissiveIntensity = 0.12;
    let combustionLightIntensity = 0;

    if (normalizedAngle < 180) {
      const t = normalizedAngle / 180;
      chamberColor.copy(INTAKE_COLOR);
      chamberOpacity = 0.16 + t * 0.2;
      emissiveIntensity = 0.12 + t * 0.08;
    } else if (normalizedAngle < 360) {
      const t = (normalizedAngle - 180) / 180;
      chamberColor.lerpColors(INTAKE_COLOR, COMPRESSION_COLOR, t);
      chamberOpacity = 0.36 + t * 0.28;
      emissiveIntensity = 0.2 + t * 0.35;
    } else if (normalizedAngle < 540) {
      const t = (normalizedAngle - 360) / 180;
      const flameDecay = Math.pow(1 - t, 1.4);
      chamberColor.lerpColors(COMBUSTION_COLOR, EXHAUST_COLOR, Math.min(1, t * 1.15));
      chamberOpacity = 0.28 + flameDecay * 0.46;
      emissiveIntensity = 0.15 + flameDecay * 1.35;
      combustionLightIntensity = (isSparking ? 4.2 : 2.6) * flameDecay;
    } else {
      const t = (normalizedAngle - 540) / 180;
      chamberColor.copy(EXHAUST_COLOR);
      chamberOpacity = 0.34 * (1 - t * 0.75);
      emissiveIntensity = 0.1 * (1 - t * 0.7);
    }

    return {
      crankRadius,
      bore,
      theta,
      crankPinX,
      crankPinY,
      wristPinY,
      rodAngle,
      rodCenterX,
      rodCenterY,
      camAngleRad,
      intakeCamAngleRad,
      intakeLift,
      exhaustLift,
      isSparking,
      topDeckY,
      chamberHeight,
      chamberCenterY,
      chamberColor,
      chamberOpacity,
      emissiveIntensity,
      combustionLightIntensity,
    };
  }, [crankAngle, engine, speedPercent]);

  const getHighlightProps = (
    partId: string,
    baseColor: string,
    metalness = 0.78,
    roughness = 0.28
  ) => {
    const isSelected = selectedPartId === partId;
    return {
      color: isSelected ? '#d97724' : baseColor,
      metalness: isSelected ? 0.5 : metalness,
      roughness: isSelected ? 0.32 : roughness,
    };
  };

  const valveZOffsets = engine.valvesPerCylinder === 4 ? [-0.34, 0.34] : [0];
  const valveHeadRadius = engine.valvesPerCylinder === 4 ? 0.21 : 0.28;

  return (
    <group position={[0, -1.4, 0]}>
      {kinematics.combustionLightIntensity > 0.05 && (
        <pointLight
          position={[0, kinematics.topDeckY + 0.05, 0.25]}
          color="#fb923c"
          intensity={kinematics.combustionLightIntensity}
          distance={5.5}
          decay={2}
        />
      )}

      <mesh position={[0, 2.15, 0]} receiveShadow>
        <cylinderGeometry
          args={[
            kinematics.bore + 0.14,
            kinematics.bore + 0.14,
            2.7,
            40,
            1,
            true,
            isCutaway ? Math.PI * 0.15 : 0,
            isCutaway ? Math.PI * 1.7 : Math.PI * 2,
          ]}
        />
        <meshStandardMaterial
          color="#3a3d42"
          metalness={0.7}
          roughness={0.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, kinematics.topDeckY + 0.28, 0]}>
        <cylinderGeometry
          args={[
            kinematics.bore + 0.18,
            kinematics.bore + 0.18,
            0.56,
            40,
            1,
            true,
            isCutaway ? Math.PI * 0.2 : 0,
            isCutaway ? Math.PI * 1.6 : Math.PI * 2,
          ]}
        />
        <meshStandardMaterial
          color="#4b5058"
          metalness={0.65}
          roughness={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, kinematics.chamberCenterY, 0]}>
        <cylinderGeometry
          args={[kinematics.bore - 0.02, kinematics.bore - 0.02, kinematics.chamberHeight, 32]}
        />
        <meshStandardMaterial
          ref={chamberMatRef}
          color={kinematics.chamberColor}
          emissive={kinematics.chamberColor}
          emissiveIntensity={kinematics.emissiveIntensity}
          transparent
          opacity={kinematics.chamberOpacity}
          depthWrite={false}
        />
      </mesh>

      <group position={[0, kinematics.wristPinY, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[kinematics.bore - 0.03, kinematics.bore - 0.03, 0.62, 36]} />
          <meshStandardMaterial {...getHighlightProps('piston', '#c2c8d1', 0.84, 0.22)} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[kinematics.bore - 0.015, kinematics.bore - 0.015, 0.035, 36]} />
          <meshStandardMaterial color="#1f2124" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[kinematics.bore - 0.015, kinematics.bore - 0.015, 0.035, 36]} />
          <meshStandardMaterial color="#1f2124" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 1.3, 20]} />
          <meshStandardMaterial color="#dce1e8" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>

      <group
        position={[kinematics.rodCenterX, kinematics.rodCenterY, 0]}
        rotation={[0, 0, -kinematics.rodAngle]}
      >
        <mesh castShadow>
          <boxGeometry args={[0.24, CON_ROD_LENGTH, 0.18]} />
          <meshStandardMaterial {...getHighlightProps('connecting-rod', '#949aa4', 0.82, 0.28)} />
        </mesh>
        <mesh position={[0, -CON_ROD_LENGTH / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.24, 24]} />
          <meshStandardMaterial {...getHighlightProps('connecting-rod', '#7c828c', 0.82, 0.3)} />
        </mesh>
      </group>

      <group position={[0, 0, 0]} rotation={[0, 0, -kinematics.theta]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 1.6, 24]} />
          <meshStandardMaterial {...getHighlightProps('crankshaft', '#767b84', 0.85, 0.24)} />
        </mesh>
        <mesh position={[0, kinematics.crankRadius / 2, 0.32]}>
          <boxGeometry args={[0.36, kinematics.crankRadius + 0.2, 0.14]} />
          <meshStandardMaterial {...getHighlightProps('crankshaft', '#636870', 0.85, 0.26)} />
        </mesh>
        <mesh position={[0, kinematics.crankRadius / 2, -0.32]}>
          <boxGeometry args={[0.36, kinematics.crankRadius + 0.2, 0.14]} />
          <meshStandardMaterial {...getHighlightProps('crankshaft', '#636870', 0.85, 0.26)} />
        </mesh>
        <mesh position={[0, -0.48, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.48, 24, 1, false, Math.PI * 0.65, Math.PI * 0.7]} />
          <meshStandardMaterial {...getHighlightProps('crankshaft', '#4c5058', 0.8, 0.34)} />
        </mesh>
        <mesh position={[0, kinematics.crankRadius, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.56, 20]} />
          <meshStandardMaterial {...getHighlightProps('crankshaft', '#adb3bd', 0.9, 0.18)} />
        </mesh>
      </group>

      <group position={[0, kinematics.topDeckY + 0.32, 0]}>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.09, 0.11, 0.42, 16]} />
          <meshStandardMaterial {...getHighlightProps('spark-plug', '#e5e7eb', 0.1, 0.3)} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.22, 16]} />
          <meshStandardMaterial {...getHighlightProps('spark-plug', '#9ca3af', 0.85, 0.25)} />
        </mesh>
        <mesh
          ref={sparkRef}
          position={[0, -0.24, 0]}
          scale={kinematics.isSparking ? [1.35, 1.35, 1.35] : [1, 1, 1]}
          visible={kinematics.isSparking}
        >
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshBasicMaterial color="#fdba74" />
        </mesh>
      </group>

      {valveZOffsets.map((zPos, i) => (
        <group
          key={`intake-${i}`}
          position={[-0.46, kinematics.topDeckY + 0.32 - kinematics.intakeLift, zPos]}
        >
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.85, 14]} />
            <meshStandardMaterial {...getHighlightProps('valves', '#cbd5e1', 0.9, 0.2)} />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[valveHeadRadius - 0.03, valveHeadRadius, 0.06, 24]} />
            <meshStandardMaterial {...getHighlightProps('valves', '#94a3b8', 0.9, 0.22)} />
          </mesh>
        </group>
      ))}

      {valveZOffsets.map((zPos, i) => (
        <group
          key={`exhaust-${i}`}
          position={[0.46, kinematics.topDeckY + 0.32 - kinematics.exhaustLift, zPos]}
        >
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.85, 14]} />
            <meshStandardMaterial {...getHighlightProps('valves', '#cbd5e1', 0.9, 0.2)} />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[valveHeadRadius - 0.04, valveHeadRadius - 0.01, 0.06, 24]} />
            <meshStandardMaterial {...getHighlightProps('valves', '#94a3b8', 0.9, 0.22)} />
          </mesh>
        </group>
      ))}

      {engine.valvetrain === 'SOHC' ? (
        <group position={[0, kinematics.topDeckY + 0.98, 0]}>
          <group rotation={[0, 0, -kinematics.camAngleRad + Math.PI * 0.75]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 1.0, 20]} />
              <meshStandardMaterial {...getHighlightProps('camshafts', '#64748b', 0.85, 0.25)} />
            </mesh>
            <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.85, 1, 1.45]}>
              <cylinderGeometry args={[0.15, 0.15, 0.22, 20]} />
              <meshStandardMaterial {...getHighlightProps('camshafts', '#94a3b8', 0.88, 0.2)} />
            </mesh>
          </group>
          <mesh
            position={[-0.26, -0.14 - kinematics.intakeLift * 0.35, 0]}
            rotation={[0, 0, 0.12 + kinematics.intakeLift * 0.8]}
          >
            <boxGeometry args={[0.52, 0.08, 0.14]} />
            <meshStandardMaterial {...getHighlightProps('camshafts', '#a1a7b0', 0.85, 0.25)} />
          </mesh>
          <mesh
            position={[0.26, -0.14 - kinematics.exhaustLift * 0.35, 0]}
            rotation={[0, 0, -0.12 - kinematics.exhaustLift * 0.8]}
          >
            <boxGeometry args={[0.52, 0.08, 0.14]} />
            <meshStandardMaterial {...getHighlightProps('camshafts', '#a1a7b0', 0.85, 0.25)} />
          </mesh>
        </group>
      ) : (
        <>
          <group
            position={[-0.46, kinematics.topDeckY + 0.92, 0]}
            rotation={[0, 0, -kinematics.intakeCamAngleRad + Math.PI * 0.75]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 1.05, 20]} />
              <meshStandardMaterial
                {...getHighlightProps('camshafts', engine.hasCvvt ? '#d97724' : '#64748b', 0.85, 0.25)}
              />
            </mesh>
            {valveZOffsets.map((zPos, i) => (
              <mesh
                key={`cam-in-${i}`}
                position={[0, -0.1, zPos]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.85, 1, 1.45]}
              >
                <cylinderGeometry args={[0.14, 0.14, 0.16, 20]} />
                <meshStandardMaterial {...getHighlightProps('camshafts', '#94a3b8', 0.88, 0.2)} />
              </mesh>
            ))}
          </group>

          <group
            position={[0.46, kinematics.topDeckY + 0.92, 0]}
            rotation={[0, 0, -kinematics.camAngleRad - Math.PI * 0.25]}
          >
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 1.05, 20]} />
              <meshStandardMaterial {...getHighlightProps('camshafts', '#64748b', 0.85, 0.25)} />
            </mesh>
            {valveZOffsets.map((zPos, i) => (
              <mesh
                key={`cam-ex-${i}`}
                position={[0, -0.1, zPos]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[0.85, 1, 1.45]}
              >
                <cylinderGeometry args={[0.14, 0.14, 0.16, 20]} />
                <meshStandardMaterial {...getHighlightProps('camshafts', '#94a3b8', 0.88, 0.2)} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </group>
  );
}