import React, { useRef, useEffect, useState, Component, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SodaCan } from './SodaCan';
import { IceCubes } from './IceCubes';
import { FizzBubbles, FizzBurst } from './FizzBubbles';
import { GarnishOrbs } from './GarnishOrbs';
import { getSoftboxGradientTexture } from '../../utils/canTexture';
import { useInViewport, usePageVisible } from '../../utils/hooks';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Fallback still can matching the active flavor (also shown while the 3D chunk lazy-loads).
 */
export function FallbackCan({ flavor, className = '' }) {
  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`}>
      <div className="relative flex flex-col items-center">
        <div className="h-3 w-[132px] rounded-t-full bg-gradient-to-r from-[#8e97a1] via-[#f7f9fc] to-[#7f8892]" />
        <div
          className="h-3 w-[158px] rounded-t-lg"
          style={{ background: 'linear-gradient(90deg, #98a1ab 0%, #f1f5f9 36%, #cfd6de 64%, #7c858f 100%)' }}
        />
        <div
          className="relative flex h-[288px] w-[176px] flex-col items-center justify-between overflow-hidden rounded-[14px] border border-white/20 px-4 py-6 text-center"
          style={{
            background: `linear-gradient(180deg, ${flavor.theme.labelBgTop}, ${flavor.theme.primary} 55%, ${flavor.theme.labelBgBottom})`,
            boxShadow: `0 34px 80px ${flavor.theme.shadowTint}`,
          }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.22) 26%, rgba(255,255,255,0.03) 56%, rgba(0,0,0,0.3) 100%)',
            }}
          />
          <span className="relative z-10 tabular-data text-[12px] font-semibold tracking-[0.2em] text-white/85">
            NO. {flavor.number}
          </span>
          <div className="relative z-10">
            <div className="font-display text-4xl font-extrabold leading-none tracking-[-0.04em] text-white">
              SOLA
            </div>
            <div className="mt-4 font-serif text-xl font-bold leading-tight text-white">
              {flavor.name}
            </div>
          </div>
          <div className="relative z-10 rounded-full bg-black/35 px-3 py-1 tabular-data text-[12px] text-white/95">
            {flavor.stats.calories} cal • {flavor.stats.sugar} g
          </div>
        </div>
        <div className="h-3 w-[144px] rounded-b-lg bg-gradient-to-r from-[#7f8791] via-[#e6ecf2] to-[#6e7680]" />
      </div>
    </div>
  );
}

function CanStageRig({
  flavor,
  isOpen,
  crackSeqId,
  onSealSnap,
  showCondensation,
  showIce,
  showBubbles,
  autoSway,
  reducedMotion,
  stageOffsetX,
  stageOffsetY,
  canScale,
  dragRotationRef,
  dragIdleTimerRef,
  isDraggingRef,
  quality,
}) {
  const stageGroupRef = useRef();
  const canGroupRef = useRef();
  const rimLightRef = useRef();
  const fillLightRef = useRef();
  const { camera } = useThree();

  // Delayed texture swap: spins 360° and swaps the visible label when facing away (~180°)
  const [displayedFlavor, setDisplayedFlavor] = useState(flavor);
  const spinAnimRef = useRef({ active: false, startTime: 0, swapped: false, pending: flavor });

  // Interruptible 2.2s "Crack Open Can" choreography state
  const crackAnimRef = useRef({ active: false, startTime: 0, soundFired: false, burstFired: false });
  const [localBurstKey, setLocalBurstKey] = useState(0);
  const [tabLift, setTabLift] = useState(0);

  // Target colors for smooth 700ms light blending
  const targetRimColor = useMemo(() => new THREE.Color(flavor.theme.primary), [flavor.theme.primary]);
  const targetFillColor = useMemo(() => new THREE.Color(flavor.theme.lightTemp), [flavor.theme.lightTemp]);
  const softboxTex = useMemo(() => getSoftboxGradientTexture(), []);

  // Trigger flavor switch spin transition
  useEffect(() => {
    if (flavor.id === displayedFlavor.id && !spinAnimRef.current.active) return;
    if (reducedMotion) {
      setDisplayedFlavor(flavor);
      return;
    }
    spinAnimRef.current = {
      active: true,
      startTime: performance.now(),
      swapped: false,
      pending: flavor,
    };
  }, [flavor, displayedFlavor.id, reducedMotion]);

  // Trigger signature 2.2s Crack Open sequence
  useEffect(() => {
    if (crackSeqId === 0) return;
    if (reducedMotion) {
      setTabLift(1);
      onSealSnap?.();
      setLocalBurstKey((k) => k + 1);
      return;
    }
    crackAnimRef.current = {
      active: true,
      startTime: performance.now(),
      soundFired: false,
      burstFired: false,
    };
  }, [crackSeqId, reducedMotion, onSealSnap]);

  // Reset tab immediately when user seals the can again
  useEffect(() => {
    if (!isOpen && !crackAnimRef.current.active) {
      setTabLift(0);
    }
  }, [isOpen]);

  // Smooth adaptive FPS step-down state (optional light hint)
  const baseCamPos = useMemo(() => new THREE.Vector3(0, 0.16, 5.4), []);
  const lookTarget = useMemo(() => new THREE.Vector3(stageOffsetX, stageOffsetY, 0), [stageOffsetX, stageOffsetY]);
  const tempCam = useMemo(() => new THREE.Vector3(), []);
  const tempLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const now = performance.now();

    // Blend rim & fill light temperatures smoothly over ~700ms
    if (rimLightRef.current) rimLightRef.current.color.lerp(targetRimColor, Math.min(dt * 4.2, 1));
    if (fillLightRef.current) fillLightRef.current.color.lerp(targetFillColor, Math.min(dt * 4.2, 1));

    // Handle 2-second idle ease-back to front brand pose after user releases drag
    if (!isDraggingRef.current && now - dragIdleTimerRef.current > 2000) {
      // Shortest angular path back to 0 (facing camera)
      const wrapped = ((dragRotationRef.current + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      dragRotationRef.current = THREE.MathUtils.lerp(wrapped, 0, Math.min(dt * 3.8, 1));
      if (Math.abs(dragRotationRef.current) < 0.002) dragRotationRef.current = 0;
    }

    // Flavor-switch 360° spin & midpoint texture swap
    let spinOffsetY = 0;
    if (spinAnimRef.current.active) {
      const elapsed = (now - spinAnimRef.current.startTime) / 700;
      const p = Math.min(1, elapsed);
      // Smooth ease-in-out cubic
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      spinOffsetY = eased * Math.PI * 2;
      if (p >= 0.48 && !spinAnimRef.current.swapped) {
        spinAnimRef.current.swapped = true;
        setDisplayedFlavor(spinAnimRef.current.pending);
      }
      if (p >= 1) {
        spinAnimRef.current.active = false;
      }
    }

    // Signature 2.2s "Crack Open Can" sequence
    let camLiftY = 0;
    let camPullZ = 0;
    let canTiltX = 0.05;
    let canKickY = 0;
    let canKickZ = -0.07;

    if (crackAnimRef.current.active) {
      const el = (now - crackAnimRef.current.startTime) / 1000;
      if (el < 0.65) {
        // Phase A: rise camera to reveal lid deck & angled pull tab
        const k = el / 0.65;
        const e = 1 - Math.pow(1 - k, 3);
        camLiftY = e * 2.15;
        camPullZ = -e * 1.1;
        canTiltX = 0.05 + e * 0.2;
      } else if (el < 1.15) {
        // Phase B: tab lifts, seal gives, can kicks back slightly, sound + mist burst fire in sync!
        camLiftY = 2.15;
        camPullZ = -1.1;
        const k = (el - 0.65) / 0.5;
        const tabE = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
        setTabLift(tabE);
        if (!crackAnimRef.current.soundFired) {
          crackAnimRef.current.soundFired = true;
          onSealSnap?.();
        }
        if (el >= 0.72 && !crackAnimRef.current.burstFired) {
          crackAnimRef.current.burstFired = true;
          setLocalBurstKey((b) => b + 1);
        }
        // Subtle recoil kick
        const recoil = Math.sin(k * Math.PI);
        canKickY = -recoil * 0.09;
        canTiltX = 0.25 - recoil * 0.14;
      } else if (el < 2.2) {
        // Phase C: settle gracefully back to brand-first hero framing
        const k = (el - 1.15) / 1.05;
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        camLiftY = (1 - e) * 2.15;
        camPullZ = -(1 - e) * 1.1;
        canTiltX = 0.25 - e * 0.2;
      } else {
        crackAnimRef.current.active = false;
        setTabLift(1);
      }
    }

    // Apply smooth camera movement (never hijacks page scroll!)
    tempCam.set(baseCamPos.x + stageOffsetX * 0.22, baseCamPos.y + camLiftY, baseCamPos.z + camPullZ);
    camera.position.lerp(tempCam, reducedMotion ? 1 : Math.min(dt * 8, 1));
    tempLook.set(stageOffsetX, stageOffsetY + (camLiftY > 0.2 ? 0.55 : 0), 0);
    camera.lookAt(tempLook);

    // Apply resting brand-first pose (±10° sway) + drag + spin
    if (canGroupRef.current) {
      const sway = autoSway && !reducedMotion && !isDraggingRef.current ? Math.sin(t * 0.62) * 0.175 : 0;
      const hoverFloat = reducedMotion ? 0 : Math.sin(t * 1.05) * 0.065;

      canGroupRef.current.position.y = hoverFloat + canKickY;
      canGroupRef.current.rotation.y = dragRotationRef.current + sway + spinOffsetY;
      canGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        canGroupRef.current.rotation.x,
        canTiltX,
        Math.min(dt * 6, 1)
      );
      canGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        canGroupRef.current.rotation.z,
        canKickZ,
        Math.min(dt * 6, 1)
      );
    }

    if (stageGroupRef.current) {
      stageGroupRef.current.position.x = THREE.MathUtils.lerp(
        stageGroupRef.current.position.x,
        stageOffsetX,
        Math.min(dt * 7, 1)
      );
      stageGroupRef.current.position.y = THREE.MathUtils.lerp(
        stageGroupRef.current.position.y,
        stageOffsetY,
        Math.min(dt * 7, 1)
      );
    }
  });

  return (
    <>
      {/* Large, soft photographic gradient studio lighting — eliminates harsh black rims on silver aluminum */}
      <Environment resolution={256} frames={1}>
        {/* Broad overhead dome softbox for luminous silver lid falloff */}
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 5.5, 1.5]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[10, 9, 1]}
          color="#f8faff"
          map={softboxTex}
        />
        {/* Main vertical left softbox strip for iconic crisp specular highlight down the can wall */}
        <Lightformer
          form="rect"
          intensity={4.0}
          position={[-4.2, 0.5, 3.2]}
          rotation={[0, Math.PI / 3.4, 0]}
          scale={[2.2, 9.5, 1]}
          color="#ffffff"
          map={softboxTex}
        />
        {/* Wide right soft fill wrap for gentle silver gradient on opposite curve */}
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[5.0, 0.6, 2.0]}
          rotation={[0, -Math.PI / 2.5, 0]}
          scale={[5.5, 8.5, 1]}
          color="#edf2fa"
          map={softboxTex}
        />
        {/* Rear fill softbox keeping brushed bottom rim luminous */}
        <Lightformer
          form="rect"
          intensity={1.7}
          position={[0, -3.5, 2.5]}
          rotation={[-Math.PI / 2.6, 0, 0]}
          scale={[12, 8, 1]}
          color="#cfd6e0"
          map={softboxTex}
        />
        {/* Soft horizon ring */}
        <Lightformer
          form="ring"
          intensity={1.35}
          position={[0, 0.4, -5.5]}
          scale={12}
          color="#e9eff8"
        />
      </Environment>

      {/* Balanced direct studio lights blended smoothly per flavor mood */}
      <ambientLight intensity={0.48} color="#f7f9fc" />
      <directionalLight position={[4.5, 6.2, 4.8]} intensity={1.55} color="#ffffff" />
      <directionalLight ref={fillLightRef} position={[-3.2, -1.5, 3.4]} intensity={0.85} color={flavor.theme.lightTemp} />
      {/* Thin flavor-colored rim kicker */}
      <directionalLight ref={rimLightRef} position={[2.8, 1.4, -4.2]} intensity={2.1} color={flavor.theme.primary} />

      <group ref={stageGroupRef} position={[stageOffsetX, stageOffsetY, 0]}>
        <group ref={canGroupRef} scale={canScale}>
          <SodaCan
            flavor={displayedFlavor}
            isOpen={isOpen}
            tabLift={tabLift}
            showCondensation={showCondensation}
            dropletCount={quality.droplets}
            reducedMotion={reducedMotion}
          />
          <FizzBurst burstKey={localBurstKey} color={displayedFlavor.theme.bubbleColor} />
        </group>

        <IceCubes
          visible={showIce}
          tintColor={displayedFlavor.theme.iceTint}
          count={quality.ice}
          reducedMotion={reducedMotion}
        />
        <GarnishOrbs flavor={displayedFlavor} reducedMotion={reducedMotion} />
        <FizzBubbles
          count={quality.bubbles}
          color={displayedFlavor.theme.bubbleColor}
          visible={showBubbles}
          isOpen={isOpen}
          reducedMotion={reducedMotion}
        />

        {/* Baked single-frame contact shadow for crisp grounding at zero per-frame GPU cost */}
        <ContactShadows
          frames={1}
          position={[0, -1.68, 0]}
          opacity={0.42}
          scale={5.8}
          blur={2.8}
          far={4}
          resolution={256}
          color={displayedFlavor.theme.primary}
        />
      </group>
    </>
  );
}

/**
 * Full-bleed interactive 3D hero stage.
 * - Drag horizontally anywhere to spin 360°; vertical drags always scroll the page.
 * - Pauses rendering when off-screen or tab is hidden.
 * - Adapts quality gracefully to mobile screens.
 */
export default function DrinkScene({
  flavor,
  isOpen = false,
  crackSeqId = 0,
  onSealSnap,
  showCondensation = true,
  showIce = true,
  showBubbles = true,
  autoSway = true,
  reducedMotion = false,
  isMobile = false,
  stageOffsetX = 0,
  stageOffsetY = 0,
  canScale = 1,
  className = '',
}) {
  const containerRef = useRef(null);
  const inView = useInViewport(containerRef, '150px');
  const pageVisible = usePageVisible();
  const [contextLost, setContextLost] = useState(false);

  const dragRotationRef = useRef(0);
  const dragIdleTimerRef = useRef(0);
  const isDraggingRef = useRef(false);
  const pointerStartRef = useRef({ x: 0, y: 0, rot: 0, active: false });

  const quality = useMemo(
    () =>
      isMobile
        ? { dpr: [1, 1.5], droplets: 90, bubbles: 52, ice: 3 }
        : { dpr: [1, 2], droplets: 165, bubbles: 95, ice: 4 },
    [isMobile]
  );

  // Horizontal-only drag gesture so vertical touch swipes ALWAYS scroll the page cleanly
  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      rot: dragRotationRef.current,
      active: true,
    };
  };

  const handlePointerMove = (e) => {
    if (!pointerStartRef.current.active) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;

    if (!isDraggingRef.current) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        isDraggingRef.current = true;
      } else if (Math.abs(dy) > 10) {
        pointerStartRef.current.active = false;
        return;
      }
    }

    if (isDraggingRef.current) {
      dragRotationRef.current = pointerStartRef.current.rot + dx * 0.011;
      dragIdleTimerRef.current = performance.now();
    }
  };

  const handlePointerEnd = () => {
    if (isDraggingRef.current) {
      dragIdleTimerRef.current = performance.now();
    }
    isDraggingRef.current = false;
    pointerStartRef.current.active = false;
  };

  if (contextLost) {
    return <FallbackCan flavor={flavor} className={className} />;
  }

  const shouldRender = inView && pageVisible;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      style={{ touchAction: 'pan-y' }}
      className={`relative h-full w-full cursor-grab select-none active:cursor-grabbing ${className}`}
      role="img"
      aria-label={`Interactive 3D ${flavor.name} aluminum can. Drag sideways to rotate.`}
    >
      <WebGLErrorBoundary fallback={<FallbackCan flavor={flavor} />}>
        <Canvas
          frameloop={shouldRender ? 'always' : 'demand'}
          dpr={quality.dpr}
          camera={{ position: [0, 0.16, 5.4], fov: 38 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <CanStageRig
            flavor={flavor}
            isOpen={isOpen}
            crackSeqId={crackSeqId}
            onSealSnap={onSealSnap}
            showCondensation={showCondensation}
            showIce={showIce}
            showBubbles={showBubbles}
            autoSway={autoSway}
            reducedMotion={reducedMotion}
            stageOffsetX={stageOffsetX}
            stageOffsetY={stageOffsetY}
            canScale={canScale}
            dragRotationRef={dragRotationRef}
            dragIdleTimerRef={dragIdleTimerRef}
            isDraggingRef={isDraggingRef}
            quality={quality}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
