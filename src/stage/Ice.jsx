import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function iceGeometry(seed) {
  const geo = new RoundedBoxGeometry(1, 0.94, 0.97, 7, 0.13);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const melt =
      Math.sin(v.x * 4.1 + seed) * Math.cos(v.y * 3.7 + seed * 1.7) * 0.03 +
      Math.sin(v.z * 5.3 - seed) * Math.cos(v.x * 2.9 + seed) * 0.022;
    // Slight dish in each face, the way a tray cube freezes
    const dish = (0.5 - Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z))) * 0.1;
    v.multiplyScalar(1 + melt - dish);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Trapped-air veil: fine white streaks radiating from a cloudy core. */
let veil;
function getVeil() {
  if (veil) return veil;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2;
    const r0 = Math.random() * 26;
    const r1 = r0 + 14 + Math.random() * 74;
    g.strokeStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.2})`;
    g.lineWidth = 0.5 + Math.random() * 1.6;
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a + 0.1) * r1, Math.sin(a + 0.1) * r1);
    g.stroke();
  }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, 60);
  core.addColorStop(0, 'rgba(255,255,255,0.5)');
  core.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = core;
  g.fillRect(-128, -128, 256, 256);
  veil = new THREE.CanvasTexture(c);
  return veil;
}

let geos;
let glass;
let back;
let core;
function getIce() {
  if (!geos) {
    geos = [1.2, 3.7, 5.4].map(iceGeometry);
    // Clear in the middle, bright at the edges. Avoids a full extra render pass for real refraction.
    glass = new THREE.MeshPhysicalMaterial({
      color: '#e9f6ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 1.7,
      clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false,
    });
    glass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float facing = abs(dot(normalize(vViewPosition), normal));
        float rim = pow(1.0 - facing, 1.7);
        float shine = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
        diffuseColor.a = clamp(0.08 + rim * 0.52 + smoothstep(0.85, 1.7, shine) * 0.5, 0.0, 0.92);
        #include <opaque_fragment>`
      );
    };
    back = glass.clone();
    back.onBeforeCompile = glass.onBeforeCompile;
    back.side = THREE.BackSide;
    core = new THREE.MeshBasicMaterial({
      map: getVeil(), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide,
    });
  }
  return { geos, glass, back, core };
}

export function IceCube({ variant = 0, simple = false, ...props }) {
  const ice = useMemo(getIce, []);
  return (
    <group {...props}>
      {!simple && <mesh geometry={ice.geos[variant % 3]} material={ice.back} renderOrder={1} />}
      <mesh material={ice.core} rotation={[0.4, 0.6, 0]} scale={0.8} renderOrder={2}>
        <planeGeometry />
      </mesh>
      <mesh material={ice.core} rotation={[0.2, -0.9, 0.7]} scale={0.7} renderOrder={2}>
        <planeGeometry />
      </mesh>
      <mesh geometry={ice.geos[variant % 3]} material={ice.glass} renderOrder={3} />
    </group>
  );
}
