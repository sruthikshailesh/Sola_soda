import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { CanRing, Orbiters, Fizz, SugarPile, Crate, Lineup, placeOnAnchor } from './scenes';
import { refreshLabels, CAN_HEIGHT } from './Can';
import { stage, clamp01, smooth, range, enterProgress, pinProgress, steppedIndex } from './store';
import { clearLabelTextureCache } from '../utils/canTexture';
import { usePageVisible } from '../utils/hooks';

const { damp, lerp } = THREE.MathUtils;
const CAM_Z = 10;
const FOV = 28;

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Reads the page once per frame and writes every scene parameter into `st`.
 * It mounts first, so all other components see this frame's numbers.
 */
function Director({ st, flavors, chosenIndex, onSnap, onDisplay, reduced }) {
  const { camera, size } = useThree();
  const rot = useRef(chosenIndex);
  const target = useRef(chosenIndex);
  const lastScroll = useRef(0);
  const lastShown = useRef(-1);

  useEffect(() => {
    // Turn the short way round to the new flavor
    const cur = target.current;
    let d = (chosenIndex - cur) % 5;
    if (d > 2) d -= 5;
    if (d < -2) d += 5;
    target.current = cur + d;
  }, [chosenIndex]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const now = performance.now();
    st.camera = camera;
    st.W = size.width;
    st.H = size.height;
    st.k = (2 * CAM_Z * Math.tan((FOV * Math.PI) / 360)) / size.height;
    st.halfW = (size.width * st.k) / 2;

    const ringSec = stage.anchors.get('ringSection');
    const inSec = stage.anchors.get('insideSection');
    const tRing = smooth(enterProgress(ringSec));
    const pRing = pinProgress(ringSec);
    const tIn = smooth(enterProgress(inSec));
    const pIn = pinProgress(inSec);

    // ---- where the can is ----
    const hero = placeOnAnchor('hero', st, 9);
    const ring = placeOnAnchor('ring', st, 9);
    const inside = placeOnAnchor('inside', st, 9);
    let from = hero;
    let to = null;
    let mix = 0;
    if (ring) {
      if (tIn > 0) [from, to, mix] = [ring, inside, tIn];
      else [from, to, mix] = [hero, ring, tRing];
    } else if (inside && (!hero || hero.rect.bottom < 0)) from = inside;
    from = from || to;
    to = to || from;
    st.ringVisible = !!from;
    if (from) {
      const fit = (b, extraH) => Math.min(b.h / (CAN_HEIGHT * extraH), b.w / 1.7);
      const spreadW = st.W < 1024 ? 3.1 : 3.9;
      const sFrom = from === inside ? Math.min(fit(from, 1.62), from.w / spreadW) : fit(from, 1.06);
      const sTo = to === inside ? Math.min(fit(to, 1.62), to.w / spreadW) : fit(to, 1.06);
      st.ringScale = lerp(sFrom, sTo, mix);
      st.ringX = lerp(from.x, to.x, mix);
      st.ringY = lerp(from.y, to.y, mix);
      const bottom = (st.H / 2 - st.ringY / st.k) + (st.ringScale * CAN_HEIGHT) / st.k;
      if (bottom < -st.H * 0.4) st.ringVisible = false;
    }

    // ---- which can is in front ----
    rot.current = reduced ? target.current : damp(rot.current, target.current, 5.5, dt);
    const stop = ringSec ? steppedIndex(pRing, 5) + smooth(range(tIn, 0, 0.42)) : 0;
    st.ringRot = rot.current + stop;
    st.spread = ring ? tRing * (1 - smooth(range(tIn, 0.42, 1))) : 0;
    st.ringRx = Math.min(2.7, (st.halfW * 1.02) / Math.max(st.ringScale, 0.01) - 0.1) * st.ringScale;
    st.spin = reduced ? 0 : (tRing + tIn) * Math.PI * 2;

    const shown = tRing > 0.5 && tIn < 0.5 && ringSec ? ((Math.round(st.ringRot) % 5) + 5) % 5 : -1;
    if (shown !== lastShown.current) {
      lastShown.current = shown;
      onDisplay(shown);
    }

    // ---- opening the can up ----
    const opened = reduced ? (from === inside && !ring ? 1 : 0) : smooth(range(pIn, 0.02, 0.24));
    st.open = opened;
    st.lift = opened * 0.62;

    // ---- crack-open sequence: the can bows to show its lid ----
    let bow = 0;
    let kick = 0;
    let tab = stage.isOpen ? 1 : 0;
    let shock = 0;
    const el = stage.crack.startedAt < 0 ? 99 : (now - stage.crack.startedAt) / 1000;
    if (el < 2.6) {
      if (reduced) {
        bow = 0;
      } else {
        bow = el < 0.7 ? smooth(el / 0.7) : el < 1.6 ? 1 : 1 - smooth(clamp01((el - 1.6) / 1));
        tab = el < 0.75 ? 0 : 1;
        if (el > 0.85) {
          const q = clamp01((el - 0.85) / 0.55);
          kick = Math.sin(q * Math.PI) * (1 - q * 0.5);
          shock = Math.sin(clamp01((el - 0.85) / 1.3) * Math.PI);
        }
      }
      if ((el > 0.82 || reduced) && !stage.crack.snapped) {
        stage.crack.snapped = true;
        stage.crack.burst = true;
        onSnap();
      }
    } else if (stage.crack.burst) stage.crack.burst = false;
    st.tab = Math.max(tab, 0);
    st.shock = shock;
    st.kickY = -kick * 0.16 * (st.ringScale || 1);
    st.pullZ = bow * 1.5;
    const heroness = ring ? 1 - tRing : 1 - opened;
    st.tiltX = bow * 0.95 + kick * 0.12 + opened * 0.12;
    st.tiltZ = lerp(lerp(-0.05, 0, opened), -0.11, heroness) * (1 - bow);

    // Full garnish in the hero and the opened can, lighter in the ring
    st.garnish = 1 - st.spread;

    // ---- drag and pointer ----
    if (!stage.drag.active && now - stage.drag.idleAt > 1600) {
      const two = Math.PI * 2;
      const w = ((((stage.drag.rot + Math.PI) % two) + two) % two) - Math.PI;
      stage.drag.rot = damp(w, 0, 3, dt);
    }
    stage.pointer.x = damp(stage.pointer.x, stage.pointer.tx || 0, 4, dt);
    stage.pointer.y = damp(stage.pointer.y, stage.pointer.ty || 0, 4, dt);

    // Loose pieces tumble a little with scroll speed
    const dy = window.scrollY - lastScroll.current;
    lastScroll.current = window.scrollY;
    st.scrollSpin = damp(st.scrollSpin || 0, reduced ? 0 : THREE.MathUtils.clamp(dy * 0.006, -0.6, 0.6), 5, dt);

    const sb = stage.anchors.get('sugarB');
    st.sugarW = sb ? sb.getBoundingClientRect().width * st.k : 1;
  });
  return null;
}

function Studio({ flavor }) {
  const rim = useRef();
  const target = useMemo(() => new THREE.Color(flavor.theme.primary), [flavor]);
  useFrame((_, dt) => rim.current.color.lerp(target, Math.min(1, dt * 4)));
  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#4b4e55']} />
        <Lightformer intensity={3.2} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[9, 7, 1]} />
        <Lightformer intensity={7} position={[-5, 1, 3]} rotation-y={Math.PI / 2.6} scale={[1.6, 9, 1]} />
        <Lightformer intensity={2.2} position={[5.5, 0.5, 2]} rotation-y={-Math.PI / 2.4} scale={[3.4, 8, 1]} color="#fff3e6" />
        <Lightformer intensity={0.9} position={[0, 0, 8]} rotation-y={Math.PI} scale={[8, 3, 1]} />
        <Lightformer intensity={1.2} position={[0, -5, 2]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} color="#c9d2de" />
      </Environment>
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 6, 6]} intensity={1.7} />
      <directionalLight ref={rim} position={[4, 2, -4]} intensity={3} />
    </>
  );
}

export default function StageCanvas({
  flavors, chosenIndex, displayFlavor, slots, sugarGrams, reduced, isMobile, onReady, onFail, onSnap, onDisplay,
}) {
  const pageVisible = usePageVisible();
  const st = useMemo(() => ({ ringScale: 1, garnish: 1, spread: 0, open: 0, lift: 0, tab: 0, shock: 0, tiltX: 0, tiltZ: 0, pullZ: 0, kickY: 0, spin: 0, scrollSpin: 0 }), []);
  const [active, setActive] = useState(true);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 1.75));

  // Only draw while a section that contains 3D is close to the screen
  useEffect(() => {
    const near = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target)));
        setActive(near.size > 0);
      },
      { rootMargin: '45% 0px' }
    );
    stage.anchors.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduced]);

  // Labels are drawn on canvas, so redraw them once the brand fonts are in
  useEffect(() => {
    let live = true;
    Promise.all(
      ['800 80px "Syne Variable"', '700 80px "Fraunces Variable"', '600 24px "Plus Jakarta Sans Variable"'].map((f) => document.fonts.load(f, 'SOLA'))
    )
      .catch(() => {})
      .then(() => {
        if (!live) return;
        clearLabelTextureCache();
        refreshLabels(flavors);
      });
    return () => {
      live = false;
    };
  }, [flavors]);

  useEffect(() => {
    if (reduced || isMobile) return;
    const move = (e) => {
      stage.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduced, isMobile]);

  const running = active && pageVisible;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-10"
      style={{ height: '100lvh', visibility: active ? 'visible' : 'hidden' }}
    >
      <Boundary onFail={onFail}>
        <Canvas
          frameloop={running ? 'always' : 'never'}
          dpr={dpr}
          camera={{ position: [0, 0, CAM_Z], fov: FOV, near: 1, far: 40 }}
          style={{ pointerEvents: 'none' }}
          resize={{ scroll: false }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92 }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              onFail();
            });
            requestAnimationFrame(() => requestAnimationFrame(onReady));
          }}
        >
          <Director st={st} flavors={flavors} chosenIndex={chosenIndex} onSnap={onSnap} onDisplay={onDisplay} reduced={reduced} />
          <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.85, d - 0.3))} />
          <Studio flavor={displayFlavor} />
          <CanRing flavors={flavors} st={st} reduced={reduced} />
          <Orbiters flavors={flavors} st={st} simple={isMobile} reduced={reduced} />
          <Fizz st={st} count={isMobile ? 34 : 70} reduced={reduced} />
          <SugarPile anchor="sugarA" grams={sugarGrams} st={st} reduced={reduced} delay={0.1} />
          <SugarPile anchor="sugarB" grams={39} st={st} reduced={reduced} />
          <Crate slots={slots} flavors={flavors} color={displayFlavor.theme.labelBgBottom} st={st} reduced={reduced} />
          <Lineup flavors={flavors} st={st} simple={isMobile} reduced={reduced} />
        </Canvas>
      </Boundary>
    </div>
  );
}
