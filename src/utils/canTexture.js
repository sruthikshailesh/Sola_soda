import * as THREE from 'three';

const textureCache = new Map();
const garnishTextureCache = new Map();
let metalRoughnessCache = null;
let condensationBumpCache = null;
let softboxGradientCache = null;

export function clearLabelTextureCache() {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}

export function preloadAllLabelTextures(flavors) {
  flavors.forEach((f) => {
    getCanLabelTexture(f);
  });
}

/**
 * Generates a smooth horizontal gradient alpha/luminance texture for soft photographic studio lightformers.
 */
export function getSoftboxGradientTexture() {
  if (softboxGradientCache) return softboxGradientCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(242,245,250,0.72)');
  g.addColorStop(0.8, 'rgba(215,222,232,0.2)');
  g.addColorStop(1, 'rgba(200,208,220,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  softboxGradientCache = tex;
  return tex;
}

/**
 * Generates crisp canvas textures for recognizable 3D fruit slices (Blood Orange wheel, Yuzu half, Peach slice).
 */
export function getCitrusSliceTexture(kind) {
  if (garnishTextureCache.has(kind)) return garnishTextureCache.get(kind);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.46;

  // Outer rind
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle =
    kind === 'blood-orange'
      ? '#C82811'
      : kind === 'yuzu'
        ? '#E3C628'
        : kind === 'lime'
          ? '#4CA61E'
          : '#FFB17D';
  ctx.fill();

  // White pith ring
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.91, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF5E1';
  ctx.fill();

  // Inner pulp background
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.83, 0, Math.PI * 2);
  ctx.fillStyle =
    kind === 'blood-orange'
      ? '#FFF0D6'
      : kind === 'yuzu'
        ? '#FAFFCF'
        : kind === 'lime'
          ? '#E9FFC7'
          : '#FFD8B0';
  ctx.fill();

  // Radial segments
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2 + 0.055;
    const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.055;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.79, a0, a1);
    ctx.closePath();

    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 0.8);
    if (kind === 'blood-orange') {
      grad.addColorStop(0, i % 2 === 0 ? '#8C0B10' : '#B51714');
      grad.addColorStop(0.55, '#DC2D18');
      grad.addColorStop(1, '#FF6F2C');
    } else if (kind === 'yuzu') {
      grad.addColorStop(0, '#F0DD3A');
      grad.addColorStop(1, '#FFEC82');
    } else if (kind === 'lime') {
      grad.addColorStop(0, '#53B016');
      grad.addColorStop(1, '#A4E848');
    } else {
      grad.addColorStop(0, '#FF9E6E');
      grad.addColorStop(1, '#FFE4BF');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle juice vesicle speckles
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    const mid = (a0 + a1) / 2;
    for (let d = 0.28; d < 0.74; d += 0.15) {
      ctx.beginPath();
      ctx.arc(cx + Math.cos(mid) * r * d, cy + Math.sin(mid) * r * d, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Center pith star
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF9EC';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  garnishTextureCache.set(kind, tex);
  return tex;
}

/**
 * Draws a crisp botanical/fruit illustration directly onto the label canvas.
 */
function drawFlavorIllustration(ctx, flavorId, cx, cy, r, theme) {
  ctx.save();
  ctx.translate(cx, cy);

  const halo = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.45);
  halo.addColorStop(0, theme.labelBand + '80');
  halo.addColorStop(0.55, theme.labelBand + '20');
  halo.addColorStop(1, 'transparent');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  if (flavorId === 'blood-orange' || flavorId === 'yuzu-lime') {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = flavorId === 'blood-orange' ? '#FFF1DC' : '#F4FFD6';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = flavorId === 'blood-orange' ? '#FF3B1F' : '#8CE619';
    ctx.fill();

    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2 + 0.06;
      const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.06;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.82, a0, a1);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -r, 0, r);
      if (flavorId === 'blood-orange') {
        grad.addColorStop(0, i % 2 === 0 ? '#9E0B10' : '#D9261C');
        grad.addColorStop(1, '#FF6826');
      } else {
        grad.addColorStop(0, i % 2 === 0 ? '#50B312' : '#73D61A');
        grad.addColorStop(1, '#DAFF5C');
      }
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF9E8';
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(-0.65);
    ctx.translate(r * 0.72, -r * 0.55);
    ctx.fillStyle = theme.leafColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, 0);
    ctx.lineTo(r * 0.36, 0);
    ctx.stroke();
    ctx.restore();
  } else if (flavorId === 'wild-berry') {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.36, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,158,207,0.85)' : 'rgba(225,45,120,0.8)';
      ctx.fill();
      ctx.restore();
    }
    const drupelets = [
      [0, 0, 0.25],
      [-0.3, -0.18, 0.23],
      [0.3, -0.18, 0.23],
      [-0.3, 0.18, 0.23],
      [0.3, 0.18, 0.23],
      [0, -0.36, 0.22],
      [0, 0.36, 0.22],
    ];
    drupelets.forEach(([dx, dy, dr]) => {
      const g = ctx.createRadialGradient(
        dx * r - dr * r * 0.3,
        dy * r - dr * r * 0.3,
        2,
        dx * r,
        dy * r,
        dr * r
      );
      g.addColorStop(0, '#FF8CC4');
      g.addColorStop(0.35, '#4A0836');
      g.addColorStop(1, '#1A0214');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, dr * r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (flavorId === 'white-peach') {
    const g = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, '#FFF2E0');
    g.addColorStop(0.35, '#FFC091');
    g.addColorStop(0.75, '#FF6D4A');
    g.addColorStop(1, '#9E2620');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.15, r * 0.35, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 1.15, r * 0.35, -r * 0.95, -r * 0.95, 0, -r * 0.72);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,245,232,0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.68);
    ctx.quadraticCurveTo(r * 0.24, r * 0.08, 0, r * 0.84);
    ctx.stroke();

    ctx.save();
    ctx.rotate(0.5);
    ctx.translate(r * 0.28, -r * 0.82);
    ctx.fillStyle = '#4B8A4E';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.42, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.strokeStyle = theme.labelBand;
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const len = i % 2 === 0 ? r * 1.05 : r * 0.78;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    const core = ctx.createRadialGradient(-10, -10, 4, 0, 0, r * 0.56);
    core.addColorStop(0, '#FFF1CC');
    core.addColorStop(0.5, '#E0A443');
    core.addColorStop(1, '#5C340E');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#18100A';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE5A8';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.26);
    ctx.lineTo(r * 0.16, 0);
    ctx.lineTo(0, r * 0.26);
    ctx.lineTo(-r * 0.16, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Generates a high-res 2048x1024 cylindrical wrap label texture for a flavor.
 */
export function getCanLabelTexture(flavor) {
  if (textureCache.has(flavor.id)) {
    return textureCache.get(flavor.id);
  }

  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const t = flavor.theme;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, t.labelBgTop);
  bg.addColorStop(0.55, flavor.id === 'midnight-cola' ? '#19110B' : t.primary);
  bg.addColorStop(1, t.labelBgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle curved studio sheen baked softly into wrap
  const sheen = ctx.createLinearGradient(0, 0, W, 0);
  sheen.addColorStop(0, 'rgba(0,0,0,0.18)');
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.75, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  // Architectural diagonal lines
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = t.labelBand;
  for (let x = -H; x < W + H; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 26, 0);
    ctx.lineTo(x - 216, H);
    ctx.lineTo(x - 242, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Soft lower wave
  ctx.save();
  ctx.fillStyle = t.labelBand;
  ctx.globalAlpha = flavor.id === 'midnight-cola' ? 0.14 : 0.18;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.72);
  ctx.bezierCurveTo(W * 0.25, H * 0.56, W * 0.5, H * 0.86, W * 0.75, H * 0.62);
  ctx.bezierCurveTo(W * 0.88, H * 0.52, W, H * 0.68, W, H * 0.72);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Metallic hairline trim bands
  ctx.fillStyle = t.labelBand;
  ctx.fillRect(0, 46, W, 6);
  ctx.fillRect(0, H - 52, W, 6);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 62, W, 2);
  ctx.fillRect(0, H - 64, W, 2);

  // Faint baked effervescence rings
  for (let i = 0; i < 70; i++) {
    const bx = (i * 197 + 41) % W;
    const by = (i * 313 + 73) % H;
    const br = 3 + (i % 5) * 2.2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ===== FRONT FACE (centered at x = 1024) =====
  const cx = W * 0.5;

  ctx.textAlign = 'center';
  ctx.fillStyle = t.labelInk;
  ctx.globalAlpha = 0.88;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`NO. ${flavor.number}  •  COLD-PRESSED SPARKLING DRINK`, cx, 118);
  ctx.globalAlpha = 1;

  // Giant bold brand wordmark: SOLA
  ctx.save();
  ctx.font = '800 206px "Syne", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = t.labelInk;
  ctx.shadowColor = 'rgba(0,0,0,0.24)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillText('SOLA', cx, 302);
  ctx.restore();

  ctx.fillStyle = t.labelBand;
  ctx.fillRect(cx - 250, 336, 500, 5);

  drawFlavorIllustration(ctx, flavor.id, cx, 535, 142, t);

  ctx.fillStyle = t.labelInk;
  ctx.font = '700 80px "Fraunces", Georgia, serif';
  ctx.fillText(flavor.name.toUpperCase(), cx, 770);

  ctx.fillStyle = t.labelBand;
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(flavor.subtitle.toUpperCase(), cx, 822);

  // Clean nutrition pill bar
  const pillW = 680;
  const pillH = 66;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.roundRect(cx - pillW / 2, 862, pillW, pillH, 33);
  ctx.fill();
  ctx.strokeStyle = t.labelBand + '99';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText(
    `${flavor.stats.calories} CAL   •   ${flavor.stats.sugar}G SUGAR   •   ${flavor.stats.fiber}G FIBER   •   ${flavor.stats.volume}`,
    cx,
    904
  );
  ctx.restore();

  // ===== BACK & SIDE PANELS =====
  const lx = 260;
  ctx.textAlign = 'left';
  ctx.fillStyle = t.labelBand;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('COLD-PRESSED MANIFESTO', lx - 140, 180);

  ctx.fillStyle = t.labelInk;
  ctx.font = '700 54px "Fraunces", Georgia, serif';
  ctx.fillText('REAL FRUIT.', lx - 140, 260);
  ctx.fillText('ZERO NOISE.', lx - 140, 322);

  ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  ctx.globalAlpha = 0.92;
  const words = flavor.description.split(' ');
  let line = '';
  let py = 392;
  for (const w of words) {
    const test = line + w + ' ';
    if (ctx.measureText(test).width > 360) {
      ctx.fillText(line.trim(), lx - 140, py);
      line = w + ' ';
      py += 36;
    } else {
      line = test;
    }
  }
  if (line.trim()) ctx.fillText(line.trim(), lx - 140, py);

  ctx.globalAlpha = 1;
  ctx.fillStyle = t.labelBand;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('INGREDIENTS:', lx - 140, 690);
  ctx.fillStyle = t.labelInk;
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  flavor.ingredients.slice(0, 4).forEach((ing, i) => {
    ctx.fillText(`• ${ing}`, lx - 140, 728 + i * 32);
  });

  // Nutrition Facts box
  const rx = 1620;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.roundRect(rx, 155, 310, 445, 22);
  ctx.fill();
  ctx.strokeStyle = t.labelInk + '66';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = t.labelInk;
  ctx.font = '800 32px "Syne", sans-serif';
  ctx.fillText('NUTRITION', rx + 26, 210);
  ctx.fillStyle = t.labelBand;
  ctx.fillRect(rx + 26, 228, 258, 4);

  const facts = [
    ['Calories', `${flavor.stats.calories}`],
    ['Total Sugar', `${flavor.stats.sugar}g`],
    ['Fiber', `${flavor.stats.fiber}g`],
    ['Real Juice', `${flavor.stats.fruitPct}%`],
    ['Serve Temp', flavor.stats.serveTemp],
    ['Caffeine', '0mg'],
  ];
  ctx.font = '600 23px "JetBrains Mono", monospace';
  facts.forEach(([k, v], i) => {
    const fy = 278 + i * 48;
    ctx.fillStyle = t.labelInk;
    ctx.textAlign = 'left';
    ctx.fillText(k, rx + 26, fy);
    ctx.textAlign = 'right';
    ctx.fillStyle = t.labelBand;
    ctx.fillText(v, rx + 284, fy);
    if (i < facts.length - 1) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(rx + 26, fy + 16, 258, 2);
    }
  });

  // Barcode Box
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(rx + 18, 650, 274, 155, 14);
  ctx.fill();

  ctx.fillStyle = '#111111';
  let bx = rx + 44;
  for (let i = 0; i < 36; i++) {
    const w = (i * 7 + flavor.number.charCodeAt(1)) % 3 === 0 ? 5 : 2.5;
    if (i % 5 !== 2) {
      ctx.fillRect(bx, 672, w, 92);
    }
    bx += w + 3.2;
    if (bx > rx + 268) break;
  }
  ctx.textAlign = 'center';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(`0 84920 00${flavor.number}8 4`, rx + 155, 788);

  ctx.fillStyle = t.labelInk;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('♻ 100% RECYCLABLE ALUMINUM', rx + 155, 868);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(flavor.id, texture);
  return texture;
}

/**
 * Generates a fine brushed aluminum roughness map for smooth metallic falloff on rims and lid.
 */
export function getBrushedMetalTexture() {
  if (metalRoughnessCache) return metalRoughnessCache;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#525252';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * size;
    const shade = 68 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  metalRoughnessCache = tex;
  return tex;
}

/**
 * Generates a subtle lower-half-weighted condensation micro-bump texture so the upper SOLA logo stays razor-clean.
 */
export function getCondensationBumpTexture() {
  if (condensationBumpCache) return condensationBumpCache;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#202020';
  ctx.fillRect(0, 0, size, size);

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    // Cluster stronger toward lower half (y near bottom)
    const y = Math.pow(rand(), 0.58) * size;
    const r = 0.8 + rand() * 3.1;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#EBEBEB');
    g.addColorStop(0.55, '#8A8A8A');
    g.addColorStop(1, '#202020');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  condensationBumpCache = tex;
  return tex;
}
