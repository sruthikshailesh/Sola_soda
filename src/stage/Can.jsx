import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getCanLabelTexture } from '../utils/canTexture';
import { getDropTexture } from './dropTexture';

export const CAN_HEIGHT = 2.64;
export const CAN_RADIUS = 0.68;

const v2 = (r, y) => new THREE.Vector2(r, y);
const curve = (pts, n) => new THREE.SplineCurve(pts).getPoints(n);

// One continuous painted shell: the ink runs up over the shoulder like a real printed can.
const SHELL = [
  ...curve([v2(0.548, -1.235), v2(0.572, -1.19), v2(0.622, -1.105), v2(0.664, -1.03), v2(0.68, -0.95)], 14),
  ...curve([v2(0.68, 0.96), v2(0.673, 1.03), v2(0.64, 1.115), v2(0.596, 1.195), v2(0.574, 1.24), v2(0.572, 1.268)], 16),
];
const LID = [
  v2(0.572, 1.264), v2(0.584, 1.276),
  ...curve([v2(0.594, 1.292), v2(0.6, 1.32), v2(0.594, 1.346), v2(0.578, 1.354), v2(0.564, 1.342)], 12),
  ...curve([v2(0.556, 1.3), v2(0.545, 1.25), v2(0.528, 1.236), v2(0.508, 1.25), v2(0.498, 1.284)], 12),
  v2(0.486, 1.296), v2(0.3, 1.298), v2(0, 1.298),
];
const BASE = [
  ...curve([v2(0, -1.09), v2(0.24, -1.11), v2(0.42, -1.18), v2(0.492, -1.25)], 14),
  ...curve([v2(0.5, -1.262), v2(0.522, -1.272), v2(0.544, -1.258), v2(0.548, -1.235)], 8),
];

/** Lathe slice whose UVs always map to the full wrap label, with the front (u = 0.5) facing +Z. */
function shellGeometry(start, length, segments, radiusScale = 1) {
  const pts = radiusScale === 1 ? SHELL : SHELL.map((p) => v2(p.x * radiusScale, p.y));
  const geo = new THREE.LatheGeometry(pts, segments, start, length);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  const rows = pts.length;
  for (let i = 0; i < uv.count; i++) {
    const phi = start + Math.floor(i / rows) / segments * length;
    uv.setXY(i, 0.5 + phi / (Math.PI * 2), (pos.getY(i) + 1.05) / 2.1);
  }
  return geo;
}

let shared;
function getShared() {
  if (shared) return shared;
  const tabShape = new THREE.Shape();
  tabShape.absellipse(0, 0.12, 0.105, 0.175, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absellipse(0, 0.185, 0.06, 0.072, 0, Math.PI * 2);
  tabShape.holes.push(hole);
  const tab = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.012, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.01, bevelThickness: 0.009, curveSegments: 24,
  });
  tab.rotateX(-Math.PI / 2);

  const mouth = new THREE.ShapeGeometry(new THREE.Shape().absellipse(0, 0, 0.13, 0.15, 0, Math.PI * 2), 28);
  mouth.rotateX(-Math.PI / 2);
  const score = new THREE.TorusGeometry(0.14, 0.006, 6, 36);
  score.rotateX(Math.PI / 2);

  const silver = new THREE.MeshStandardMaterial({
    color: '#dfe4ea', metalness: 1, roughness: 0.24, envMapIntensity: 1.25, side: THREE.DoubleSide,
  });
  shared = {
    full: shellGeometry(-Math.PI, Math.PI * 2, 96),
    left: shellGeometry(-Math.PI, Math.PI, 48),
    right: shellGeometry(0, Math.PI, 48),
    leftIn: shellGeometry(-Math.PI, Math.PI, 40, 0.99),
    rightIn: shellGeometry(0, Math.PI, 40, 0.99),
    lid: new THREE.LatheGeometry(LID, 80),
    base: new THREE.LatheGeometry(BASE, 64),
    tab,
    mouth,
    score,
    rivet: new THREE.CylinderGeometry(0.036, 0.042, 0.03, 24),
    silver,
    inner: new THREE.MeshStandardMaterial({
      color: '#c9ced6', metalness: 1, roughness: 0.36, side: THREE.BackSide,
    }),
    hole: new THREE.MeshBasicMaterial({ color: '#050404' }),
  };
  return shared;
}

const materials = new Map();
const tabMaterials = new Map();
const clock = { value: 0 };

/** One wet-label material per flavor, shared by every can that wears it. */
function getLabelMaterial(flavor, wet = 1) {
  if (materials.has(flavor.id)) return materials.get(flavor.id);
  const mat = new THREE.MeshPhysicalMaterial({
    map: getCanLabelTexture(flavor),
    metalness: 0.42,
    roughness: 0.34,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.05,
  });
  const uniforms = {
    uDrops: { value: getDropTexture('beads') },
    uRunners: { value: getDropTexture('runners') },
    uWet: { value: wet },
    uTime: clock,
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uDrops; uniform sampler2D uRunners; uniform float uWet; uniform float uTime;`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec4 dA = texture2D(uDrops, vMapUv);
        vec4 dB = texture2D(uRunners, vMapUv + vec2(0.0, uTime * 0.014));
        vec4 dr = dB.b > 0.25 ? dB : dA;
        float bead = dr.b * uWet;
        vec2 slope = (dr.rg * 2.0 - 1.0) * bead;
        vec4 sampledDiffuseColor = texture2D(map, vMapUv - slope * vec2(0.010, 0.024));
        diffuseColor *= sampledDiffuseColor;
        float rimD = dot(slope, slope);
        diffuseColor.rgb *= 1.0 - 0.42 * rimD * smoothstep(-0.2, 0.9, slope.y);
        diffuseColor.rgb += bead * 0.10 * smoothstep(0.1, -0.9, slope.y);
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.06, bead);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 eye = -vViewPosition;
          vec3 q0 = dFdx(eye); vec3 q1 = dFdy(eye);
          vec2 s0 = dFdx(vMapUv); vec2 s1 = dFdy(vMapUv);
          vec3 q1p = cross(q1, normal); vec3 q0p = cross(normal, q0);
          vec3 T = q1p * s0.x + q0p * s1.x; vec3 B = q1p * s0.y + q0p * s1.y;
          float det = max(dot(T, T), dot(B, B));
          float inv = det == 0.0 ? 0.0 : inversesqrt(det);
          normal = normalize(normal + (T * slope.x + B * slope.y) * inv * 0.95);
        }`
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        `#include <clearcoat_normal_fragment_maps>
        clearcoatNormal = normal;`
      );
  };
  mat.customProgramCacheKey = () => 'sola-wet-label';
  materials.set(flavor.id, mat);
  return mat;
}

function getTabMaterial(flavor) {
  if (!tabMaterials.has(flavor.id)) {
    tabMaterials.set(
      flavor.id,
      new THREE.MeshStandardMaterial({ color: flavor.theme.primary, metalness: 0.85, roughness: 0.28 })
    );
  }
  return tabMaterials.get(flavor.id);
}

/** Re-points every live label material after web fonts load and the artwork is redrawn. */
export function refreshLabels(flavors) {
  flavors.forEach((f) => {
    const m = materials.get(f.id);
    if (m) m.map = getCanLabelTexture(f);
  });
}

/**
 * A 355 mL can. `rig` is a plain object the Director mutates each frame:
 * { tab: 0..1 pull-tab lift, open: 0..1 shell doors, lift: lid height }.
 */
export function Can({ flavor, rig, split = false, still = false }) {
  const g = getShared();
  const label = getLabelMaterial(flavor);
  const tabMat = getTabMaterial(flavor);

  const tab = useRef();
  const lid = useRef();
  const mouth = useRef();
  const leftDoor = useRef();
  const rightDoor = useRef();

  useFrame((state) => {
    if (!still) clock.value = state.clock.elapsedTime;
    if (!rig) return;
    if (tab.current) tab.current.rotation.x = rig.tab * 0.85;
    if (mouth.current) mouth.current.visible = rig.tab > 0.45;
    if (lid.current) {
      lid.current.position.y = rig.lift;
      lid.current.rotation.x = rig.lift * 0.28;
    }
    if (leftDoor.current) {
      leftDoor.current.rotation.y = -rig.open * 1.9;
      rightDoor.current.rotation.y = rig.open * 1.9;
    }
  });

  return (
    <group>
      {split ? (
        <>
          {/* Hinged at the back seam so the label opens like a pair of doors */}
          <group ref={leftDoor} position={[0, 0, -CAN_RADIUS]}>
            <group position={[0, 0, CAN_RADIUS]}>
              <mesh geometry={g.left} material={label} />
              <mesh geometry={g.leftIn} material={g.inner} />
            </group>
          </group>
          <group ref={rightDoor} position={[0, 0, -CAN_RADIUS]}>
            <group position={[0, 0, CAN_RADIUS]}>
              <mesh geometry={g.right} material={label} />
              <mesh geometry={g.rightIn} material={g.inner} />
            </group>
          </group>
        </>
      ) : (
        <mesh geometry={g.full} material={label} />
      )}
      <mesh geometry={g.base} material={g.silver} />
      <group ref={lid}>
        <mesh geometry={g.lid} material={g.silver} />
        <mesh geometry={g.score} material={g.silver} position={[0, 1.299, 0.24]} scale={[1, 1, 1.14]} />
        <mesh ref={mouth} geometry={g.mouth} material={g.hole} position={[0, 1.303, 0.24]} visible={false} />
        <mesh geometry={g.rivet} material={g.silver} position={[0, 1.312, 0]} />
        <group ref={tab} position={[0, 1.322, 0]}>
          <mesh geometry={g.tab} material={tabMat} />
        </group>
      </group>
    </group>
  );
}
