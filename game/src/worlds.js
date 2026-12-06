// The Ember Reach: eight worlds, each painted as a PLACE — never a flat disc.
// Every world gets three layers: (a) surface — a multi-stop lit gradient plus
// clipped texture (bands, spirals, craters, cracks, clouds); (b) light and
// shadow — a lit limb on the sun side, a terminator shading the night side,
// and lights that belong to the dark (cities, lava glow, beacons); (c) air —
// a halo ring in the world's own colour, larger than the disc, so the world
// glows against the dark instead of sitting on it. AURELIA is the hero: a
// ringed giant big enough to dominate the frame, rings passing in front of
// the disc the way a real ringed planet reads.
export const SECTOR = [
  { name: 'AURELIA', kind: 'giant', x: 330, y: 210, r: 140, moons: 2, blurb: 'Striped ringed gas giant — holds the last beacon chart', accent: '#f2a93b' },
  { name: 'TALLOW', kind: 'hurricane', x: 620, y: 230, r: 52, blurb: 'Teal storm world — fuel scoop, shortcut lane', accent: '#2dd4bf' },
  { name: 'WICK', kind: 'rock', x: 520, y: 330, r: 28, blurb: 'Barren rock, derelict mine — salvage + contract', accent: '#9a8f7a' },
  { name: 'ORISON', kind: 'ocean', x: 760, y: 300, r: 42, blurb: 'Ocean world, storm swells — salvage in the deep', accent: '#38bdf8' },
  { name: 'TINDER', kind: 'lava', x: 210, y: 470, r: 46, blurb: 'Lava world, glowing cracks — rover landing, miners rescue', accent: '#ff6b35' },
  { name: 'LUMEN', kind: 'ice', x: 560, y: 490, r: 44, blurb: 'Ice world, aurora curtains — rescue before SOL 16', accent: '#bfe8ff' },
  { name: 'SOLACE', kind: 'garden', x: 760, y: 500, r: 48, blurb: 'Garden world — evac deadline SOL 20, 187/300 souls rescued', accent: '#7ec850' },
  { name: 'SOOT', kind: 'lost', x: 845, y: 120, r: 30, blurb: 'Already LOST to the Gloaming — went silent 02:47', accent: '#8fa0bd' },
];

/** Priced legs, in fuel, keyed "FROM>TO". The cover dilemma reads off this table:
 *  AURELIA 15 + TINDER 17 + SOLACE 23 = 55 > FUEL 49. */
export const LEG_COSTS = {
  'TALLOW>AURELIA': 15, 'TALLOW>TINDER': 17, 'TALLOW>SOLACE': 23, 'TALLOW>WICK': 12,
  'TALLOW>ORISON': 20, 'TALLOW>LUMEN': 22,
  'WICK>TINDER': 17, 'WICK>AURELIA': 12, 'WICK>SOLACE': 19, 'WICK>TALLOW': 12,
  'WICK>ORISON': 10, 'WICK>LUMEN': 14,
  'TINDER>SOLACE': 23, 'TINDER>LUMEN': 12, 'TINDER>WICK': 14, 'TINDER>AURELIA': 19,
  'TINDER>ORISON': 16, 'TINDER>TALLOW': 17,
  'AURELIA>ORISON': 9, 'AURELIA>LUMEN': 15, 'AURELIA>WICK': 12, 'AURELIA>TALLOW': 15,
  'AURELIA>SOLACE': 21, 'AURELIA>TINDER': 19,
  'ORISON>LUMEN': 11, 'ORISON>SOLACE': 17, 'ORISON>TALLOW': 20, 'ORISON>AURELIA': 9,
  'ORISON>WICK': 10, 'ORISON>TINDER': 16,
  'LUMEN>SOLACE': 13, 'LUMEN>ORISON': 11, 'LUMEN>AURELIA': 15, 'LUMEN>WICK': 14,
  'LUMEN>TALLOW': 22, 'LUMEN>TINDER': 12,
  'SOLACE>TALLOW': 23, 'SOLACE>TINDER': 23, 'SOLACE>LUMEN': 13, 'SOLACE>ORISON': 17,
  'SOLACE>AURELIA': 21, 'SOLACE>WICK': 19,
};

/** Deterministic random: same seed, same frame — the run-gate demands it. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function disc(ctx, x, y, r, stops) {
  const grad = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r * 1.05);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function clipToDisc(ctx, x, y, r, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  fn();
  ctx.restore();
}

function band(ctx, x, y, r, y0, y1, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - r, y + y0, r * 2, y1 - y0);
}

/** Layer (c): the halo — a glow in the world's own colour, larger than the disc. */
function halo(ctx, x, y, r, color, strength = 0.32) {
  const grad = ctx.createRadialGradient(x, y, r * 0.95, x, y, r * 1.62);
  grad.addColorStop(0, hexA(color, strength));
  grad.addColorStop(0.55, hexA(color, strength * 0.35));
  grad.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.62, 0, Math.PI * 2);
  ctx.fill();
}

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Layer (b): the terminator — night falls across the lower-right of the disc. */
function terminator(ctx, x, y, r, strength = 0.55) {
  clipToDisc(ctx, x, y, r, () => {
    const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    grad.addColorStop(0, 'rgba(2,4,10,0)');
    grad.addColorStop(0.55, 'rgba(2,4,10,0.08)');
    grad.addColorStop(1, `rgba(2,4,10,${strength})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
}

/** Layer (b): the lit limb — a bright arc on the sun side (upper-left). */
function limb(ctx, x, y, r, color, width = 2.5) {
  ctx.strokeStyle = hexA(color, 0.75);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r - width / 2, Math.PI * 0.82, Math.PI * 1.62);
  ctx.stroke();
}

/** Layer (b): lights on the night side — cities, embers, beacons. */
function nightLights(ctx, x, y, r, seed, color, count, size = 1.8) {
  const rand = mulberry32(seed);
  clipToDisc(ctx, x, y, r, () => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      // Bias to the lower-right (the night side).
      const px = x + (rand() * 0.9 + 0.05) * r * (rand() > 0.5 ? 1 : 0.4);
      const py = y + (rand() * 0.9 + 0.05) * r * (rand() > 0.5 ? 1 : 0.4);
      if (Math.hypot(px - x, py - y) > r * 0.92) continue;
      ctx.globalAlpha = 0.45 + rand() * 0.5;
      ctx.beginPath();
      ctx.arc(px, py, size * (0.7 + rand() * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function speckles(ctx, x, y, r, seed, color, count, sizeMin, sizeMax, alpha = 0.5) {
  const rand = mulberry32(seed);
  clipToDisc(ctx, x, y, r, () => {
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * r * 0.94;
      ctx.globalAlpha = alpha * (0.4 + rand() * 0.6);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, sizeMin + rand() * (sizeMax - sizeMin), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
}

function ringBack(ctx, x, y, r, color, tilt = -0.28) {
  ctx.strokeStyle = hexA(color, 0.5);
  ctx.lineWidth = Math.max(3, r * 0.09);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.55, r * 0.34, tilt, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hexA(color, 0.22);
  ctx.lineWidth = Math.max(2, r * 0.05);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.72, r * 0.44, tilt, 0, Math.PI * 2);
  ctx.stroke();
}

function ringFront(ctx, x, y, r, color, tilt = -0.28) {
  // Only the near half of the ring, over the disc: the depth cue that makes
  // a ringed planet read as a solid body instead of a sticker.
  ctx.strokeStyle = hexA(color, 0.85);
  ctx.lineWidth = Math.max(4, r * 0.11);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.55, r * 0.34, tilt, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.strokeStyle = hexA(color, 0.4);
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.72, r * 0.44, tilt, 0.1, Math.PI - 0.1);
  ctx.stroke();
}

/**
 * Paint one world. `at` overrides the sector position (the big views reuse the
 * same painter at arrival scale). `t` is a fixed phase (0 in shots) so the
 * frame is stable.
 */
export function paintWorld(ctx, world, t = 0, at = null) {
  const x = at ? at.x : world.x;
  const y = at ? at.y : world.y;
  const r = at ? at.r : world.r;
  const s = r / world.r; // scale factor for line widths at big sizes
  ctx.save();
  if (world.kind === 'giant') {
    halo(ctx, x, y, r, '#f2a93b', 0.34);
    ringBack(ctx, x, y, r, '#e8c88a');
    disc(ctx, x, y, r, [[0, '#f7c873'], [0.5, '#dd9c36'], [0.85, '#9a621c'], [1, '#6e4212']]);
    clipToDisc(ctx, x, y, r, () => {
      band(ctx, x, y, r, -r * 0.62, -r * 0.4, 'rgba(122,77,22,0.85)');
      band(ctx, x, y, r, -r * 0.3, -r * 0.08, 'rgba(232,180,92,0.8)');
      band(ctx, x, y, r, r * 0.12, r * 0.34, 'rgba(110,66,18,0.8)');
      band(ctx, x, y, r, r * 0.55, r * 0.78, 'rgba(201,143,46,0.75)');
      // The great storm: a pale oval with a dark heart, riding the bands.
      ctx.fillStyle = 'rgba(247,220,160,0.9)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.28, y + r * 0.42, r * 0.26, r * 0.13, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(154,98,28,0.85)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.28, y + r * 0.42, r * 0.14, r * 0.07, -0.15, 0, Math.PI * 2);
      ctx.fill();
    });
    speckles(ctx, x, y, r, 41, '#fff3d6', Math.round(26 * s), 1, 2.4, 0.35);
    terminator(ctx, x, y, r, 0.5);
    ringFront(ctx, x, y, r, '#e8c88a');
    limb(ctx, x, y, r, '#ffe9b8', 3 * s);
    // Two moons, each with its own lit side.
    disc(ctx, x + r * 1.12, y - r * 0.82, Math.max(4, r * 0.055), [[0, '#f2f6fb'], [1, '#5d6b82']]);
    disc(ctx, x - r * 1.28, y + r * 0.68, Math.max(3, r * 0.04), [[0, '#dfe8f5'], [1, '#4a5870']]);
  } else if (world.kind === 'hurricane') {
    halo(ctx, x, y, r, '#2dd4bf', 0.36);
    disc(ctx, x, y, r, [[0, '#5eead4'], [0.55, '#17a493'], [1, '#0a4a44']]);
    clipToDisc(ctx, x, y, r, () => {
      ctx.strokeStyle = 'rgba(232,238,247,0.5)';
      ctx.lineWidth = Math.max(2, r * 0.07);
      for (let arm = 0; arm < 3; arm += 1) {
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 1.6; a += 0.25) {
          const rr = r * 0.18 + (a / (Math.PI * 1.6)) * r * 0.78;
          const px = x + Math.cos(a + (arm * Math.PI * 2) / 3 + t) * rr;
          const py = y + Math.sin(a + (arm * Math.PI * 2) / 3 + t) * rr * 0.9;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      // Outer swirl bands, fainter, so the storm has depth, not one spiral.
      ctx.strokeStyle = 'rgba(232,238,247,0.22)';
      ctx.lineWidth = Math.max(3, r * 0.1);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.86, 0.4, 2.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.7, 3.6, 5.6);
      ctx.stroke();
    });
    disc(ctx, x, y, r * 0.2, [[0, '#eafffb'], [1, '#7dd8c8']]);
    disc(ctx, x, y, r * 0.1, [[0, '#0a4a44'], [1, '#062e2a']]);
    terminator(ctx, x, y, r, 0.45);
    limb(ctx, x, y, r, '#a7f3ea', 2.5 * s);
  } else if (world.kind === 'rock') {
    halo(ctx, x, y, r, '#9a8f7a', 0.26);
    disc(ctx, x, y, r, [[0, '#c4b49a'], [0.55, '#7a6a52'], [1, '#453a2c']]);
    speckles(ctx, x, y, r, 77, '#3d3226', Math.round(18 * s), 1.5, 4, 0.55);
    clipToDisc(ctx, x, y, r, () => {
      // Craters: dark pit, pale rim on the sun side.
      const craters = [[-0.3, -0.2, 0.22], [0.35, 0.25, 0.16], [0.1, -0.45, 0.12], [-0.05, 0.45, 0.14]];
      for (const [cx, cy, cr] of craters) {
        ctx.fillStyle = '#5d4f3c';
        ctx.beginPath();
        ctx.arc(x + cx * r, y + cy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(232,220,190,0.5)';
        ctx.lineWidth = Math.max(1, r * 0.03);
        ctx.beginPath();
        ctx.arc(x + cx * r, y + cy * r, cr * r, Math.PI * 0.9, Math.PI * 1.7);
        ctx.stroke();
      }
    });
    terminator(ctx, x, y, r, 0.5);
    limb(ctx, x, y, r, '#e8dcc0', 2 * s);
    // The derelict mine: one amber light that never went out.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x + r * 0.45, y - r * 0.1, Math.max(1.8, r * 0.06), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.beginPath();
    ctx.arc(x + r * 0.45, y - r * 0.1, Math.max(4, r * 0.16), 0, Math.PI * 2);
    ctx.fill();
  } else if (world.kind === 'ocean') {
    halo(ctx, x, y, r, '#38bdf8', 0.34);
    disc(ctx, x, y, r, [[0, '#7dd3fc'], [0.5, '#0284c7'], [1, '#082f49']]);
    clipToDisc(ctx, x, y, r, () => {
      // Storm swells: long white arcs riding the currents.
      ctx.strokeStyle = 'rgba(240,249,255,0.55)';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.arc(x - r * 0.1, y + r * 0.2, r * 0.7, 3.4, 5.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + r * 0.3, y - r * 0.3, r * 0.55, 0.6, 2.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,249,255,0.3)';
      ctx.lineWidth = Math.max(3, r * 0.09);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.88, 1.2, 2.6);
      ctx.stroke();
      // Deep trenches, darker water.
      ctx.fillStyle = 'rgba(8,47,73,0.55)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.35, y + r * 0.45, r * 0.4, r * 0.14, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // A thin pale ring, tilted — ORISON wears one too.
    ctx.strokeStyle = 'rgba(186,230,253,0.5)';
    ctx.lineWidth = Math.max(1.5, r * 0.04);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.3, r * 0.28, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    terminator(ctx, x, y, r, 0.5);
    limb(ctx, x, y, r, '#bae6fd', 2.5 * s);
    nightLights(ctx, x, y, r, 55, '#ffd166', Math.round(10 * s), 1.4);
  } else if (world.kind === 'lava') {
    halo(ctx, x, y, r, '#ff6b35', 0.4);
    disc(ctx, x, y, r, [[0, '#4a2113'], [0.6, '#1c0d08'], [1, '#0d0503']]);
    clipToDisc(ctx, x, y, r, () => {
      // Glowing cracks: a hot core line with a brighter heart, so the glow
      // blooms instead of sitting flat on the basalt.
      ctx.save();
      ctx.shadowColor = '#ff6b35';
      ctx.shadowBlur = r * 0.22;
      ctx.strokeStyle = '#ff6b35';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.8, y - r * 0.1);
      ctx.lineTo(x - r * 0.3, y + r * 0.15);
      ctx.lineTo(x, y - r * 0.25);
      ctx.lineTo(x + r * 0.4, y + r * 0.3);
      ctx.lineTo(x + r * 0.8, y - r * 0.05);
      ctx.stroke();
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y + r * 0.55);
      ctx.lineTo(x - r * 0.1, y + r * 0.35);
      ctx.lineTo(x + r * 0.3, y + r * 0.6);
      ctx.stroke();
      ctx.restore();
      // The vent: a bright orange eye.
      const vent = ctx.createRadialGradient(x + r * 0.15, y - r * 0.35, 1, x + r * 0.15, y - r * 0.35, r * 0.3);
      vent.addColorStop(0, '#ffe08a');
      vent.addColorStop(0.4, '#ff8c42');
      vent.addColorStop(1, 'rgba(255,107,53,0)');
      ctx.fillStyle = vent;
      ctx.beginPath();
      ctx.arc(x + r * 0.15, y - r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    speckles(ctx, x, y, r, 63, '#ff8c42', Math.round(12 * s), 1, 2.2, 0.8);
    terminator(ctx, x, y, r, 0.35);
    limb(ctx, x, y, r, '#ffb347', 2.5 * s);
  } else if (world.kind === 'ice') {
    halo(ctx, x, y, r, '#bfe8ff', 0.36);
    disc(ctx, x, y, r, [[0, '#f0f9ff'], [0.55, '#a5d8f5'], [1, '#5b8fb5']]);
    clipToDisc(ctx, x, y, r, () => {
      ctx.strokeStyle = '#2f6da3';
      ctx.lineWidth = Math.max(2, r * 0.05);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.7, y - r * 0.2);
      ctx.lineTo(x - r * 0.2, y + r * 0.1);
      ctx.lineTo(x + r * 0.2, y - r * 0.3);
      ctx.lineTo(x + r * 0.7, y + r * 0.15);
      ctx.stroke();
      ctx.strokeStyle = '#7cc4ea';
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y + r * 0.5);
      ctx.lineTo(x, y + r * 0.25);
      ctx.lineTo(x + r * 0.55, y + r * 0.55);
      ctx.stroke();
      // Frozen sea, pale and still.
      ctx.fillStyle = 'rgba(224,242,254,0.7)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.25, y + r * 0.55, r * 0.42, r * 0.16, -0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    // Aurora curtains above the world: the signature that says LUMEN at a glance.
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 3; i += 1) {
      const ay = y - r * (1.05 + i * 0.16);
      const grad = ctx.createLinearGradient(x - r, ay, x + r, ay);
      grad.addColorStop(0, 'rgba(45,212,191,0)');
      grad.addColorStop(0.5, i === 1 ? 'rgba(167,243,208,0.85)' : 'rgba(45,212,191,0.6)');
      grad.addColorStop(1, 'rgba(45,212,191,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(3, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(x - r * 1.05, ay + r * 0.08);
      ctx.quadraticCurveTo(x, ay - r * 0.22, x + r * 1.05, ay + r * 0.05);
      ctx.stroke();
    }
    ctx.restore();
    terminator(ctx, x, y, r, 0.4);
    limb(ctx, x, y, r, '#ffffff', 2.5 * s);
    disc(ctx, x - r * 1.1, y - r * 0.9, Math.max(3, r * 0.07), [[0, '#e8eef7'], [1, '#5d6b82']]);
  } else if (world.kind === 'garden') {
    halo(ctx, x, y, r, '#7ec850', 0.36);
    disc(ctx, x, y, r, [[0, '#b5f15a'], [0.5, '#4d9b3a'], [1, '#1d4d24']]);
    clipToDisc(ctx, x, y, r, () => {
      ctx.fillStyle = '#2f7fb5';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.25, y + r * 0.3, r * 0.42, r * 0.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + r * 0.4, y - r * 0.35, r * 0.3, r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // Cloud swirls, pale and soft.
      ctx.strokeStyle = 'rgba(240,249,255,0.85)';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(x, y - r * 0.1, r * 0.55, r * 0.14, 0.3, 0.3, 2.4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,249,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.15, y + r * 0.45, r * 0.4, r * 0.1, -0.2, 0.8, 2.8);
      ctx.stroke();
    });
    terminator(ctx, x, y, r, 0.45);
    limb(ctx, x, y, r, '#d9f99d', 2.5 * s);
    nightLights(ctx, x, y, r, 91, '#ffd166', Math.round(14 * s), 1.6);
  } else {
    // SOOT: already lost — no halo, no lights, the Gloaming washing over it.
    ctx.globalAlpha = 0.8;
    disc(ctx, x, y, r, [[0, '#6b7a90'], [0.6, '#3a4557'], [1, '#232c3d']]);
    clipToDisc(ctx, x, y, r, () => {
      ctx.fillStyle = 'rgba(167,139,250,0.4)';
      ctx.fillRect(x, y - r, r, r * 2);
      ctx.fillStyle = 'rgba(167,139,250,0.22)';
      ctx.fillRect(x - r * 0.4, y - r, r * 0.4, r * 2);
    });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
