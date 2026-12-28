import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { getCitrusSliceTexture } from '../../utils/canTexture';

/**
 * Recognizable procedural + canvas-textured garnish unique to each flavor.
 * Zero generic spheres, zero orbit rings, zero external unverified assets.
 */
function RosemarySprig({ position, rotation }) {
  const needles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 12; i++) {
      const y = -0.34 + i * 0.062;
      const side = i % 2 === 0 ? 1 : -1;
      arr.push({ y, side, rotZ: side * (0.65 + (i % 3) * 0.08), len: 0.14 + (i % 2) * 0.03 });
    }
    return arr;
  }, []);

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <cylinderGeometry args={[0.012, 0.018, 0.78, 8]} />
        <meshStandardMaterial color="#586e43" roughness={0.75} />
      </mesh>
      {needles.map((n, i) => (
        <mesh
          key={i}
          position={[n.side * 0.048, n.y, 0.01]}
          rotation={[0.2, 0, n.rotZ]}
        >
          <boxGeometry args={[n.len, 0.018, 0.008]} />
          <meshStandardMaterial color="#3c7344" roughness={0.62} />
        </mesh>
      ))}
    </group>
  );
}

function CitrusWheel({ kind, position, rotation, scale = 0.56 }) {
  const texture = useMemo(() => getCitrusSliceTexture(kind), [kind]);
  const rindColor =
    kind === 'blood-orange' ? '#c82811' : kind === 'yuzu' ? '#e3c628' : '#4ca61e';

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh>
        <cylinderGeometry args={[0.68, 0.68, 0.09, 36, 1, true]} />
        <meshStandardMaterial color={rindColor} roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.68, 36]} />
        <meshStandardMaterial map={texture} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.046, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.68, 36]} />
        <meshStandardMaterial map={texture} roughness={0.28} />
      </mesh>
    </group>
  );
}

function BlackberryCluster({ position, rotation }) {
  const drupelets = useMemo(
    () => [
      [0, 0.14, 0],
      [0.09, 0.06, 0.05],
      [-0.09, 0.06, 0.05],
      [0, 0.06, -0.09],
      [0.11, -0.04, 0],
      [-0.11, -0.04, 0],
      [0.06, -0.04, 0.09],
      [-0.06, -0.04, 0.09],
      [0.06, -0.04, -0.09],
      [-0.06, -0.04, -0.09],
      [0, -0.14, 0],
      [0.07, -0.14, 0.04],
      [-0.07, -0.14, 0.04],
    ],
    []
  );

  return (
    <group position={position} rotation={rotation} scale={1.15}>
      {drupelets.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.074, 14, 14]} />
          <meshPhysicalMaterial
            color={i % 3 === 0 ? '#2b0926' : '#1b0419'}
            roughness={0.14}
            clearcoat={0.95}
            clearcoatRoughness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}

function HibiscusFlower({ position, rotation }) {
  return (
    <group position={position} rotation={rotation} scale={0.78}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0]}
            rotation={[0.25, 0, a - Math.PI / 2]}
            scale={[0.85, 1.25, 0.16]}
          >
            <sphereGeometry args={[0.22, 16, 12]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#d91f6c' : '#b81557'} roughness={0.48} />
          </mesh>
        );
      })}
      {/* Stamen center */}
      <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.036, 0.24, 10]} />
        <meshStandardMaterial color="#f8c84b" roughness={0.55} />
      </mesh>
    </group>
  );
}

function PeachSlice({ position, rotation }) {
  return (
    <group position={position} rotation={rotation} scale={0.85}>
      <mesh rotation={[0, 0, -0.5]}>
        <torusGeometry args={[0.32, 0.135, 14, 24, Math.PI * 0.92]} />
        <meshStandardMaterial color="#ff9e70" roughness={0.42} />
      </mesh>
      <mesh rotation={[0, 0, -0.5]} position={[0, 0, 0.04]} scale={[0.92, 0.92, 0.7]}>
        <torusGeometry args={[0.31, 0.11, 12, 24, Math.PI * 0.88]} />
        <meshStandardMaterial color="#ffe4bf" roughness={0.35} />
      </mesh>
    </group>
  );
}

function GingerRoot({ position, rotation }) {
  return (
    <group position={position} rotation={rotation} scale={0.9}>
      <mesh rotation={[0, 0, 0.45]}>
        <capsuleGeometry args={[0.09, 0.34, 8, 14]} />
        <meshStandardMaterial color="#c99c63" roughness={0.82} />
      </mesh>
      <mesh position={[0.14, 0.08, 0.02]} rotation={[0.2, 0, -0.8]}>
        <capsuleGeometry args={[0.068, 0.2, 8, 12]} />
        <meshStandardMaterial color="#ba8c52" roughness={0.84} />
      </mesh>
    </group>
  );
}

function KolaPod({ position, rotation }) {
  return (
    <group position={position} rotation={rotation} scale={0.95}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0]}
            rotation={[0, 0, a]}
          >
            <capsuleGeometry args={[0.068, 0.14, 8, 12]} />
            <meshStandardMaterial color="#593218" roughness={0.55} metalness={0.08} />
          </mesh>
        );
      })}
      <mesh>
        <sphereGeometry args={[0.085, 12, 12]} />
        <meshStandardMaterial color="#b07932" roughness={0.42} />
      </mesh>
    </group>
  );
}

function VanillaPod({ position, rotation }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[0.42, 0.03, 10, 28, Math.PI * 0.72]} />
        <meshPhysicalMaterial color="#1f120b" roughness={0.28} clearcoat={0.55} />
      </mesh>
    </group>
  );
}

export function GarnishOrbs({ flavor, reducedMotion = false }) {
  const garnishARef = useRef();
  const garnishBRef = useRef();

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (garnishARef.current) {
      garnishARef.current.position.y = 0.56 + Math.sin(t * 0.78) * 0.09;
      garnishARef.current.rotation.y = Math.sin(t * 0.35) * 0.25;
      garnishARef.current.rotation.z = Math.cos(t * 0.42) * 0.08;
    }
    if (garnishBRef.current) {
      garnishBRef.current.position.y = -0.66 + Math.cos(t * 0.7) * 0.08;
      garnishBRef.current.rotation.z = Math.sin(t * 0.38) * 0.09;
    }
  });

  return (
    <group>
      {/* Garnish A (upper-right behind can shoulder) */}
      <group ref={garnishARef} position={[1.18, 0.56, -0.55]}>
        {flavor.id === 'blood-orange' && (
          <CitrusWheel kind="blood-orange" position={[0, 0, 0]} rotation={[1.15, 0.2, -0.35]} scale={0.58} />
        )}
        {flavor.id === 'yuzu-lime' && (
          <CitrusWheel kind="yuzu" position={[0, 0, 0]} rotation={[1.12, -0.22, 0.3]} scale={0.55} />
        )}
        {flavor.id === 'wild-berry' && (
          <HibiscusFlower position={[0, 0, 0]} rotation={[0.25, -0.42, 0.2]} />
        )}
        {flavor.id === 'white-peach' && (
          <PeachSlice position={[0, 0, 0]} rotation={[0.18, -0.4, 0.2]} />
        )}
        {flavor.id === 'midnight-cola' && (
          <KolaPod position={[0, 0, 0]} rotation={[0.3, -0.4, 0.2]} />
        )}
      </group>

      {/* Garnish B (lower-left tucked cleanly alongside can base, never blocking hero headline) */}
      <group ref={garnishBRef} position={[-0.95, -0.66, -0.35]}>
        {flavor.id === 'blood-orange' && (
          <RosemarySprig position={[0, 0, 0]} rotation={[0.18, 0.3, 0.42]} />
        )}
        {flavor.id === 'yuzu-lime' && (
          <CitrusWheel kind="lime" position={[0, 0, 0]} rotation={[1.22, 0.35, -0.5]} scale={0.44} />
        )}
        {flavor.id === 'wild-berry' && (
          <BlackberryCluster position={[0, 0, 0]} rotation={[0.3, 0.5, -0.2]} />
        )}
        {flavor.id === 'white-peach' && (
          <GingerRoot position={[0, 0, 0]} rotation={[0.2, 0.45, -0.15]} />
        )}
        {flavor.id === 'midnight-cola' && (
          <VanillaPod position={[0.18, -0.1, 0]} rotation={[0.25, 0.4, 1.35]} />
        )}
      </group>
    </group>
  );
}
