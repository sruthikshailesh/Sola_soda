import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Can, CAN_HEIGHT} from './Can';
import { IceCube } from './Ice';
import { GARNISH, GarnishPiece } from './Garnish';
import { getSoftDot } from './dropTexture';
import { stage, clamp01, smooth, range } from './store';

const { damp, lerp } = THREE.MathUtils;
const wrap5 = (v) => ((((v + 2.5) % 5) + 5) % 5) - 2.5;
const tmp = new THREE.Object3D();
const vec = new THREE.Vector3();

/** Places a group on a DOM anchor. Returns the world-space box, or null when it is off screen. */
export function placeOnAnchor(name, st, margin = 0.5) {
  const el = stage.anchors.get(name);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width || r.bottom < -st.H * margin || r.top > st.H * (1 + margin)) return null;
  return {
    x: (r.left + r.width / 2 - st.W / 2) * st.k,
    y: -(r.top + r.height / 2 - st.H / 2) * st.k,
    w: r.width * st.k,
    h: r.height * st.k,
    rect: r,
  };
}

function GroundShadow({ opacity = 0.4, ...props }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1} {...props}>
      <planeGeometry />
      <meshBasicMaterial map={getSoftDot()} color="#000" transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* The five-can line-up: hero can, rotating ring, and the opened can.  */
/* ------------------------------------------------------------------ */
export function CanRing({ flavors, st, reduced }) {
  const refs = useRef([]);
  const rigs = useMemo(() => flavors.map(() => ({ tab: 0, open: 0, lift: 0 })), [flavors]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    flavors.forEach((_, i) => {
      const g = refs.current[i];
      if (!g) return;
      const d = wrap5(i - st.ringRot);
      const front = clamp01(1 - Math.abs(d));
      const s = st.ringScale;
      g.visible = st.ringVisible && (st.spread > 0.01 || front > 0.02);
      if (!g.visible) return;

      // Spread 0: a sliding row, neighbours off screen. Spread 1: a turning circle.
      const a = d * ((Math.PI * 2) / 5);
      const rowX = d * (st.halfW * 2 + 1.6);
      const ringX = Math.sin(a) * st.ringRx;
      const ringZ = (Math.cos(a) - 1) * 2.5;
      const e = st.spread;
      g.position.set(
        st.ringX + lerp(rowX, ringX, e),
        st.ringY + (reduced ? 0 : Math.sin(t * 0.9 + i * 1.3) * 0.045 * s) + st.kickY * front + (1 - front) * 0.12 * e,
        lerp(-Math.abs(d) * 1.4, ringZ, e) + st.pullZ * front
      );
      g.scale.setScalar(s * lerp(1, 0.94, (1 - front) * e));

      const sway = reduced ? 0 : Math.sin(t * 0.55 + i) * 0.13;
      g.rotation.set(
        st.tiltX * front + 0.03 + (reduced ? 0 : stage.pointer.y * 0.07 * front),
        sway + d * lerp(2.1, 0.42, e) + st.spin + (stage.drag.rot + (reduced ? 0 : stage.pointer.x * 0.16)) * front,
        st.tiltZ * front
      );

      const rig = rigs[i];
      const isFront = Math.abs(d) < 0.5;
      rig.open = isFront ? st.open : 0;
      rig.lift = isFront ? st.lift : 0;
      rig.tab = damp(rig.tab, isFront ? st.tab : 0, reduced ? 60 : 16, dt);
    });
  });

  return flavors.map((f, i) => (
    <group key={f.id} ref={(el) => (refs.current[i] = el)}>
      <Can flavor={f} rig={rigs[i]} split still={reduced} />
      <Liquid flavor={f} rig={rigs[i]} st={st} index={i} reduced={reduced} />
    </group>
  ));
}

/** The drink itself, revealed when the label doors swing open. */
function Liquid({ flavor, rig, st, reduced }) {
  const group = useRef();
  const bubbles = useRef();
  const N = 90;
  const seeds = useMemo(
    () => Array.from({ length: N }, () => ({ a: Math.random() * 6.28, r: Math.sqrt(Math.random()) * 0.6, o: Math.random(), v: 0.12 + Math.random() * 0.2, s: 0.008 + Math.random() * 0.022 })),
    []
  );
  const top = useMemo(() => new THREE.Color(flavor.theme.accent), [flavor]);
  const body = useMemo(() => new THREE.Color(flavor.id === 'midnight-cola' ? '#6b2d0c' : flavor.theme.primary), [flavor]);

  useFrame((state) => {
    group.current.visible = rig.open > 0.01;
    if (!group.current.visible) return;
    const t = reduced ? 1 : state.clock.elapsedTime;
    seeds.forEach((b, i) => {
      const p = (b.o + t * b.v) % 1;
      const rad = b.r + Math.sin(t * 2 + b.a * 3) * 0.015;
      tmp.position.set(Math.cos(b.a) * rad, -1.05 + p * 2.05, Math.sin(b.a) * rad);
      tmp.scale.setScalar(b.s * (0.5 + p * 0.8));
      tmp.updateMatrix();
      bubbles.current.setMatrixAt(i, tmp.matrix);
    });
    bubbles.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} visible={false}>
      <mesh renderOrder={1}>
        <cylinderGeometry args={[0.635, 0.6, 2.14, 56, 1, true]} />
        <meshPhysicalMaterial color={body} transparent opacity={0.8} roughness={0.04} clearcoat={1} emissive={body} emissiveIntensity={0.08} envMapIntensity={1.3} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.07, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <circleGeometry args={[0.635, 56]} />
        <meshPhysicalMaterial color={top} emissive={body} emissiveIntensity={0.25} transparent opacity={0.86} roughness={0.08} clearcoat={1} />
      </mesh>
      <instancedMesh ref={bubbles} args={[null, null, N]} frustumCulled={false} renderOrder={3}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#fff" emissive={top} emissiveIntensity={0.5} transparent opacity={0.8} roughness={0.05} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Ice, fruit and fizz floating around the front can                   */
/* ------------------------------------------------------------------ */

// Offsets are in can-lengths from the can centre. `out` is where a piece goes when the can opens up.
const SPOTS = [
  { p: [1.02, 0.86, -0.7], r: [0.25, -0.45, 0.2], s: 0.98, out: [1.5, 1.2] },
  { p: [-0.98, -0.72, 0.35], r: [0.3, 0.4, 0.75], s: 0.82, out: [-1.6, -0.9] },
  { p: [-0.94, 1.0, -0.9], r: [0.5, 0.7, -0.3], s: 0.72, out: [-1.5, 1.35] },
  { p: [0.9, -0.98, 0.5], r: [-0.45, -0.6, 0.4], s: 0.66, out: [1.55, -1.05] },
  { p: [-0.3, 1.5, -1.3], r: [0.2, -0.7, -0.6], s: 0.6, out: [1.9, 0.1] },
];
const ICE = [
  { p: [-1.34, -0.42, -0.9], r: [0.5, 0.7, 0.2], s: 0.42 },
  { p: [1.3, -0.46, -0.4], r: [0.3, 1.1, 0.5], s: 0.38 },
  { p: [-0.72, -1.24, 0.7], r: [0.9, 0.3, 0.4], s: 0.46 },
  { p: [0.52, 1.42, -0.9], r: [0.2, 0.5, 1], s: 0.34 },
  { p: [1.35, -1.2, -0.5], r: [0.7, 0.2, 0.4], s: 0.42 },
];

export function Orbiters({ flavors, st, simple, reduced }) {
  const root = useRef();
  const sets = useRef([]);
  const pieces = useRef([]);
  const ice = useRef([]);
  const vis = useRef(flavors.map(() => 0));

  useFrame((state, dt) => {
    const t = reduced ? 0 : state.clock.elapsedTime;
    const amount = st.garnish;
    root.current.visible = st.ringVisible && amount > 0.01;
    if (!root.current.visible) return;
    const s = st.ringScale;
    root.current.position.set(st.ringX, st.ringY, 0);
    root.current.scale.setScalar(s);
    root.current.rotation.set(stage.pointer.y * 0.05, stage.pointer.x * 0.1, 0);

    // Keep pieces inside narrow screens
    const nx = Math.min(1, (st.halfW * 0.94) / s / 1.35);
    const ny = st.W < 1024 ? 0.84 : 1;
    const front = ((Math.round(st.ringRot) % 5) + 5) % 5;
    const blow = 1 + st.shock * 0.55;

    flavors.forEach((f, fi) => {
      vis.current[fi] = damp(vis.current[fi], fi === front ? 1 : 0, 9, dt);
      const v = vis.current[fi] * amount;
      const g = sets.current[fi];
      g.visible = v > 0.02;
      if (!g.visible) return;
      SPOTS.forEach((c, i) => {
        const o = pieces.current[fi * 5 + i];
        const far = 1 + (1 - v) * 0.9;
        const ox = lerp(c.p[0], c.out[0] * 0.82, st.open);
        const oy = lerp(c.p[1], c.out[1] * 0.9, st.open);
        o.position.set(ox * nx * far * blow, oy * ny * far * blow + Math.sin(t * 0.7 + i * 1.7) * 0.05, c.p[2]);
        o.rotation.set(c.r[0] + Math.sin(t * 0.4 + i) * 0.16, c.r[1] + Math.cos(t * 0.33 + i * 2) * 0.22, c.r[2] + (1 - v) * 1.5 + st.scrollSpin * (i % 2 ? 0.5 : -0.5));
        o.scale.setScalar(c.s * (0.35 + 0.65 * v) * lerp(1, 0.82, 1 - nx));
      });
    });

    ICE.forEach((c, i) => {
      const o = ice.current[i];
      if (!o) return;
      const v = amount * (1 - st.open);
      o.visible = v > 0.02;
      const far = (1 + (1 - v) * 0.8) * blow;
      o.position.set(c.p[0] * nx * far, c.p[1] * ny * far + Math.sin(t * 0.55 + i * 2.1) * 0.06, c.p[2]);
      o.rotation.set(c.r[0] + t * 0.06, c.r[1] + t * 0.09 * (i % 2 ? 1 : -1), c.r[2] + st.scrollSpin);
      o.scale.setScalar(c.s * v);
    });
  });

  return (
    <group ref={root}>
      {flavors.map((f, fi) => (
        <group key={f.id} ref={(el) => (sets.current[fi] = el)}>
          {GARNISH[f.id].map((type, i) => (
            <group key={i} ref={(el) => (pieces.current[fi * 5 + i] = el)}>
              <GarnishPiece type={type} />
            </group>
          ))}
        </group>
      ))}
      {(simple ? ICE.slice(0, 3) : ICE).map((_, i) => (
        <group key={i} ref={(el) => (ice.current[i] = el)}>
          <IceCube variant={i} simple={simple} />
        </group>
      ))}
    </group>
  );
}

/** Fine carbonation rising past the can, plus the burst when it is cracked open. */
export function Fizz({ st, count, reduced }) {
  const rise = useRef();
  const spray = useRef();
  const mist = useRef();
  const mistMat = useRef();
  const SP = 110;
  const MI = 26;
  const born = useRef(-1);
  const lastBurst = useRef(false);

  const bubbles = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ a: i * 2.4, r: 0.8 + Math.pow(Math.random(), 1.8) * 0.9, o: Math.random(), v: 0.07 + Math.random() * 0.13, s: 0.007 + Math.pow(Math.random(), 3) * 0.032, w: 1 + Math.random() * 2.4 })),
    [count]
  );
  const shots = useMemo(
    () => Array.from({ length: SP + MI }, () => ({ a: Math.random() * 6.28, v: 0.25 + Math.random() * 1.15, up: 2.4 + Math.random() * 3.4, s: 0.008 + Math.pow(Math.random(), 2) * 0.034, l: 0.7 + Math.random() * 0.8 })),
    []
  );
  const mistPos = useMemo(() => new Float32Array(MI * 3), []);

  useFrame((state) => {
    const t = reduced ? 0 : state.clock.elapsedTime;
    const on = st.ringVisible && st.garnish > 0.02;
    rise.current.visible = on;
    if (on) {
      rise.current.position.set(st.ringX, st.ringY, 0);
      rise.current.scale.setScalar(st.ringScale);
      bubbles.forEach((b, i) => {
        const p = (b.o + t * b.v) % 1;
        const fade = Math.sin(p * Math.PI);
        tmp.position.set(Math.cos(b.a) * b.r + Math.sin(t * b.w + b.a) * 0.04, -1.5 + p * 3.3, Math.sin(b.a) * b.r * 0.8);
        tmp.scale.setScalar(b.s * fade * st.garnish);
        tmp.updateMatrix();
        rise.current.setMatrixAt(i, tmp.matrix);
      });
      rise.current.instanceMatrix.needsUpdate = true;
    }

    // Spray leaves the mouth of the can along its axis, then gravity takes over
    if (stage.crack.burst && !lastBurst.current) born.current = state.clock.elapsedTime;
    lastBurst.current = stage.crack.burst;
    const age = born.current < 0 ? 99 : state.clock.elapsedTime - born.current;
    const live = age < 1.7 && !reduced;
    spray.current.visible = live;
    mist.current.visible = live;
    if (!live) return;
    const s = st.ringScale;
    const tilt = st.tiltX;
    const mouth = vec.set(0, 1.3, 0.24).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt);
    const ox = st.ringX;
    const oy = st.ringY + mouth.y * s;
    const oz = st.pullZ + mouth.z * s;
    const up = Math.cos(tilt * 0.7);
    const fwd = Math.sin(tilt * 0.7);
    shots.slice(0, SP).forEach((p, i) => {
      const l = age / p.l;
      const dist = p.up * age * (1 - age * 0.22);
      tmp.position.set(ox + Math.cos(p.a) * p.v * age * s, oy + (up * dist - 2.6 * age * age) * s, oz + (fwd * dist * 0.5 + Math.sin(p.a) * p.v * age) * s);
      tmp.scale.setScalar(l >= 1 ? 0 : p.s * s * (1 - l * l));
      tmp.updateMatrix();
      spray.current.setMatrixAt(i, tmp.matrix);
    });
    spray.current.instanceMatrix.needsUpdate = true;
    shots.slice(SP).forEach((p, i) => {
      const e = 1 - Math.exp(-age * 2.2);
      mistPos[i * 3] = ox + Math.cos(p.a) * p.v * 0.75 * e * s;
      mistPos[i * 3 + 1] = oy + (0.25 + p.up * 0.28) * e * s;
      mistPos[i * 3 + 2] = oz + (0.25 + Math.sin(p.a) * p.v * 0.4) * e * s;
    });
    mist.current.geometry.attributes.position.needsUpdate = true;
    mistMat.current.opacity = 0.34 * (1 - smooth(clamp01(age / 1.6)));
    mistMat.current.size = (0.6 + age * 1.3) * s;
  });

  return (
    <>
      <instancedMesh ref={rise} args={[null, null, count]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshPhysicalMaterial color="#fff" transparent opacity={0.42} roughness={0.02} clearcoat={1} envMapIntensity={2.4} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={spray} args={[null, null, SP]} frustumCulled={false} visible={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshPhysicalMaterial color="#fff" transparent opacity={0.85} roughness={0.02} clearcoat={1} emissive="#fff" emissiveIntensity={0.18} />
      </instancedMesh>
      <points ref={mist} frustumCulled={false} visible={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[mistPos, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={mistMat} map={getSoftDot()} color="#fff" transparent depthWrite={false} sizeAttenuation />
      </points>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sugar: one cube per gram                                            */
/* ------------------------------------------------------------------ */
function pile(n) {
  const out = [];
  const layers = n > 10 ? [[5, 4], [4, 3], [3, 2], [1, 1]] : n === 4 ? [[3, 1], [1, 1]] : n === 3 ? [[2, 1], [1, 1]] : [[n, 1]];
  let seed = n * 31 + 5;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  layers.forEach(([cx, cz], y) => {
    for (let x = 0; x < cx; x++)
      for (let z = 0; z < cz; z++) {
        if (out.length >= n) return;
        out.push([(x - (cx - 1) / 2) * 1.07 + (rand() - 0.5) * 0.1, y * 1.0 + 0.5, (z - (cz - 1) / 2) * 1.07 + (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.32]);
      }
  });
  return out;
}

let sugarMat;
function getSugar() {
  if (sugarMat) return sugarMat;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 130 + Math.random() * 125;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  sugarMat = new THREE.MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.62, bumpMap: t, bumpScale: 2.2, sheen: 0.5, sheenColor: new THREE.Color('#fff'), envMapIntensity: 0.9 });
  return sugarMat;
}

/** `unit` is how many cubes wide the frame is, shared by both piles so they stay to scale. */
export function SugarPile({ anchor, grams, st, reduced, delay = 0 }) {
  const root = useRef();
  const mesh = useRef();
  const cubes = useMemo(() => pile(grams), [grams]);
  const mat = useMemo(getSugar, []);

  useFrame(() => {
    const box = placeOnAnchor(anchor, st);
    root.current.visible = !!box;
    if (!box) return;
    const size = Math.min(st.sugarW / 6.6, box.h / 6.2);
    root.current.position.set(box.x, box.y - box.h / 2 + size * 1.25, 0);
    root.current.scale.setScalar(size);
    root.current.rotation.set(0.42, 0.55 + stage.pointer.x * 0.12, 0);
    const p = reduced ? 1 : range(st.H - box.rect.top, st.H * 0.12, st.H * 0.95);
    cubes.forEach((c, i) => {
      const q = clamp01(p * (1.6 + delay) - delay - (i / 39) * 0.75);
      const f = clamp01(q / 0.32);
      const drop = (1 - f) * (1 - f) * 9;
      const bounce = f >= 1 ? 0 : Math.sin(f * Math.PI) * 0.12;
      tmp.position.set(c[0], c[1] + drop + bounce, c[2]);
      tmp.rotation.set((1 - f) * 2.4, c[3] + (1 - f) * 1.6, 0);
      tmp.scale.setScalar(f > 0 ? 0.96 : 0);
      tmp.updateMatrix();
      mesh.current.setMatrixAt(i, tmp.matrix);
    });
    mesh.current.count = cubes.length;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={root}>
      <instancedMesh ref={mesh} args={[null, mat, 40]} frustumCulled={false}>
        <boxGeometry />
      </instancedMesh>
      <GroundShadow position={[0, 0.0, 0]} scale={grams > 10 ? [9, 8, 1] : [4.6, 3, 1]} opacity={0.6} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Crate: twelve real cans that drop in and lift out                   */
/* ------------------------------------------------------------------ */
const GAP = 1.5;
const slotPos = (i) => [((i % 4) - 1.5) * GAP, 0, (Math.floor(i / 4) - 1) * GAP];

function CrateCan({ slot, flavors, flavorId, reduced }) {
  const ref = useRef();
  const shown = useRef(flavorId);
  const y = useRef(flavorId ? 0 : 7);
  const vel = useRef(0);
  // A can that is being lifted out keeps its label until it is gone
  const worn = useRef(flavorId || flavors[0].id);
  if (flavorId) worn.current = flavorId;
  const [x, , z] = slotPos(slot);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.04);
    const g = ref.current;
    const want = flavorId;
    if (want && shown.current !== want) {
      shown.current = want;
      y.current = 4.6 + slot * 0.12;
      vel.current = 0;
    }
    if (want) {
      if (reduced) y.current = 0;
      else {
        vel.current -= 30 * dt;
        y.current += vel.current * dt;
        if (y.current < 0) {
          y.current = 0;
          vel.current = Math.abs(vel.current) > 1.2 ? -vel.current * 0.3 : 0;
        }
      }
    } else {
      y.current = reduced ? 9 : y.current + (2 + y.current * 7) * dt;
      vel.current = 0;
      if (y.current > 7) shown.current = null;
    }
    g.visible = y.current < 7 && !!shown.current;
    const hover = stage.hoveredCan === slot && want ? 0.45 : 0;
    g.position.y = damp(g.position.y - (g.userData.base || 0), hover, 12, dt) + y.current;
    g.userData.base = y.current;
    g.rotation.y = (slot * 0.7) % 0.5 - 0.25;
  });

  return (
    <group ref={ref} position={[x, 0, z]}>
      <Can flavor={flavors.find((f) => f.id === worn.current)} still />
    </group>
  );
}

export function Crate({ slots, flavors, color, st, reduced }) {
  const root = useRef();
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 }), []);
  const inside = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.95 }), []);
  const target = useMemo(() => new THREE.Color(color), [color]);
  const W = GAP * 4 + 0.12;
  const D = GAP * 3 + 0.12;
  const H = 1.5;

  useFrame((_, dt) => {
    const box = placeOnAnchor('crate', st);
    root.current.visible = !!box;
    if (!box) return;
    wall.color.lerp(target, Math.min(1, dt * 5));
    const s = Math.min(box.w / 7.1, box.h / 6.5);
    root.current.scale.setScalar(s);
    root.current.position.set(box.x, box.y, -1.4 * s);
    root.current.rotation.set(0.95 + stage.pointer.y * 0.04, stage.pointer.x * 0.07, 0);
    root.current.updateMatrixWorld();
    // Keep the invisible DOM buttons sitting on their lids
    stage.slotButtons.forEach((el, i) => {
      if (!el) return;
      const p = slotPos(i);
      vec.set(p[0], 0.75, p[2]).applyMatrix4(root.current.matrixWorld).project(st.camera);
      const px = ((vec.x + 1) / 2) * st.W - box.rect.left;
      const py = ((1 - vec.y) / 2) * st.H - box.rect.top;
      el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    });
  });

  const y = -CAN_HEIGHT / 2 + H / 2 - 0.1;
  return (
    <group ref={root}>
      <mesh position={[0, -CAN_HEIGHT / 2 - 0.1, 0]} material={inside}><boxGeometry args={[W, 0.08, D]} /></mesh>
      <mesh position={[0, y, D / 2]} material={wall}><boxGeometry args={[W + 0.1, H, 0.1]} /></mesh>
      <mesh position={[0, y, -D / 2]} material={wall}><boxGeometry args={[W + 0.1, H, 0.1]} /></mesh>
      <mesh position={[W / 2, y, 0]} material={wall}><boxGeometry args={[0.1, H, D]} /></mesh>
      <mesh position={[-W / 2, y, 0]} material={wall}><boxGeometry args={[0.1, H, D]} /></mesh>
      {[-1, 0, 1].map((i) => (
        <mesh key={i} position={[i * GAP, y - 0.12, 0]} material={inside}><boxGeometry args={[0.04, H - 0.24, D]} /></mesh>
      ))}
      {[-0.5, 0.5].map((i) => (
        <mesh key={i} position={[0, y - 0.12, i * GAP]} material={inside}><boxGeometry args={[W, H - 0.24, 0.04]} /></mesh>
      ))}
      {slots.map((id, i) => (
        <CrateCan key={i} slot={i} flavorId={id} flavors={flavors} reduced={reduced} />
      ))}
      <GroundShadow position={[0, -CAN_HEIGHT / 2 - 0.16, 0.2]} scale={[11, 9, 1]} opacity={0.65} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Closing shot: all five on ice                                       */
/* ------------------------------------------------------------------ */
export function Lineup({ flavors, st, simple, reduced }) {
  const root = useRef();
  const cans = useRef([]);
  const rubble = useMemo(() => {
    let seed = 991;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: simple ? 9 : 17 }, (_, i) => ({
      p: [(i / (simple ? 8 : 16) - 0.5) * 8.6, -1.36 + rand() * 0.16, 0.75 + rand() * 0.55],
      r: [rand() * 3, rand() * 3, rand() * 3],
      s: 0.42 + rand() * 0.3,
    }));
  }, [simple]);

  useFrame((state, dt) => {
    const box = placeOnAnchor('lineup', st);
    root.current.visible = !!box;
    if (!box) return;
    const s = Math.min(box.w / 8.6, box.h / 3.5);
    root.current.position.set(box.x, box.y, 0);
    root.current.scale.setScalar(s);
    const p = reduced ? 1 : range(st.H - box.rect.top, st.H * 0.05, st.H * 0.8);
    cans.current.forEach((g, i) => {
      if (!g) return;
      const q = smooth(clamp01(p * 1.8 - Math.abs(i - 2) * 0.22));
      const hover = stage.hoveredCan === 100 + i ? 0.28 : 0;
      g.userData.h = damp(g.userData.h || 0, hover, 10, dt);
      const mid = 2 - Math.abs(i - 2);
      g.position.set((i - 2) * 1.62, -0.1 + mid * 0.05 + g.userData.h + (1 - q) * -3.2, mid * 0.24 - 0.3);
      g.rotation.set(0.02, (i - 2) * -0.12 + (1 - q) * 3.2 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.5 + i) * 0.08) + g.userData.h * 1.2, 0);
    });
  });

  return (
    <group ref={root}>
      {flavors.map((f, i) => (
        <group key={f.id} ref={(el) => (cans.current[i] = el)}>
          <Can flavor={f} still={reduced} />
        </group>
      ))}
      {rubble.map((c, i) => (
        <IceCube key={i} variant={i} simple={simple} position={c.p} rotation={c.r} scale={c.s} />
      ))}
      <GroundShadow position={[0, -1.62, 0.3]} scale={[12, 4.4, 1]} opacity={0.35} />
    </group>
  );
}
