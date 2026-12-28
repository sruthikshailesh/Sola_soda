import * as THREE from 'three';

const cache = new Map();

/**
 * Condensation baked as data: RG = droplet surface slope, B = droplet coverage.
 * The can shader uses the slope to bend both the light and the label artwork behind each bead.
 */
export function getDropTexture(kind = 'beads') {
  if (cache.has(kind)) return cache.get(kind);
  const W = 2048;
  const H = 1024;
  const data = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    data[i * 4] = 128;
    data[i * 4 + 1] = 128;
    data[i * 4 + 3] = 255;
  }

  let seed = kind === 'beads' ? 4219 : 90211;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const drop = (cx, cy, r, stretch) => {
    const wob = rand() * 6.28;
    const ry = r * stretch;
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
      // Edge rows get stretched over the shoulder, so they stay dry
      if (y < 24 || y >= H - 24) continue;
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const dx = (x - cx) / r;
        // Beads sag: narrow at the top, heavy at the bottom (v runs upward)
        const dyRaw = (y - cy) / ry;
        const dy = dyRaw > 0 ? dyRaw * 1.0 : dyRaw * 1.08;
        const a = Math.atan2(dy, dx);
        const edge = 1 - 0.09 * Math.sin(a * 2 + wob) - 0.05 * Math.sin(a * 3 + wob * 2);
        const d = Math.hypot(dx, dy) / edge;
        if (d >= 1) continue;
        const i = (y * W + (((x % W) + W) % W)) * 4;
        const cover = Math.min(1, (1 - d) * r * 0.9);
        if (cover * 255 < data[i + 2]) continue;
        data[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127;
        data[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127;
        data[i + 2] = cover * 255;
      }
    }
  };

  if (kind === 'beads') {
    for (let i = 0; i < 5200; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const roll = rand();
      // Keep the wordmark readable: only mist-sized beads there
      const overLogo = Math.abs(x - W / 2) < 430 && y > H * 0.64 && y < H * 0.9;
      let r = roll > 0.985 ? 11 + rand() * 7 : roll > 0.9 ? 5.5 + rand() * 5 : 1.4 + rand() * 2.6;
      if (overLogo) r = Math.min(r, 3.2);
      drop(x, y, r, 1 + rand() * (r > 6 ? 0.35 : 0.1));
    }
  } else {
    for (let i = 0; i < 20; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 7 + rand() * 6;
      drop(x, y, r, 1.45);
      // Small beads left behind on the wet track above the runner
      for (let k = 1; k < 9; k++) drop(x + (rand() - 0.5) * 5, y + r * 2 + k * (13 + rand() * 9), 3.4 - k * 0.28, 1.2);
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = kind === 'beads' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  cache.set(kind, tex);
  return tex;
}

/** Soft round sprite for mist and ground shadows. */
export function getSoftDot() {
  if (cache.has('dot')) return cache.get('dot');
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  cache.set('dot', tex);
  return tex;
}
