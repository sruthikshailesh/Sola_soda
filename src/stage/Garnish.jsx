import React, { useMemo } from 'react';
import * as THREE from 'three';

/* Procedural fruit, herbs and spices. No external models or images. */

const cache = new Map();
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const CITRUS = {
  orange: { rind: '#e8541a', pith: '#ffe9cf', deep: '#7d0a14', mid: '#cf1f1c', edge: '#ff6a2b' },
  yuzu: { rind: '#f0c91f', pith: '#fffbe0', deep: '#e0b91a', mid: '#f3da4a', edge: '#fff0a0' },
  lime: { rind: '#3f9a1c', pith: '#f1ffd8', deep: '#6fae24', mid: '#98cf3f', edge: '#cdee7d' },
};

/** Cut citrus face: tapered segments packed with individual juice sacs. */
function citrusFace(kind) {
  return memo(`face-${kind}`, () => {
    const c = CITRUS[kind];
    const S = 1024;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const rand = seeded(kind.length * 991 + 7);
    g.translate(S / 2, S / 2);
    const R = S / 2;
    g.fillStyle = c.rind;
    g.fillRect(-R, -R, S, S);
    g.fillStyle = c.pith;
    g.beginPath();
    g.arc(0, 0, R * 0.935, 0, 7);
    g.fill();
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + 0.035;
      const a1 = ((i + 1) / n) * Math.PI * 2 - 0.035;
      const am = (a0 + a1) / 2;
      const inner = R * 0.09;
      const outer = R * (0.84 + rand() * 0.02);
      g.save();
      g.beginPath();
      g.moveTo(Math.cos(am) * inner, Math.sin(am) * inner);
      g.lineTo(Math.cos(a0) * outer * 0.93, Math.sin(a0) * outer * 0.93);
      g.quadraticCurveTo(Math.cos(a0 + 0.03) * outer, Math.sin(a0 + 0.03) * outer, Math.cos(a0 + 0.09) * outer, Math.sin(a0 + 0.09) * outer);
      g.arc(0, 0, outer, a0 + 0.09, a1 - 0.09);
      g.quadraticCurveTo(Math.cos(a1 - 0.03) * outer, Math.sin(a1 - 0.03) * outer, Math.cos(a1) * outer * 0.93, Math.sin(a1) * outer * 0.93);
      g.closePath();
      g.clip();
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, outer);
      grad.addColorStop(0, c.edge);
      grad.addColorStop(0.45, c.mid);
      grad.addColorStop(0.85, i % 3 === 0 ? c.deep : c.mid);
      grad.addColorStop(1, c.edge);
      g.fillStyle = grad;
      g.fillRect(-R, -R, S, S);
      for (let k = 0; k < 150; k++) {
        const a = a0 + rand() * (a1 - a0);
        const r = inner + Math.sqrt(rand()) * (outer - inner);
        const len = 26 + rand() * 40;
        g.save();
        g.rotate(a);
        g.translate(r, 0);
        g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.13)' : kind === 'orange' ? 'rgba(80,0,10,0.2)' : 'rgba(120,110,0,0.12)';
        g.beginPath();
        g.ellipse(0, 0, len, 4 + rand() * 7, 0, 0, 7);
        g.fill();
        g.restore();
      }
      g.restore();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
}

function peelBump() {
  return memo('peel', () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const g = cv.getContext('2d');
    g.fillStyle = '#999';
    g.fillRect(0, 0, 512, 512);
    const rand = seeded(77);
    for (let i = 0; i < 2600; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 2 + rand() * 4;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(40,40,40,0.7)');
      gr.addColorStop(1, 'rgba(120,120,120,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2);
    return t;
  });
}

const std = (key, opts) => memo(`m-${key}`, () => new THREE.MeshPhysicalMaterial({ roughness: 0.55, ...opts }));

function citrusMats(kind) {
  return {
    face: std(`face-${kind}`, { map: citrusFace(kind), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.7 }),
    rind: std(`rind-${kind}`, { color: CITRUS[kind].rind, bumpMap: peelBump(), bumpScale: 1.4, roughness: 0.42, clearcoat: 0.35 }),
  };
}

function Slice({ kind }) {
  const m = citrusMats(kind);
  const side = memo('slice-side', () => new THREE.CylinderGeometry(0.5, 0.5, 0.085, 56, 1, true));
  const face = memo('slice-face', () => new THREE.CircleGeometry(0.5, 56));
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={side} material={m.rind} />
      <mesh geometry={face} material={m.face} position={[0, 0.0426, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={face} material={m.face} position={[0, -0.0426, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function Half({ kind }) {
  const m = citrusMats(kind);
  const dome = memo('half-dome', () => new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2));
  const face = memo('slice-face', () => new THREE.CircleGeometry(0.5, 56));
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={dome} material={m.rind} />
      <mesh geometry={face} material={m.face} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

/** Thin blade bent along its length with a folded midrib. */
function leafGeometry(len, width, bend) {
  return memo(`leaf-${len}-${width}-${bend}`, () => {
    const geo = new THREE.PlaneGeometry(width, len, 6, 14);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / len + 0.5;
      const w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)), 0.75);
      const x = p.getX(i) * w;
      p.setXYZ(i, x, t * len, Math.abs(x) * 0.5 - bend * t * t);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

function Sprig({ needles = false }) {
  const mat = needles
    ? std('rosemary', { color: '#4f7d4a', roughness: 0.6, side: THREE.DoubleSide })
    : std('mint', { color: '#3f9a45', roughness: 0.42, clearcoat: 0.3, side: THREE.DoubleSide });
  const stemMat = std('stem', { color: needles ? '#6a5a3c' : '#5d8f49', roughness: 0.8 });
  const stem = memo('stem', () => {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.62, 0), new THREE.Vector3(0.03, -0.1, 0.03), new THREE.Vector3(-0.02, 0.4, -0.02), new THREE.Vector3(0.05, 0.66, 0),
    ]);
    return new THREE.TubeGeometry(path, 24, 0.015, 7);
  });
  const leaves = useMemo(() => {
    const rand = seeded(needles ? 313 : 727);
    const n = needles ? 70 : 9;
    return Array.from({ length: n }, (_, i) => {
      const t = i / n;
      return {
        y: -0.5 + t * 1.14,
        a: i * 2.4,
        tilt: (needles ? 0.75 : 1.0) - t * 0.4 + rand() * 0.2,
        s: (needles ? 0.85 + rand() * 0.4 : 0.75 + rand() * 0.4) * (1 - Math.max(0, t - 0.7)),
      };
    });
  }, [needles]);
  const geo = needles ? leafGeometry(0.24, 0.034, 0.05) : leafGeometry(0.36, 0.22, 0.1);
  const place = (m) => {
    if (!m) return;
    const o = new THREE.Object3D();
    o.rotation.order = 'YXZ';
    leaves.forEach((l, i) => {
      o.position.set(0, l.y, 0);
      o.rotation.set(l.tilt, l.a, 0);
      o.scale.setScalar(l.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return (
    <group>
      <mesh geometry={stem} material={stemMat} />
      <instancedMesh ref={place} args={[geo, mat, leaves.length]} frustumCulled={false} />
    </group>
  );
}

function Blackberry() {
  const beads = useMemo(() => {
    const out = [];
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const y = 0.3 - t * 0.62;
      const rad = 0.235 * Math.pow(Math.sin(Math.PI * (0.13 + t * 0.77)), 0.8);
      const n = Math.max(3, Math.round((rad * Math.PI * 2) / 0.115));
      for (let i = 0; i < n; i++) {
        const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2;
        out.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
      }
    }
    return out;
  }, []);
  const geo = memo('drupe', () => new THREE.SphereGeometry(0.068, 16, 12));
  const mat = std('berry', { color: '#2a0730', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.5, sheenColor: new THREE.Color('#a0307a') });
  const ref = (m) => {
    if (!m) return;
    const o = new THREE.Object3D();
    beads.forEach((b, i) => {
      o.position.set(...b);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, mat, beads.length]} frustumCulled={false} />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[0, 0.28, 0]} rotation={[0, i * 1.257, 0]}>
          <mesh geometry={leafGeometry(0.2, 0.08, 0.05)} rotation={[1.25, 0, 0]} material={std('mint', { color: '#3f9a45', side: THREE.DoubleSide })} />
        </group>
      ))}
    </group>
  );
}

function Hibiscus() {
  const petal = memo('petal', () => {
    const geo = new THREE.PlaneGeometry(0.62, 0.66, 14, 14);
    const p = geo.attributes.position;
    const cols = [];
    const a = new THREE.Color('#5c0630');
    const b = new THREE.Color('#f02d7d');
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / 0.66 + 0.5;
      const u = p.getX(i) / 0.31;
      const w = Math.pow(Math.sin(Math.PI * Math.min(0.9, t * 0.72 + 0.1)), 0.9);
      const x = p.getX(i) * w;
      const ruffle = Math.sin(u * 9) * 0.028 * t * t;
      p.setXYZ(i, x, t * 0.62, 0.2 * t - 0.3 * t * t * t + ruffle + Math.abs(u) * 0.05);
      const c = a.clone().lerp(b, Math.min(1, t * 1.7));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  });
  const mat = std('petal', { vertexColors: true, roughness: 0.5, sheen: 1, sheenColor: new THREE.Color('#ff9ac8'), side: THREE.DoubleSide });
  const pollen = std('pollen', { color: '#ffc83d', roughness: 0.6 });
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={petal} material={mat} rotation={[0, 0, (i / 5) * Math.PI * 2]} position={[0, 0, i * 0.004]} />
      ))}
      <mesh position={[0, 0.02, 0.2]} rotation={[Math.PI / 2 - 0.15, 0, 0]} material={std('stamen', { color: '#e0487f' })}>
        <cylinderGeometry args={[0.016, 0.03, 0.4, 10]} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} material={pollen} position={[Math.cos(i * 2.4) * 0.045, 0.04 + Math.sin(i * 2.4) * 0.045, 0.24 + i * 0.011]}>
          <sphereGeometry args={[0.016, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Peach() {
  const face = memo('peach-face', () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    gr.addColorStop(0, '#b3322f');
    gr.addColorStop(0.36, '#e0604a');
    gr.addColorStop(0.5, '#ffe2b8');
    gr.addColorStop(0.9, '#ffeccb');
    gr.addColorStop(0.97, '#ffb98a');
    gr.addColorStop(1, '#ef7a55');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    const rand = seeded(55);
    g.translate(256, 256);
    for (let i = 0; i < 150; i++) {
      const a = rand() * 6.28;
      g.strokeStyle = `rgba(200,50,50,${0.08 + rand() * 0.22})`;
      g.lineWidth = 1 + rand() * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 78, Math.sin(a) * 78);
      g.lineTo(Math.cos(a) * (120 + rand() * 60), Math.sin(a) * (120 + rand() * 60));
      g.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  const dome = memo('peach-dome', () => {
    const geo = new THREE.SphereGeometry(0.5, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = geo.attributes.position;
    const cols = [];
    const a = new THREE.Color('#ffc48c');
    const b = new THREE.Color('#e4483a');
    for (let i = 0; i < p.count; i++) {
      const m = 0.5 + 0.5 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 3 + 1);
      const c = a.clone().lerp(b, m * 0.85);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    return geo;
  });
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={dome} material={std('peach-skin', { vertexColors: true, roughness: 0.75, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffe2cf') })} />
      <mesh rotation={[Math.PI / 2, 0, 0]} material={std('peach-flesh', { map: face, roughness: 0.3, clearcoat: 0.5 })}>
        <circleGeometry args={[0.5, 48]} />
      </mesh>
      <mesh position={[0, -0.02, 0]} scale={[0.155, 0.1, 0.19]} material={std('pit', { color: '#6b2f1c', roughness: 0.85, bumpMap: peelBump(), bumpScale: 5 })}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
    </group>
  );
}

function Ginger() {
  const mat = std('ginger', { color: '#d9ad6d', roughness: 0.8, bumpMap: peelBump(), bumpScale: 2.5 });
  const cut = std('ginger-cut', { color: '#ffe7a0', roughness: 0.45 });
  const knob = (p, r, s) => (
    <mesh position={p} rotation={r} scale={s} material={mat}>
      <capsuleGeometry args={[0.13, 0.32, 8, 20]} />
    </mesh>
  );
  return (
    <group>
      {knob([0, 0, 0], [0, 0, 1.3], [1, 1.25, 0.8])}
      {knob([0.17, 0.15, 0.02], [0.2, 0, -0.35], [0.8, 0.8, 0.72])}
      {knob([-0.16, 0.13, -0.02], [-0.1, 0, 0.5], [0.7, 0.62, 0.66])}
      {knob([-0.05, -0.15, 0.03], [0.1, 0, -0.9], [0.66, 0.6, 0.62])}
      <mesh position={[0.345, -0.085, 0]} rotation={[0, 1.35, 0]} scale={[0.8, 1, 1]} material={cut}>
        <circleGeometry args={[0.09, 24]} />
      </mesh>
    </group>
  );
}

function KolaNut() {
  const mat = std('kola', { color: '#7a3417', roughness: 0.4, clearcoat: 0.5, bumpMap: peelBump(), bumpScale: 1.2 });
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.13, 0, 0]} rotation={[0, 0, s * 0.12]} scale={[0.17, 0.27, 0.22]} material={mat}>
          <sphereGeometry args={[1, 28, 20]} />
        </mesh>
      ))}
    </group>
  );
}

function Vanilla() {
  const pod = (o) =>
    memo(`pod-${o}`, () => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.1 + o, -0.75, 0), new THREE.Vector3(0.07 - o, -0.25, 0.05), new THREE.Vector3(-0.03 + o, 0.3, -o), new THREE.Vector3(0.12 + o, 0.72, 0.02),
      ]);
      return new THREE.TubeGeometry(c, 40, 0.032, 10);
    });
  const mat = std('vanilla', { color: '#2b160c', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const petalMat = std('orchid', { color: '#fff3cf', roughness: 0.5, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#fff') });
  return (
    <group>
      <mesh geometry={pod(0)} material={mat} />
      <mesh geometry={pod(0.07)} material={mat} rotation={[0, 0.6, 0.14]} />
      <group position={[0.05, 0.2, 0.09]} scale={0.8}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]}>
            <mesh geometry={leafGeometry(0.34, 0.16, -0.08)} material={petalMat} />
          </group>
        ))}
        <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={std('orchid-lip', { color: '#ffd35c' })}>
          <coneGeometry args={[0.055, 0.12, 14, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}

function Cinnamon() {
  const geo = memo('cinnamon', () => {
    const s = new THREE.Shape();
    const pt = (a, r, side) => [side * (0.075 + Math.cos(a) * r), Math.sin(a) * r];
    for (let k = 0; k <= 40; k++) {
      const a = Math.PI - (k / 40) * 5.6;
      const [x, y] = pt(a, 0.075 - k * 0.0009, 1);
      k ? s.lineTo(x, y) : s.moveTo(x, y);
    }
    for (let k = 40; k >= 0; k--) {
      const a = Math.PI - (k / 40) * 5.6;
      const [x, y] = pt(a, 0.055 - k * 0.0009, 1);
      s.lineTo(x, y);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.05, bevelEnabled: false });
    g.translate(0, 0, -0.52);
    return g;
  });
  const mat = std('cinnamon', { color: '#a4582a', roughness: 0.8, side: THREE.DoubleSide });
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={geo} material={mat} />
      <mesh geometry={geo} material={mat} rotation={[0, 0, Math.PI]} position={[-0.004, 0.01, 0]} />
    </group>
  );
}

const KIT = {
  orangeSlice: () => <Slice kind="orange" />,
  orangeHalf: () => <Half kind="orange" />,
  yuzuSlice: () => <Slice kind="yuzu" />,
  yuzuHalf: () => <Half kind="yuzu" />,
  limeSlice: () => <Slice kind="lime" />,
  limeHalf: () => <Half kind="lime" />,
  rosemary: () => <Sprig needles />,
  mint: () => <Sprig />,
  berry: Blackberry,
  hibiscus: Hibiscus,
  peach: Peach,
  ginger: Ginger,
  kola: KolaNut,
  vanilla: Vanilla,
  cinnamon: Cinnamon,
};

/** Five hero pieces per flavor, matched to the real ingredient list. */
export const GARNISH = {
  'blood-orange': ['orangeHalf', 'rosemary', 'orangeSlice', 'orangeSlice', 'rosemary'],
  'yuzu-lime': ['yuzuHalf', 'mint', 'limeSlice', 'limeHalf', 'yuzuSlice'],
  'wild-berry': ['hibiscus', 'berry', 'berry', 'hibiscus', 'berry'],
  'white-peach': ['peach', 'ginger', 'mint', 'peach', 'ginger'],
  'midnight-cola': ['vanilla', 'kola', 'cinnamon', 'kola', 'orangeSlice'],
};

export function GarnishPiece({ type }) {
  const Piece = KIT[type];
  return <Piece />;
}
