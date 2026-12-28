import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Generates an organic irregular faceted ice cube geometry (never a uniform plastic rounded box).
 */
function createOrganicIceGeometry(seed, radius = 0.34) {
  const geo = new THREE.BoxGeometry(radius * 2, radius * 1.9, radius * 1.85, 6, 6, 6);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  const rand = (n) => {
    const x = Math.sin(seed * 91.7 + n * 17.3) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Softly bevel corners so edges catch crisp refractive rim highlights
    const ax = Math.abs(v.x) / radius;
    const ay = Math.abs(v.y) / (radius * 0.95);
    const az = Math.abs(v.z) / (radius * 0.925);
    const cornerPull = Math.max(0, ax + ay + az - 1.9) * 0.16;
    v.multiplyScalar(1 - cornerPull);

    // Subtle organic melt wave distortion
    const wave =
      Math.sin(v.x * 8.5 + seed) * Math.cos(v.y * 7.2 - seed * 0.6) * 0.022 +
      Math.sin(v.z * 9.0 + seed * 1.4) * 0.014;
    const n = (rand(i) - 0.5) * 0.008;
    v.addScaledVector(v.clone().normalize(), wave + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Four sculpted crystal-clear ice cubes at three depths:
 * - Clear outer glass-like ice shell (IOR 1.31) with only a whisper of flavor tint
 * - Cloudy frozen core inside each cube
 * - Subtle internal fracture crack plane catching light
 * - Nearest foreground cube given a softer frost halo for natural depth-of-field feel
 */
export function IceCubes({
  visible = true,
  tintColor = '#f4fbff',
  count = 4,
  reducedMotion = false,
}) {
  const groupRefs = useRef([]);

  const cubeSpecs = useMemo(
    () =>
      [
        // Midground right (sharp)
        { pos: [1.32, -0.78, -0.22], rot: [0.45, 0.72, -0.28], size: 0.34, seed: 1.2, speed: 0.55, amp: 0.08, near: false },
        // Far background upper-left (framing behind can, never over hero text)
        { pos: [-0.98, 0.98, -1.25], rot: [0.95, 0.35, 0.5], size: 0.32, seed: 3.7, speed: 0.42, amp: 0.09, near: false },
        // Midground upper-right
        { pos: [1.24, 0.92, -0.95], rot: [-0.3, 1.1, 0.42], size: 0.28, seed: 5.4, speed: 0.48, amp: 0.07, near: false },
        // Foreground subtle depth cube near bottom-left edge of can
        { pos: [-0.92, -1.06, 0.72], rot: [0.22, 0.85, -0.45], size: 0.24, seed: 8.1, speed: 0.62, amp: 0.06, near: true },
      ].slice(0, count),
    [count]
  );

  const geometries = useMemo(
    () => cubeSpecs.map((c) => createOrganicIceGeometry(c.seed, c.size)),
    [cubeSpecs]
  );

  useEffect(() => {
    return () => {
      geometries.forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame((state) => {
    if (!visible || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    cubeSpecs.forEach((c, i) => {
      const el = groupRefs.current[i];
      if (!el) return;
      el.position.y = c.pos[1] + Math.sin(t * c.speed + i * 1.5) * c.amp;
      el.rotation.x = c.rot[0] + Math.sin(t * 0.28 + i) * 0.14;
      el.rotation.y = c.rot[1] + t * 0.11 * (i % 2 === 0 ? 1 : -1);
      el.rotation.z = c.rot[2] + Math.cos(t * 0.24 + i) * 0.08;
    });
  });

  if (!visible) return null;

  return (
    <group>
      {cubeSpecs.map((c, i) => (
        <group
          key={c.seed}
          position={c.pos}
          rotation={c.rot}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
        >
          {/* Clear outer glacial ice body */}
          <mesh geometry={geometries[i]}>
            <meshPhysicalMaterial
              color="#f2f9ff"
              transparent
              opacity={c.near ? 0.34 : 0.46}
              roughness={c.near ? 0.18 : 0.06}
              metalness={0.04}
              ior={1.31}
              reflectivity={0.95}
              clearcoat={1}
              clearcoatRoughness={c.near ? 0.14 : 0.03}
              attenuationColor={tintColor}
              attenuationDistance={2.8}
              envMapIntensity={2.3}
              depthWrite={false}
            />
          </mesh>

          {/* Subtle cloudy trapped-air core inside cube */}
          <mesh scale={[0.56, 0.52, 0.5]} rotation={[0.4, 0.7, 0.2]}>
            <icosahedronGeometry args={[c.size * 0.78, 1]} />
            <meshStandardMaterial
              color="#eef6ff"
              transparent
              opacity={c.near ? 0.15 : 0.24}
              roughness={0.82}
              metalness={0}
              depthWrite={false}
            />
          </mesh>

          {/* Internal fracture planes catching cool rim glints */}
          <mesh rotation={[0.85, 0.42, 0.18]} scale={[0.78, 0.62, 1]}>
            <planeGeometry args={[c.size * 1.4, c.size * 1.1]} />
            <meshStandardMaterial
              color="#ffffff"
              transparent
              opacity={c.near ? 0.1 : 0.18}
              roughness={0.18}
              metalness={0.4}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          {/* Soft out-of-focus frost halo on nearest depth cube */}
          {c.near && (
            <mesh scale={1.14}>
              <icosahedronGeometry args={[c.size * 1.02, 2]} />
              <meshBasicMaterial
                color="#eef6ff"
                transparent
                opacity={0.07}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
