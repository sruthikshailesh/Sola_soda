import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Ambient rising fizzy carbonation bubbles concentrated tightly around the can silhouette.
 * Fades gracefully before entering frustum edges so nothing ever clips abruptly.
 */
export function FizzBubbles({
  count = 95,
  color = '#ffffff',
  visible = true,
  isOpen = false,
  reducedMotion = false,
}) {
  const meshRef = useRef();
  const sipStreamRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const bubbles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Golden-angle distribution concentrated closely around cylinder radius (0.78 to 1.38)
        const angle = (i * 2.39996) % (Math.PI * 2);
        const radius = 0.78 + Math.pow(Math.random(), 1.4) * 0.64;
        return {
          baseX: Math.cos(angle) * radius,
          baseZ: Math.sin(angle) * radius * 0.85,
          y: -1.6 + Math.random() * 3.5,
          speed: 0.28 + Math.random() * 0.78,
          scale: 0.01 + Math.random() * 0.032,
          wobbleFreq: 1.4 + Math.random() * 2.8,
          wobbleAmp: 0.025 + Math.random() * 0.065,
          phase: Math.random() * Math.PI * 2,
        };
      }),
    [count]
  );

  // Fine continuous bubbles rising gently from the cracked-open sip hole
  const sipBubbles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        offset: i / 28,
        dx: (Math.random() - 0.5) * 0.14,
        dz: (Math.random() - 0.5) * 0.14,
        speed: 0.35 + Math.random() * 0.45,
        size: 0.009 + Math.random() * 0.016,
        freq: 2 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = reducedMotion ? 0 : Math.min(delta, 0.05);

    if (meshRef.current && visible) {
      for (let i = 0; i < count; i++) {
        const b = bubbles[i];
        b.y += b.speed * dt;
        if (b.y > 1.95) b.y = -1.65;

        const x = b.baseX + Math.sin(t * b.wobbleFreq + b.phase) * b.wobbleAmp;
        const z = b.baseZ + Math.cos(t * b.wobbleFreq * 0.85 + b.phase) * b.wobbleAmp * 0.65;
        const fadeTop = Math.min(1, Math.max(0, (1.95 - b.y) * 1.45));
        const fadeBot = Math.min(1, Math.max(0, (b.y + 1.65) * 1.6));
        const s = b.scale * Math.min(fadeTop, fadeBot);

        dummy.position.set(x, b.y, z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
      }
      meshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (sipStreamRef.current) {
      for (let i = 0; i < sipBubbles.length; i++) {
        if (!isOpen || !visible) {
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        } else {
          const sb = sipBubbles[i];
          const p = reducedMotion ? sb.offset : (t * sb.speed + sb.offset) % 1;
          const y = 1.33 + p * 0.92;
          const spread = 1 + p * 1.4;
          const x = sb.dx * spread + Math.sin(t * sb.freq + sb.phase) * 0.03 * p;
          const z = 0.22 + sb.dz * spread + Math.cos(t * sb.freq + sb.phase) * 0.02 * p;
          const fade = Math.sin(p * Math.PI);
          const s = sb.size * Math.max(0.05, fade);
          dummy.position.set(x, y, z);
          dummy.scale.set(s, s, s);
        }
        dummy.updateMatrix();
        sipStreamRef.current.setMatrixAt(i, dummy.matrix);
      }
      sipStreamRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  if (!visible) return null;

  return (
    <group>
      <instancedMesh ref={meshRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={0.58}
          roughness={0.04}
          metalness={0.14}
          clearcoat={1}
          envMapIntensity={2.6}
          depthWrite={false}
        />
      </instancedMesh>

      <instancedMesh ref={sipStreamRef} args={[null, null, sipBubbles.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={color}
          emissiveIntensity={0.45}
          transparent
          opacity={0.82}
          roughness={0.05}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Dramatic mist plume + pressurized droplet burst erupting from the sip opening when cracked open.
 */
export function FizzBurst({ burstKey = 0, color = '#ffffff' }) {
  const dropCount = 90;
  const mistCount = 24;
  const dropsRef = useRef();
  const mistRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const activeRef = useRef(false);
  const ageRef = useRef(0);

  const drops = useMemo(
    () =>
      Array.from({ length: dropCount }, () => ({
        vx: 0,
        vy: 0,
        vz: 0,
        x: 0,
        y: 1.33,
        z: 0.22,
        size: 0.015 + Math.random() * 0.032,
        life: 0.8 + Math.random() * 0.7,
      })),
    []
  );

  const mist = useMemo(
    () =>
      Array.from({ length: mistCount }, () => ({
        vx: 0,
        vy: 0,
        vz: 0,
        x: 0,
        y: 1.34,
        z: 0.22,
        size: 0.08 + Math.random() * 0.09,
        life: 0.9 + Math.random() * 0.65,
      })),
    []
  );

  useEffect(() => {
    if (burstKey === 0) return;
    activeRef.current = true;
    ageRef.current = 0;

    drops.forEach((p) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.25 + Math.random() * 1.15;
      p.x = (Math.random() - 0.5) * 0.09;
      p.y = 1.33;
      p.z = 0.22 + (Math.random() - 0.5) * 0.08;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.85 + Math.random() * 2.85;
      p.vz = Math.sin(ang) * spd;
      p.life = 0.75 + Math.random() * 0.75;
    });

    mist.forEach((m) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.1 + Math.random() * 0.42;
      m.x = (Math.random() - 0.5) * 0.08;
      m.y = 1.35;
      m.z = 0.22 + (Math.random() - 0.5) * 0.06;
      m.vx = Math.cos(ang) * spd;
      m.vy = 0.75 + Math.random() * 1.2;
      m.vz = Math.sin(ang) * spd;
      m.life = 0.9 + Math.random() * 0.65;
    });
  }, [burstKey, drops, mist]);

  useFrame((_, delta) => {
    if (!dropsRef.current || !mistRef.current) return;
    const dt = Math.min(delta, 0.05);

    if (!activeRef.current) {
      dummy.position.set(0, -100, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      for (let i = 0; i < dropCount; i++) dropsRef.current.setMatrixAt(i, dummy.matrix);
      for (let i = 0; i < mistCount; i++) mistRef.current.setMatrixAt(i, dummy.matrix);
      dropsRef.current.instanceMatrix.needsUpdate = true;
      mistRef.current.instanceMatrix.needsUpdate = true;
      return;
    }

    ageRef.current += dt;
    let alive = 0;

    for (let i = 0; i < dropCount; i++) {
      const p = drops[i];
      if (ageRef.current < p.life) {
        alive++;
        p.vy -= 4.4 * dt;
        p.vx *= 0.985;
        p.vz *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = 1 - ageRef.current / p.life;
        const s = p.size * fade;
        dummy.position.set(p.x, p.y, p.z);
        dummy.scale.set(s, s, s);
      } else {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
      }
      dummy.updateMatrix();
      dropsRef.current.setMatrixAt(i, dummy.matrix);
    }

    for (let i = 0; i < mistCount; i++) {
      const m = mist[i];
      if (ageRef.current < m.life) {
        alive++;
        m.vy *= 0.96;
        m.vx *= 0.97;
        m.vz *= 0.97;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.z += m.vz * dt;
        const p = ageRef.current / m.life;
        const s = m.size * (0.6 + p * 1.9) * Math.max(0.02, 1 - p);
        dummy.position.set(m.x, m.y, m.z);
        dummy.scale.set(s, s, s);
      } else {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
      }
      dummy.updateMatrix();
      mistRef.current.setMatrixAt(i, dummy.matrix);
    }

    dropsRef.current.instanceMatrix.needsUpdate = true;
    mistRef.current.instanceMatrix.needsUpdate = true;
    if (alive === 0) activeRef.current = false;
  });

  return (
    <group>
      <instancedMesh ref={dropsRef} args={[null, null, dropCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={color}
          emissiveIntensity={0.7}
          transparent
          opacity={0.92}
          roughness={0.04}
        />
      </instancedMesh>

      <instancedMesh ref={mistRef} args={[null, null, mistCount]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
