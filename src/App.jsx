import React, { useState, useEffect, useCallback, useRef } from 'react';
import Lenis from 'lenis';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { FLAVORS } from './data/flavors';
import { PLACEHOLDER_REVIEWS } from './data/reviews';
import { Preloader } from './components/Preloader';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FlavorShowcase } from './components/FlavorShowcase';
import { InsideTheCan } from './components/InsideTheCan';
import { SugarSection } from './components/SugarSection';
import { PackBuilder } from './components/PackBuilder';
import { ReviewsSection } from './components/ReviewsSection';
import { ClosingLineup } from './components/ClosingLineup';
import { CartDrawer } from './components/CartDrawer';
import { MobileBuyBar } from './components/MobileBuyBar';
import { Footer } from './components/Footer';
import { stage, startCrack } from './stage/store';
import {
  buildFlavorPackId,
  calculateFlavorPackPrice,
  calculateLinePrice,
} from './utils/pricing';
import { setLenisInstance, scrollToTarget } from './utils/scroll';
import { readStorage, writeStorage, useReducedMotionPreference, useIsMobile } from './utils/hooks';
import { playCanOpen, playCanSeal, playFlavorPop, playCartChime } from './utils/sound';

const StageCanvas = React.lazy(() => import('./stage/StageCanvas'));

function hasWebGL() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

const STARTER_CRATE = [
  'blood-orange', 'yuzu-lime', 'wild-berry', 'white-peach',
  'midnight-cola', 'blood-orange', 'yuzu-lime', 'wild-berry',
  'white-peach', 'midnight-cola', 'blood-orange', 'yuzu-lime',
];

const CART_STORAGE_KEY = 'sola-cart-v1';
const SOUND_STORAGE_KEY = 'sola-sound-v1';

function loadInitialCart() {
  const saved = readStorage(CART_STORAGE_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.qty === 'number' &&
      item.qty > 0 &&
      Number.isFinite(Number(item.basePrice ?? item.price))
  );
}

export default function App() {
  const reduced = useReducedMotionPreference();
  const [activeFlavor, setActiveFlavor] = useState(FLAVORS[0]);
  const [isOpen, setIsOpen] = useState(false);
  const isMobile = useIsMobile(768);

  // 3D stage status. Sections fall back to flat artwork if WebGL is missing or fails.
  const [stageOk, setStageOk] = useState(hasWebGL);
  const [stageReady, setStageReady] = useState(false);
  const [ringIndex, setRingIndex] = useState(-1);
  const [slots, setSlots] = useState(STARTER_CRATE);
  const pinned = stageOk && !reduced;

  const chosenIndex = FLAVORS.findIndex((f) => f.id === activeFlavor.id);
  const displayIndex = ringIndex < 0 ? chosenIndex : ringIndex;
  const displayFlavor = FLAVORS[displayIndex];
  const [preloaderDone, setPreloaderDone] = useState(false);

  // Sound starts OFF by default; choice persists in localStorage
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = readStorage(SOUND_STORAGE_KEY, null);
    return typeof saved === 'boolean' ? saved : false;
  });
  const soundTouchedRef = useRef(readStorage(SOUND_STORAGE_KEY, null) !== null);

  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState(loadInitialCart);
  const [toast, setToast] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');

  const cartButtonRef = useRef(null);
  const toastTimerRef = useRef(null);

  // Persist cart & sound safely
  useEffect(() => {
    writeStorage(CART_STORAGE_KEY, cartItems);
  }, [cartItems]);

  useEffect(() => {
    writeStorage(SOUND_STORAGE_KEY, soundEnabled);
  }, [soundEnabled]);

  // Single Lenis scroll coordinator (completely disabled under prefers-reduced-motion)
  useEffect(() => {
    if (reduced) {
      setLenisInstance(null);
      return;
    }
    const lenis = new Lenis({
      duration: 0.95,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    setLenisInstance(lenis);
    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      setLenisInstance(null);
      lenis.destroy();
    };
  }, [reduced]);

  // Deep-link hash scroll after preloader finishes (e.g. /#flavors, /#craft, /#builder, /#reviews)
  useEffect(() => {
    if (!preloaderDone) return;
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const target = document.querySelector(hash);
      if (target) {
        const timer = setTimeout(() => {
          scrollToTarget(hash, { immediate: reduced });
        }, 80);
        return () => clearTimeout(timer);
      }
    }
  }, [preloaderDone, reduced]);

  // Sync dynamic CSS mood tokens per flavor
  useEffect(() => {
    const root = document.documentElement;
    const t = displayFlavor.theme;
    root.style.setProperty('--accent', t.primary);
    root.style.setProperty('--accent-bright', t.accent);
    root.style.setProperty('--accent-soft', t.radialGlow);
    root.style.setProperty('--bg-stage', t.darkBg);
    root.style.setProperty('--bg-section', t.sectionBg);
    root.style.setProperty('--bg-surface', t.surfaceAlt);
    root.style.setProperty('--shadow-tint', t.shadowTint);
    root.style.setProperty('--light-temp', t.lightTemp);
    root.style.setProperty('--button-ink', t.buttonInk);
  }, [displayFlavor]);

  useEffect(() => {
    stage.isOpen = isOpen;
  }, [isOpen]);

  const handleStageReady = useCallback(() => setStageReady(true), []);
  const handleStageFail = useCallback(() => setStageOk(false), []);

  const announce = useCallback((msg) => {
    setLiveMessage('');
    requestAnimationFrame(() => setLiveMessage(msg));
  }, []);

  const showToast = useCallback(
    (message) => {
      setToast(message);
      announce(message);
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
    },
    [announce]
  );

  const handleToggleSound = useCallback(() => {
    soundTouchedRef.current = true;
    setSoundEnabled((prev) => {
      const next = !prev;
      announce(next ? 'Sound effects turned on' : 'Sound effects muted');
      return next;
    });
  }, [announce]);

  const handleSelectFlavor = useCallback(
    (flavor) => {
      setActiveFlavor(flavor);
      setIsOpen(false);
      playFlavorPop(soundEnabled);
      announce(`Selected ${flavor.name}`);
    },
    [soundEnabled, announce]
  );

  const handleCrackOpen = useCallback(() => {
    // Enable sound gently on the first deliberate Crack Open click if user never manually muted it
    if (!soundTouchedRef.current && !soundEnabled) {
      soundTouchedRef.current = true;
      setSoundEnabled(true);
    }
    setIsOpen(true);
    startCrack();
    announce(`Opening ${activeFlavor.name} can`);
  }, [soundEnabled, activeFlavor.name, announce]);

  // Fired by the 3D stage at the exact moment the tab gives
  const handleSnap = useCallback(() => {
    playCanOpen(soundEnabled);
  }, [soundEnabled]);

  const handleSealCan = useCallback(() => {
    setIsOpen(false);
    playCanSeal(soundEnabled);
    announce(`${activeFlavor.name} can sealed`);
  }, [soundEnabled, activeFlavor.name, announce]);

  const addItemToCart = useCallback(
    (newItem) => {
      const normalized = {
        ...newItem,
        basePrice: newItem.basePrice ?? newItem.price,
        subscribed: Boolean(newItem.subscribed),
      };
      setCartItems((prev) => {
        const existing = prev.find((i) => i.id === normalized.id);
        if (existing) {
          return prev.map((i) => (i.id === normalized.id ? { ...i, qty: i.qty + 1 } : i));
        }
        return [...prev, { ...normalized, qty: 1 }];
      });
      playCartChime(soundEnabled);
      showToast(`Added ${normalized.name} to bag`);
    },
    [soundEnabled, showToast]
  );

  const handleAddFlavorPack = useCallback(
    (flavor) => {
      const basePrice = calculateFlavorPackPrice(flavor, false);
      addItemToCart({
        id: buildFlavorPackId(flavor.id, false),
        name: `${flavor.name} 12-Pack`,
        subtitle: `12 × ${flavor.stats.volume} cans`,
        basePrice,
        price: basePrice,
        subscribed: false,
        color: flavor.theme.primary,
      });
    },
    [addItemToCart]
  );

  const handleToggleCartSub = useCallback(
    (id) => {
      setCartItems((prev) => {
        const target = prev.find((item) => item.id === id);
        if (!target) return prev;
        const nextSub = !target.subscribed;
        // Recompute canonical ID so switching to match an existing line merges cleanly
        const nextId = target.id.includes('|sub|')
          ? target.id.replace('|sub|', '|once|')
          : target.id.replace('|once|', '|sub|');

        const updated = {
          ...target,
          id: nextId,
          subscribed: nextSub,
          price: calculateLinePrice({ ...target, subscribed: nextSub }),
        };

        const alreadyExists = prev.find((i) => i.id === nextId && i.id !== id);
        if (alreadyExists) {
          return prev
            .filter((i) => i.id !== id)
            .map((i) => (i.id === nextId ? { ...i, qty: i.qty + target.qty } : i));
        }
        return prev.map((i) => (i.id === id ? updated : i));
      });
      announce('Updated delivery frequency');
    },
    [announce]
  );

  const handleUpdateQty = useCallback((id, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback(
    (id) => {
      setCartItems((prev) => prev.filter((item) => item.id !== id));
      announce('Item removed from bag');
    },
    [announce]
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="relative min-h-screen bg-[var(--bg-stage)] text-white">
      {/* Keyboard skip link */}
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Accessible aria-live polite announcements */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveMessage}
      </div>

      <Preloader onComplete={() => setPreloaderDone(true)} />

      <Navbar
        flavors={FLAVORS}
        activeFlavor={displayFlavor}
        onSelectFlavor={handleSelectFlavor}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        cartButtonRef={cartButtonRef}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {stageOk && (
        <React.Suspense fallback={null}>
          <StageCanvas
            flavors={FLAVORS}
            chosenIndex={chosenIndex}
            displayFlavor={displayFlavor}
            slots={slots}
            sugarGrams={activeFlavor.stats.sugar}
            reduced={reduced}
            isMobile={isMobile}
            onReady={handleStageReady}
            onFail={handleStageFail}
            onSnap={handleSnap}
            onDisplay={setRingIndex}
          />
        </React.Suspense>
      )}

      {/* No z-index here: section backgrounds must slide under the 3D stage */}
      <main id="main-content">
        <HeroSection
          flavors={FLAVORS}
          activeFlavor={activeFlavor}
          stageReady={stageOk && stageReady}
          onSelectFlavor={handleSelectFlavor}
          onCrackOpen={handleCrackOpen}
          onSealCan={handleSealCan}
          isOpen={isOpen}
          onAddPack={handleAddFlavorPack}
        />
        <FlavorShowcase
          flavors={FLAVORS}
          chosenIndex={chosenIndex}
          displayIndex={displayIndex}
          pinned={pinned}
          onAddPack={handleAddFlavorPack}
        />
        <InsideTheCan activeFlavor={activeFlavor} pinned={pinned} stageOk={stageOk} />
        <SugarSection activeFlavor={activeFlavor} stageOk={stageOk} />
        <PackBuilder
          flavors={FLAVORS}
          activeFlavor={activeFlavor}
          slots={slots}
          setSlots={setSlots}
          stageOk={stageOk}
          onAddCustomPack={addItemToCart}
          soundEnabled={soundEnabled}
        />
        <ReviewsSection reviews={PLACEHOLDER_REVIEWS} activeFlavor={activeFlavor} />
        <ClosingLineup
          flavors={FLAVORS}
          activeFlavor={activeFlavor}
          onSelectFlavor={handleSelectFlavor}
          stageOk={stageOk}
        />
      </main>

      <Footer
        flavors={FLAVORS}
        activeFlavor={activeFlavor}
        onSelectFlavor={handleSelectFlavor}
        onAnnounce={announce}
      />

      <MobileBuyBar
        activeFlavor={activeFlavor}
        pinned={pinned}
        onAddPack={handleAddFlavorPack}
        hidden={cartOpen}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        returnFocusRef={cartButtonRef}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onToggleSubscription={handleToggleCartSub}
        onRemove={handleRemoveItem}
        onClear={() => setCartItems([])}
        onAnnounce={announce}
        activeFlavor={activeFlavor}
      />

      {/* Top-right Add-to-Bag toast (never overlaps hero Scene button or mobile sticky bar) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="sola-nav-surface fixed right-4 top-20 z-[95] flex items-center gap-2 rounded-full border-white/25 px-4 py-2.5 text-[13px] font-semibold text-white shadow-2xl sm:right-6 sm:top-24"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
