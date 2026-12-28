import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getCanLabelTexture,
  getBrushedMetalTexture,
  getCondensationBumpTexture,
  clearLabelTextureCache,
  preloadAllLabelTextures,
} from '../../utils/canTexture';
import { FLAVORS } from '../../data/flavors';

/**
 * Clear, refractive-looking condensation droplets:
 * - Wide size variation, sparse over the SOLA wordmark (upper front), richer along lower half & sides.
 * - Occasional animated beads slowly trickle downward leaving subtle wet glistening vertical trails.
 */
function CondensationDroplets({
  visible = true,
  radius = 0.6815,
  height = 2.02,
  count = 165,
  reducedMotion = false,
}) {
  const staticRef = useRef();
  const trickleRef = useRef();
  const trailRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);
  const zAxis = useMemo(() => new THREE.Vector3(0, 0, 1), []);

  const { staticDrops, tricklers } = useMemo(() => {
    const items = [];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    let guard = 0;
    while (items.length < count && guard < count * 5) {
      guard++;
      const angle = rand() * Math.PI * 2;
      // Weight droplets heavily toward the lower half (-1..+0.4)
      const yBias = Math.pow(rand(), 1.6);
      const y = -height * 0.48 + yBias * height * 0.92;

      // Keep the front SOLA wordmark band clean and legible (front is angle near 0 / 2PI)
      const distFromFront = Math.min(angle, Math.PI * 2 - angle);
      if (distFromFront < 0.62 && y > 0.25 && y < 0.85 && rand() > 0.14) {
        continue;
      }

      const rRoll = rand();
      const scaleBase =
        rRoll > 0.92
          ? 0.022 + rand() * 0.015
          : rRoll > 0.65
            ? 0.011 + rand() * 0.009
            : 0.0055 + rand() * 0.005;
      const stretchY = rRoll > 0.88 ? 1.25 + rand() * 0.45 : 1.0 + rand() * 0.2;
      items.push({ angle, y, scaleBase, stretchY });
    }

    // 7 animated trickling beads that slowly slide down the curve
    const runners = [
      { angle: 0.72, startY: 0.66, speed: 0.11, size: 0.021, phase: 0.1 },
      { angle: -0.84, startY: 0.52, speed: 0.085, size: 0.019, phase: 0.45 },
      { angle: 0.34, startY: 0.08, speed: 0.095, size: 0.018, phase: 0.7 },
      { angle: -0.46, startY: 0.18, speed: 0.075, size: 0.017, phase: 0.25 },
      { angle: 1.45, startY: 0.6, speed: 0.1, size: 0.02, phase: 0.85 },
      { angle: 2.55, startY: 0.42, speed: 0.09, size: 0.019, phase: 0.35 },
      { angle: -1.9, startY: 0.58, speed: 0.08, size: 0.018, phase: 0.6 },
    ];

    return { staticDrops: items, tricklers: runners };
  }, [count, height]);

  useEffect(() => {
    if (!staticRef.current) return;
    staticDrops.forEach((d, i) => {
      const x = Math.sin(d.angle) * radius;
      const z = Math.cos(d.angle) * radius;
      dummy.position.set(x, d.y, z);
      normal.set(x, 0, z).normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, normal);
      dummy.scale.set(d.scaleBase, d.scaleBase * d.stretchY, d.scaleBase * 0.42);
      dummy.updateMatrix();
      staticRef.current.setMatrixAt(i, dummy.matrix);
    });
    staticRef.current.instanceMatrix.needsUpdate = true;
  }, [staticDrops, radius, dummy, normal, zAxis]);

  useFrame((state) => {
    if (!visible || !trickleRef.current || !trailRef.current) return;
    const t = reducedMotion ? 0.35 : state.clock.getElapsedTime();

    tricklers.forEach((r, i) => {
      const travel = 0.88;
      const p = ((t * r.speed + r.phase) % 1);
      // Slight stop-start gravity curve
      const easeP = p * p * 0.55 + p * 0.45;
      const y = r.startY - easeP * travel;
      const wobble = Math.sin(p * 11 + i) * 0.012;
      const ang = r.angle + wobble;

      const x = Math.sin(ang) * radius;
      const z = Math.cos(ang) * radius;
      normal.set(x, 0, z).normalize();
      dummy.quaternion.setFromUnitVectors(zAxis, normal);

      // Bead
      dummy.position.set(x, y, z);
      dummy.scale.set(r.size * 0.85, r.size * 1.45, r.size * 0.42);
      dummy.updateMatrix();
      trickleRef.current.setMatrixAt(i, dummy.matrix);

      // Thin wet trail behind bead
      const trailLen = Math.max(0.02, easeP * travel);
      dummy.position.set(Math.sin(r.angle) * (radius - 0.001), r.startY - trailLen / 2, Math.cos(r.angle) * (radius - 0.001));
      dummy.scale.set(0.0045, trailLen, 0.0018);
      dummy.updateMatrix();
      trailRef.current.setMatrixAt(i, dummy.matrix);
    });
    trickleRef.current.instanceMatrix.needsUpdate = true;
    trailRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!visible) return null;

  return (
    <group>
      {/* Static clear micro-beads */}
      <instancedMesh ref={staticRef} args={[null, null, staticDrops.length]} renderOrder={3}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.44}
          roughness={0.02}
          metalness={0.14}
          ior={1.333}
          clearcoat={1}
          clearcoatRoughness={0.01}
          reflectivity={1}
          envMapIntensity={3.1}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Running beads */}
      <instancedMesh ref={trickleRef} args={[null, null, tricklers.length]} renderOrder={4}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.62}
          roughness={0.01}
          metalness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.01}
          envMapIntensity={3.4}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Wet streak trails */}
      <instancedMesh ref={trailRef} args={[null, null, tricklers.length]} renderOrder={2}>
        <boxGeometry args={[1, 1, 1]} />
        <meshPhysicalMaterial
          color="#e8f4ff"
          transparent
          opacity={0.22}
          roughness={0.02}
          metalness={0.25}
          clearcoat={1}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

/**
 * Hyper-realistic 355mL aluminum soda can with LatheGeometry profile, smooth silver rims,
 * preloaded 2K canvas labels, hinged animated pull tab, and clear lower-weighted condensation.
 */
export function SodaCan({
  flavor,
  isOpen = false,
  tabLift = 0,
  showCondensation = true,
  dropletCount = 165,
  reducedMotion = false,
  scale = 1,
}) {
  const tabGroupRef = useRef();
  const openProgressRef = useRef(0);
  const [fontsVersion, setFontsVersion] = useState(0);

  // Preload all 5 flavor textures once fonts are ready so flavor swaps never flash or pop
  useEffect(() => {
    let mounted = true;
    preloadAllLabelTextures(FLAVORS);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!mounted) return;
        clearLabelTextureCache();
        preloadAllLabelTextures(FLAVORS);
        setFontsVersion((v) => v + 1);
      });
    }
    return () => {
      mounted = false;
    };
  }, []);

  const labelTexture = useMemo(() => getCanLabelTexture(flavor), [flavor, fontsVersion]);
  const metalRoughness = useMemo(() => getBrushedMetalTexture(), []);
  const condensationBump = useMemo(() => getCondensationBumpTexture(), []);

  // Top tapered neck + rolled double-seam chime + recessed lid
  const topGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.68, 0.0),
      new THREE.Vector2(0.678, 0.06),
      new THREE.Vector2(0.642, 0.16),
      new THREE.Vector2(0.582, 0.25),
      new THREE.Vector2(0.562, 0.3),
      new THREE.Vector2(0.588, 0.335),
      new THREE.Vector2(0.594, 0.37),
      new THREE.Vector2(0.568, 0.392),
      new THREE.Vector2(0.542, 0.378),
      new THREE.Vector2(0.532, 0.312),
      new THREE.Vector2(0.42, 0.304),
      new THREE.Vector2(0.39, 0.314),
      new THREE.Vector2(0.0, 0.308),
    ];
    return new THREE.LatheGeometry(pts, 72);
  }, []);

  // Bottom concave pressure dome + standing rim
  const bottomGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.68, 0.0),
      new THREE.Vector2(0.672, -0.07),
      new THREE.Vector2(0.618, -0.17),
      new THREE.Vector2(0.558, -0.24),
      new THREE.Vector2(0.542, -0.265),
      new THREE.Vector2(0.51, -0.268),
      new THREE.Vector2(0.488, -0.23),
      new THREE.Vector2(0.34, -0.145),
      new THREE.Vector2(0.14, -0.105),
      new THREE.Vector2(0.0, -0.1),
    ];
    return new THREE.LatheGeometry(pts, 72);
  }, []);

  // Sculpted pull tab with beveled finger loop
  const tabGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0.145, 0.11, 0.165, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(0, 0.165, 0.058, 0.09, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
    });
    extrude.rotateX(Math.PI / 2);
    return extrude;
  }, []);

  const sipOpeningGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, 0.102, 0.14, 0, Math.PI * 2, false, 0);
    const geo = new THREE.ShapeGeometry(shape, 24);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // Shared smooth silver brushed aluminum material
  const silverMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#e6eaef',
        metalness: 0.88,
        roughness: 0.28,
        roughnessMap: metalRoughness,
        envMapIntensity: 1.55,
      }),
    [metalRoughness]
  );

  useFrame((_, delta) => {
    const target = Math.max(isOpen ? 1 : 0, tabLift);
    openProgressRef.current = reducedMotion
      ? target
      : THREE.MathUtils.lerp(openProgressRef.current, target, Math.min(delta * 10, 1));

    if (tabGroupRef.current) {
      // Negative X rotation hinges rear finger ring UP while pushing front nose into sip seal
      tabGroupRef.current.rotation.x = -openProgressRef.current * 0.72;
      tabGroupRef.current.position.y = 1.335 + openProgressRef.current * 0.018;
    }
  });

  useEffect(() => {
    return () => {
      topGeometry.dispose();
      bottomGeometry.dispose();
      tabGeometry.dispose();
      sipOpeningGeo.dispose();
      silverMaterial.dispose();
    };
  }, [topGeometry, bottomGeometry, tabGeometry, sipOpeningGeo, silverMaterial]);

  const showCavity = isOpen || tabLift > 0.32;

  return (
    <group scale={scale}>
      {/* Main cylindrical painted label body — UV center (u=0.5) rotated to face +Z */}
      <mesh rotation={[0, Math.PI, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 2.02, 72, 1, true]} />
        <meshPhysicalMaterial
          map={labelTexture}
          metalness={flavor.id === 'midnight-cola' ? 0.44 : 0.22}
          roughness={showCondensation ? 0.28 : 0.34}
          clearcoat={showCondensation ? 0.62 : 0.28}
          clearcoatRoughness={showCondensation ? 0.14 : 0.24}
          bumpMap={showCondensation ? condensationBump : null}
          bumpScale={showCondensation ? 0.008 : 0}
          envMapIntensity={1.18}
        />
      </mesh>

      {/* Top tapered brushed aluminum shoulder + double seam + recessed lid */}
      <mesh geometry={topGeometry} material={silverMaterial} position={[0, 1.01, 0]} castShadow receiveShadow />

      {/* Bottom concave aluminum dome + rim */}
      <mesh geometry={bottomGeometry} material={silverMaterial} position={[0, -1.01, 0]} castShadow receiveShadow />

      {/* Sip opening (deep cavity exposed when seal gives) */}
      <mesh geometry={sipOpeningGeo} position={[0, 1.321, 0.22]}>
        <meshStandardMaterial
          color={showCavity ? '#0a0909' : '#c6ccd4'}
          metalness={showCavity ? 0.1 : 0.85}
          roughness={showCavity ? 0.92 : 0.28}
        />
      </mesh>

      {/* Subtle score line ring */}
      <mesh position={[0, 1.322, 0.22]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.0, 1.36, 1]}>
        <ringGeometry args={[0.1, 0.112, 28]} />
        <meshStandardMaterial color="#9ea7b2" metalness={0.88} roughness={0.34} />
      </mesh>

      {/* Central aluminum rivet */}
      <mesh position={[0, 1.326, 0]}>
        <cylinderGeometry args={[0.044, 0.05, 0.032, 24]} />
        <meshStandardMaterial color="#f0f4f8" metalness={0.92} roughness={0.18} envMapIntensity={1.7} />
      </mesh>

      {/* Hinged anodized pull tab */}
      <group ref={tabGroupRef} position={[0, 1.335, 0]}>
        <mesh geometry={tabGeometry} position={[0, 0.008, -0.3]} castShadow>
          <meshStandardMaterial
            color={flavor.theme.labelBand}
            metalness={0.82}
            roughness={0.22}
            envMapIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0.004, 0.085]}>
          <boxGeometry args={[0.145, 0.018, 0.19]} />
          <meshStandardMaterial
            color={flavor.theme.labelBand}
            metalness={0.82}
            roughness={0.22}
            envMapIntensity={1.6}
          />
        </mesh>
      </group>

      {/* Clear lower-weighted condensation + trickling beads */}
      <CondensationDroplets
        visible={showCondensation}
        count={dropletCount}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}
