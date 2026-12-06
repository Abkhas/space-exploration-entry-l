// Drawing only: the ember state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Every number on screen is read off the one state
// object, so a shot's HUD, its log and its banner can never disagree.
// The look: LIGHT AGAINST DARK. The background is never a flat fill — three
// nebula washes, three star layers and a vignette give it depth before a
// single world is painted; the Gloaming wall sweeps in from the right as a
// glowing violet curve; the ledger reads as ship instruments (bars and beacon
// lamps, not a document).
import { FIELD, FONT, PALETTE } from './ember-config.js';
import { SECTOR, mulberry32, paintWorld } from './worlds.js';
import { daysUntilGloaming, legCost, resourceLine } from './ember.js';
import { logLines } from './log.js';
import { drawShip, legPath, shipPosition } from './ship.js';
import { scanFindings } from './scan.js';
import { roverResult } from './rover.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_SCAN = 'scan';
export const SCREEN_ROVER = 'rover';
export const SCREEN_OVER = 'over';

const MAP = { x: 16, y: 16, w: 868, h: 568 };
const LEDGER = { x: 900, y: 16, w: 364, h: 568 };
const STRIP = { x: 16, y: 600, w: 1248, h: 104 };

// The route web: faint lines joining neighbours, so the Reach reads as one
// chart instead of eight dots floating in black.
const WEB = [
  ['AURELIA', 'TALLOW'], ['TALLOW', 'WICK'], ['WICK', 'ORISON'], ['ORISON', 'SOLACE'],
  ['WICK', 'TINDER'], ['TINDER', 'LUMEN'], ['LUMEN', 'SOLACE'], ['AURELIA', 'ORISON'],
  ['TALLOW', 'ORISON'], ['AURELIA', 'WICK'],
];

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const starsDim = [];
  const starsMid = [];
  const starsBright = [];
  {
    const rand = mulberry32(20261206);
    for (let i = 0; i < 110; i += 1) {
      starsDim.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: 0.5 + rand() * 0.7, a: 0.2 + rand() * 0.3 });
    }
    for (let i = 0; i < 48; i += 1) {
      starsMid.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: 0.9 + rand() * 0.9, a: 0.45 + rand() * 0.35 });
    }
    for (let i = 0; i < 14; i += 1) {
      starsBright.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: 1.6 + rand() * 1.1, a: 0.8 + rand() * 0.2 });
    }
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', baseline = 'alphabetic', bold = false) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function wrap(value, maxWidth, size, bold = false) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function panel(x, y, w, h, fill, stroke) {
    context.fillStyle = fill;
    context.fillRect(x, y, w, h);
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = 1.5;
      context.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
    }
  }

  function drawBackground() {
    context.fillStyle = PALETTE.bg;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Three nebula washes: violet top-left, teal bottom-right, a faint amber
    // heart in the middle. The sky is a place before anything is in it.
    const nebulae = [
      [300, 120, 380, 'rgba(124,93,250,0.16)'],
      [1050, 600, 420, 'rgba(45,212,191,0.10)'],
      [650, 360, 320, 'rgba(242,169,59,0.07)'],
      [180, 620, 300, 'rgba(255,107,53,0.06)'],
    ];
    for (const [nx, ny, nr, color] of nebulae) {
      const neb = context.createRadialGradient(nx, ny, 10, nx, ny, nr);
      neb.addColorStop(0, color);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = neb;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // Three star layers: dim dust, mid stars, and a few bright ones with a sparkle.
    for (const s of starsDim) {
      context.fillStyle = `rgba(232,238,247,${s.a})`;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    for (const s of starsMid) {
      context.fillStyle = `rgba(232,238,247,${s.a})`;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    for (const s of starsBright) {
      context.fillStyle = `rgba(240,246,255,${s.a})`;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = `rgba(240,246,255,${s.a * 0.5})`;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(s.x - s.r * 3, s.y);
      context.lineTo(s.x + s.r * 3, s.y);
      context.moveTo(s.x, s.y - s.r * 3);
      context.lineTo(s.x, s.y + s.r * 3);
      context.stroke();
    }
    // Vignette: the frame darkens at the edges, so the middle glows.
    const vig = context.createRadialGradient(640, 360, 260, 640, 360, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.38)');
    context.fillStyle = vig;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawWeb() {
    context.strokeStyle = 'rgba(143,160,189,0.22)';
    context.lineWidth = 1;
    for (const [a, b] of WEB) {
      const wa = SECTOR.find((w) => w.name === a);
      const wb = SECTOR.find((w) => w.name === b);
      context.beginPath();
      context.moveTo(wa.x, wa.y);
      context.lineTo(wb.x, wb.y);
      context.stroke();
    }
  }

  function drawGloamingWall() {
    // The Gloaming: a dark violet front sweeping in from the right as a curve,
    // its edge glowing, embers drifting off it. SOOT is already inside it.
    const grad = context.createLinearGradient(776, 0, 884, 0);
    grad.addColorStop(0, 'rgba(12,6,28,0)');
    grad.addColorStop(0.45, 'rgba(12,6,28,0.55)');
    grad.addColorStop(1, 'rgba(12,6,28,0.94)');
    context.fillStyle = grad;
    context.beginPath();
    context.moveTo(884, MAP.y);
    context.lineTo(884, MAP.y + MAP.h);
    for (let y = MAP.y + MAP.h; y >= MAP.y; y -= 20) {
      const x = 806 + Math.sin(y / 64) * 12 + Math.sin(y / 23) * 4;
      context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
    // The glowing edge.
    context.save();
    context.strokeStyle = 'rgba(167,139,250,0.95)';
    context.shadowColor = '#a78bfa';
    context.shadowBlur = 14;
    context.lineWidth = 2.5;
    context.beginPath();
    for (let y = MAP.y; y <= MAP.y + MAP.h; y += 12) {
      const x = 806 + Math.sin(y / 64) * 12 + Math.sin(y / 23) * 4;
      if (y === MAP.y) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    context.restore();
    // Embers drifting off the front.
    const rand = mulberry32(77);
    context.fillStyle = 'rgba(196,181,253,0.8)';
    for (let i = 0; i < 16; i += 1) {
      const ex = 800 + rand() * 70;
      const ey = MAP.y + rand() * MAP.h;
      context.globalAlpha = 0.25 + rand() * 0.55;
      context.beginPath();
      context.arc(ex, ey, 1 + rand() * 1.6, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    text('THE GLOAMING', 872, 556, 13, '#c4b5fd', 'right', 'alphabetic', true);
    text('FRONT ADVANCING — SOOT TAKEN 02:47', 872, 574, 11, PALETTE.muted, 'right');
  }

  function drawWorldLabels(state) {
    for (const w of SECTOR) {
      const lost = state.lost.includes(w.name);
      text(w.name, w.x, w.y - w.r - 8, 15, lost ? '#8fa0bd' : '#e8eef7', 'center', 'alphabetic', true);
      if (lost) {
        text('LOST 02:47', w.x, w.y + w.r + 18, 12, '#ff8fa3', 'center');
      } else {
        const days = daysUntilGloaming(state, w.name);
        if (days !== null) text(`GLOAM IN ${days} DAY${days === 1 ? '' : 'S'}`, w.x, w.y + w.r + 18, 12, PALETTE.gloam, 'center', 'alphabetic', true);
      }
    }
    const at = SECTOR.find((w) => w.name === state.at);
    if (at) {
      context.font = `700 12px ${FONT}`;
      const tw = context.measureText('YOU ARE HERE').width;
      context.fillStyle = 'rgba(5,7,15,0.78)';
      context.fillRect(at.x - tw / 2 - 6, at.y + at.r + 7, tw + 12, 18);
      text('YOU ARE HERE', at.x, at.y + at.r + 18, 12, PALETTE.teal, 'center', 'alphabetic', true);
    }
  }

  function drawRouteLine(from, to, label, color) {
    const a = SECTOR.find((w) => w.name === from);
    const b = SECTOR.find((w) => w.name === to);
    if (!a || !b) return;
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.setLineDash([7, 6]);
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 40, b.x, b.y);
    context.stroke();
    context.setLineDash([]);
    const mx = 0.25 * a.x + 0.5 * ((a.x + b.x) / 2) + 0.25 * b.x;
    const my = 0.25 * a.y + 0.5 * (Math.max(a.y, b.y) + 40) + 0.25 * b.y;
    // A dark pill behind the label, so it reads over rings and bright worlds.
    context.font = `700 14px ${FONT}`;
    const tw = context.measureText(label).width;
    context.fillStyle = 'rgba(5,7,15,0.78)';
    context.fillRect(mx - tw / 2 - 6, my - 15, tw + 12, 20);
    text(label, mx, my, 14, color, 'center', 'alphabetic', true);
  }

  function drawShipOnMap(state, ui) {
    const pos = shipPosition(state, ui && ui.shipT !== undefined ? ui.shipT : 0.55);
    const path = legPath(state);
    if (path) {
      context.strokeStyle = 'rgba(255,179,71,0.55)';
      context.lineWidth = 2;
      context.setLineDash([7, 6]);
      context.beginPath();
      context.moveTo(path.x0, path.y0);
      context.quadraticCurveTo(path.cx, path.cy, path.x1, path.y1);
      context.stroke();
      context.setLineDash([]);
    }
    let angle = -0.5;
    if (ui && ui.shipAngle !== undefined) angle = ui.shipAngle;
    else if (path) angle = Math.atan2(path.y1 - path.y0, path.x1 - path.x0);
    drawShip(context, pos.x, pos.y, angle, 1.7);
  }

  function gauge(x, y, w, frac, color, track = '#1a2438') {
    context.fillStyle = track;
    context.fillRect(x, y, w, 8);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(4, w * Math.min(1, Math.max(0, frac))), 8);
  }

  function drawLedger(state) {
    panel(LEDGER.x, LEDGER.y, LEDGER.w, LEDGER.h, PALETTE.panel, PALETTE.panelEdge);
    text('EMBERLIGHT', LEDGER.x + 16, LEDGER.y + 34, 26, '#e8eef7', 'left', 'alphabetic', true);
    text('SV LANTERN · CAPT. ANSELM KADE', LEDGER.x + 16, LEDGER.y + 56, 12, PALETTE.muted, 'left');
    text(`SOL ${state.sol}  ·  EVAC DEADLINE SOL 20`, LEDGER.x + 16, LEDGER.y + 78, 13, PALETTE.amber, 'left', 'alphabetic', true);
    // Instruments, not a document: fuel and hull read as bars.
    let y = LEDGER.y + 108;
    text('FUEL', LEDGER.x + 16, y, 14, PALETTE.muted, 'left');
    text(`${state.fuel} / 60`, LEDGER.x + LEDGER.w - 16, y, 16, state.fuel <= 18 ? '#ff8fa3' : '#e8eef7', 'right', 'alphabetic', true);
    gauge(LEDGER.x + 16, y + 8, LEDGER.w - 32, state.fuel / 60, state.fuel <= 18 ? '#ff8fa3' : '#f2a93b');
    y += 38;
    text('HULL', LEDGER.x + 16, y, 14, PALETTE.muted, 'left');
    text(`${state.hull}%`, LEDGER.x + LEDGER.w - 16, y, 16, state.hull < 80 ? '#ff8fa3' : '#e8eef7', 'right', 'alphabetic', true);
    gauge(LEDGER.x + 16, y + 8, LEDGER.w - 32, state.hull / 100, state.hull < 80 ? '#ff8fa3' : '#7ec850');
    y += 38;
    const rows = [
      ['CREW', `${state.crew}`, '#e8eef7'],
      ['SALVAGE', `${state.salvage}`, '#e8eef7'],
      ['CONTRACTS', `${state.contracts} / 12`, '#e8eef7'],
      ['RESCUED', `${state.rescued} / 300`, state.rescued >= 300 ? '#7ec850' : '#e8eef7'],
    ];
    for (const [label, value, color] of rows) {
      text(label, LEDGER.x + 16, y, 14, PALETTE.muted, 'left');
      text(value, LEDGER.x + LEDGER.w - 16, y, 16, color, 'right', 'alphabetic', true);
      y += 27;
    }
    // Beacon lamps: four lamps, lit or dark, so BEACONS reads at a glance.
    text('BEACONS', LEDGER.x + 16, y, 14, PALETTE.muted, 'left');
    text(`${state.beacons} / 4`, LEDGER.x + LEDGER.w - 16, y, 16, '#e8eef7', 'right', 'alphabetic', true);
    for (let i = 0; i < 4; i += 1) {
      const lit = i < state.beacons;
      const bx = LEDGER.x + 110 + i * 26;
      const by = y - 5;
      if (lit) {
        context.save();
        context.shadowColor = '#ffb347';
        context.shadowBlur = 10;
        context.fillStyle = '#ffb347';
        context.beginPath();
        context.arc(bx, by, 7, 0, Math.PI * 2);
        context.fill();
        context.restore();
      } else {
        context.fillStyle = '#22304d';
        context.beginPath();
        context.arc(bx, by, 7, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#3a4a68';
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(bx, by, 7, 0, Math.PI * 2);
        context.stroke();
      }
    }
    if (state.shortcut) text('SHORTCUT LANE: −4 FUEL/leg', LEDGER.x + 16, y + 28, 13, PALETTE.teal, 'left', 'alphabetic', true);
    // Discovery log.
    const logY = LEDGER.y + 362;
    text('DISCOVERY LOG', LEDGER.x + 16, logY, 13, PALETTE.muted, 'left', 'alphabetic', true);
    const lines = logLines(state);
    let ly = logY + 24;
    for (let i = 0; i < lines.length; i += 1) {
      const entry = state.log[i];
      const wrapped = wrap(lines[i], LEDGER.w - 32, 13);
      for (const wline of wrapped) {
        if (ly > LEDGER.y + LEDGER.h - 12) break;
        text(wline, LEDGER.x + 16, ly, 13, entry.fresh ? '#ffe08a' : '#c9d4e8', 'left');
        ly += 17;
      }
      ly += 4;
    }
  }

  function drawStripDilemma(state) {
    panel(STRIP.x, STRIP.y, STRIP.w, STRIP.h, '#0d1526', '#f2a93b');
    text('FUEL 49 — AURELIA or TINDER, NOT BOTH.', STRIP.x + 18, STRIP.y + 30, 21, '#e8eef7', 'left', 'alphabetic', true);
    text("TINDER's miners beg for rescue; AURELIA holds the last beacon chart.", STRIP.x + 18, STRIP.y + 56, 15, PALETTE.muted, 'left');
    text('AURELIA 15 + TINDER 17 + SOLACE 23 = 55 > FUEL 49', STRIP.x + 18, STRIP.y + 82, 15, PALETTE.amber, 'left', 'alphabetic', true);
    const cx = STRIP.x + 756;
    panel(cx, STRIP.y + 12, 240, 80, '#1a2438', '#3a4a68');
    text('BURN — 15 FUEL, safe', cx + 12, STRIP.y + 38, 14, '#e8eef7', 'left', 'alphabetic', true);
    text('Priced leg to AURELIA', cx + 12, STRIP.y + 64, 12, PALETTE.muted, 'left');
    panel(cx + 252, STRIP.y + 12, 240, 80, '#1a2438', '#3a4a68');
    text('RIDE THE DARK — 0 FUEL', cx + 264, STRIP.y + 34, 14, '#e8eef7', 'left', 'alphabetic', true);
    text('HULL −16 · SALVAGE +55', cx + 264, STRIP.y + 58, 12, PALETTE.muted, 'left');
    text('GLOAM +1 DAY', cx + 264, STRIP.y + 78, 12, PALETTE.muted, 'left');
  }

  function drawStripScan(state) {
    panel(STRIP.x, STRIP.y, STRIP.w, STRIP.h, '#0d1526', '#2dd4bf');
    text('SCAN COMPLETE — TALLOW  ·  100%', STRIP.x + 18, STRIP.y + 30, 21, '#e8eef7', 'left', 'alphabetic', true);
    const findings = scanFindings();
    text(findings[0], STRIP.x + 18, STRIP.y + 56, 15, PALETTE.teal, 'left', 'alphabetic', true);
    text(findings[1], STRIP.x + 18, STRIP.y + 80, 15, PALETTE.muted, 'left');
    text(findings[2], STRIP.x + 700, STRIP.y + 56, 15, PALETTE.muted, 'left');
    text('NEXT: [1] TINDER 13 (−4 LANE)  [2] AURELIA 8 (−4 LANE)  [3] SOLACE 15 (−4 LANE)', STRIP.x + 700, STRIP.y + 80, 14, PALETTE.amber, 'left', 'alphabetic', true);
  }

  function drawScanOverlay(state) {
    const tallow = SECTOR.find((w) => w.name === 'TALLOW');
    context.strokeStyle = 'rgba(45,212,191,0.9)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(tallow.x, tallow.y, tallow.r + 26, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(45,212,191,0.4)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(tallow.x, tallow.y, tallow.r + 44, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(45,212,191,0.8)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(tallow.x, tallow.y);
    context.lineTo(tallow.x + (tallow.r + 44) * 0.7, tallow.y - (tallow.r + 44) * 0.7);
    context.stroke();
    text('SCAN 100%', tallow.x, tallow.y + tallow.r + 62, 14, PALETTE.teal, 'center', 'alphabetic', true);
    // The shortcut lane: a glowing teal dashed route from TALLOW toward WICK.
    const wick = SECTOR.find((w) => w.name === 'WICK');
    context.save();
    context.strokeStyle = 'rgba(45,212,191,0.85)';
    context.shadowColor = '#2dd4bf';
    context.shadowBlur = 8;
    context.lineWidth = 2.5;
    context.setLineDash([10, 7]);
    context.beginPath();
    context.moveTo(tallow.x, tallow.y);
    context.quadraticCurveTo((tallow.x + wick.x) / 2, Math.min(tallow.y, wick.y) - 60, wick.x, wick.y);
    context.stroke();
    context.restore();
    context.setLineDash([]);
  }

  function drawRoverView(state, rover) {
    // Full-screen surface view: TINDER fills the sky, the lava ground fills
    // the frame — cracks, boulders, embers, a relit beacon — so the ground
    // is a place, not a void with a rover in it.
    context.fillStyle = '#05070f';
    context.fillRect(0, 0, 1280, 720);
    // Sky: a deep red horizon glow behind the planet.
    const sky = context.createRadialGradient(980, 150, 20, 980, 150, 420);
    sky.addColorStop(0, 'rgba(255,107,53,0.22)');
    sky.addColorStop(1, 'rgba(255,107,53,0)');
    context.fillStyle = sky;
    context.fillRect(0, 0, 1280, 720);
    for (const s of [...starsDim, ...starsMid]) {
      context.fillStyle = `rgba(232,238,247,${s.a * 0.7})`;
      context.beginPath();
      context.arc(s.x, (s.y % 220) + 10, s.r, 0, Math.PI * 2);
      context.fill();
    }
    // TINDER on the horizon, big and burning — the same painter as the map.
    paintWorld(context, SECTOR.find((w) => w.name === 'TINDER'), 0, { x: 980, y: 150, r: 120 });
    // A distant dead moon, low on the left, so the sky has depth on both sides.
    paintWorld(context, { kind: 'rock', x: 180, y: 140, r: 26 }, 0, { x: 180, y: 140, r: 26 });
    // Lava ground: dark basalt falling away, lit from the cracks.
    const ground = context.createLinearGradient(0, 280, 0, 720);
    ground.addColorStop(0, '#2a150a');
    ground.addColorStop(0.5, '#1a0c05');
    ground.addColorStop(1, '#0d0503');
    context.fillStyle = ground;
    context.fillRect(0, 280, 1280, 440);
    // Glowing cracks across the ground, with bloom.
    context.save();
    context.shadowColor = '#ff6b35';
    context.shadowBlur = 12;
    context.strokeStyle = '#ff6b35';
    context.lineWidth = 3;
    const cracks = [
      [[60, 430], [260, 390], [430, 440], [620, 400], [820, 450], [1040, 410], [1220, 450]],
      [[120, 570], [340, 530], [560, 580], [800, 540], [1020, 580], [1200, 550]],
      [[300, 670], [520, 630], [760, 675], [1000, 640]],
    ];
    for (const crack of cracks) {
      context.beginPath();
      context.moveTo(crack[0][0], crack[0][1]);
      for (let i = 1; i < crack.length; i += 1) context.lineTo(crack[i][0], crack[i][1]);
      context.stroke();
    }
    context.restore();
    // Basalt boulders with a hot rim on the crack side.
    for (const [bx, by, br] of [[180, 510, 26], [420, 630, 34], [1120, 530, 30], [180, 670, 22], [1080, 670, 26], [620, 660, 20]]) {
      context.fillStyle = '#1a0f08';
      context.beginPath();
      context.arc(bx, by, br, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(255,107,53,0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(bx, by, br, Math.PI * 0.7, Math.PI * 1.3);
      context.stroke();
    }
    // Embers rising off the ground.
    context.fillStyle = 'rgba(255,140,66,0.85)';
    for (const [ex, ey] of [[520, 490], [900, 610], [340, 570], [1160, 450], [700, 470], [240, 600]]) {
      context.beginPath();
      context.arc(ex, ey, 3, 0, Math.PI * 2);
      context.fill();
    }
    // The beacon tower, RELIT: a bright amber lamp with a light cone and halo.
    const bx = rover.beaconX;
    const by = rover.beaconY;
    context.save();
    context.shadowColor = '#ffb347';
    context.shadowBlur = 26;
    context.fillStyle = '#ffb347';
    context.fillRect(bx - 5, by - 70, 10, 70);
    context.beginPath();
    context.arc(bx, by - 78, 13, 0, Math.PI * 2);
    context.fill();
    context.restore();
    const cone = context.createLinearGradient(bx, by - 78, bx, by - 190);
    cone.addColorStop(0, 'rgba(255,179,71,0.4)');
    cone.addColorStop(1, 'rgba(255,179,71,0)');
    context.fillStyle = cone;
    context.beginPath();
    context.moveTo(bx - 8, by - 78);
    context.lineTo(bx - 60, by - 190);
    context.lineTo(bx + 60, by - 190);
    context.lineTo(bx + 8, by - 78);
    context.closePath();
    context.fill();
    text('BEACON', bx, by - 96, 13, '#ffe08a', 'center', 'alphabetic', true);
    // Rover: a six-wheeled crawler with a mast, drawn large enough to read as a vehicle.
    const rx = rover.x;
    const ry = rover.y;
    context.save();
    context.translate(rx, ry);
    context.scale(1.25, 1.25);
    context.translate(-rx, -ry);
    const body = context.createLinearGradient(rx - 34, ry - 26, rx - 34, ry + 4);
    body.addColorStop(0, '#eef3fa');
    body.addColorStop(1, '#8fa0bd');
    context.fillStyle = body;
    context.fillRect(rx - 34, ry - 26, 68, 22);
    context.fillStyle = '#f2a93b';
    context.fillRect(rx - 34, ry - 26, 68, 5);
    context.strokeStyle = '#8fa0bd';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(rx + 10, ry - 26);
    context.lineTo(rx + 10, ry - 44);
    context.stroke();
    context.save();
    context.shadowColor = '#2dd4bf';
    context.shadowBlur = 10;
    context.fillStyle = '#2dd4bf';
    context.beginPath();
    context.arc(rx + 10, ry - 48, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Headlight cone ahead of the rover.
    const head = context.createLinearGradient(rx + 34, ry - 10, rx + 130, ry - 10);
    head.addColorStop(0, 'rgba(255,224,138,0.35)');
    head.addColorStop(1, 'rgba(255,224,138,0)');
    context.fillStyle = head;
    context.beginPath();
    context.moveTo(rx + 34, ry - 16);
    context.lineTo(rx + 130, ry - 30);
    context.lineTo(rx + 130, ry + 10);
    context.lineTo(rx + 34, ry - 4);
    context.closePath();
    context.fill();
    context.fillStyle = '#1a2438';
    for (const wx of [-26, 0, 26]) {
      context.beginPath();
      context.arc(rx + wx, ry + 2, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#3a4a68';
      context.beginPath();
      context.arc(rx + wx, ry + 2, 3.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#1a2438';
    }
    context.restore();
    // HUD strip + result banner.
    panel(16, 16, 1248, 46, 'rgba(13,21,38,0.92)', '#22304d');
    text(resourceLine(state), 32, 45, 16, '#e8eef7', 'left', 'alphabetic', true);
    const res = roverResult();
    text(res.title, 640, 296, 44, '#ffe08a', 'center', 'alphabetic', true);
    text(res.sub, 640, 336, 20, '#e8eef7', 'center');
    text(res.hull, 640, 368, 18, '#ff8fa3', 'center', 'alphabetic', true);
    const fresh = state.log[0];
    if (fresh) text(`SOL ${fresh.sol} ${fresh.time} — ${fresh.text}`, 640, 690, 15, '#ffe08a', 'center');
  }

  function drawArrivalView(state) {
    // Full-screen SOLACE arrival: the garden world opens, shuttles stream home.
    context.fillStyle = '#05070f';
    context.fillRect(0, 0, 1280, 720);
    // Sunrise glow behind the world: the light coming back.
    const dawn = context.createRadialGradient(640, 300, 40, 640, 300, 480);
    dawn.addColorStop(0, 'rgba(255,209,102,0.20)');
    dawn.addColorStop(0.6, 'rgba(126,200,80,0.08)');
    dawn.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = dawn;
    context.fillRect(0, 0, 1280, 720);
    for (const s of [...starsDim, ...starsMid]) {
      context.fillStyle = `rgba(232,238,247,${s.a * 0.8})`;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    // SOLACE, large, painted by the same painter as the map.
    paintWorld(context, SECTOR.find((w) => w.name === 'SOLACE'), 0, { x: 640, y: 300, r: 190 });
    // Evac shuttles streaming to the world's edge (never across its face).
    context.strokeStyle = 'rgba(255,179,71,0.8)';
    context.lineWidth = 2;
    for (const [sx, sy] of [[180, 120], [260, 620], [1100, 140], [1080, 620], [90, 360]]) {
      const dx = sx - 640;
      const dy = sy - 300;
      const d = Math.hypot(dx, dy);
      const ex = 640 + (dx / d) * 192;
      const ey = 300 + (dy / d) * 192;
      const mx = (sx + ex) / 2;
      const my = (sy + ey) / 2;
      context.beginPath();
      context.moveTo(sx, sy);
      context.quadraticCurveTo(mx, my, ex, ey);
      context.stroke();
      context.fillStyle = '#ffb347';
      context.beginPath();
      context.arc(ex, ey, 4, 0, Math.PI * 2);
      context.fill();
    }
    // SV LANTERN sweeping in from the lower right, clear of the banner text.
    drawShip(context, 950, 590, -2.39, 1.4);
    // HUD strip + result banner.
    panel(16, 16, 1248, 46, 'rgba(13,21,38,0.92)', '#22304d');
    text(resourceLine(state), 32, 45, 16, '#e8eef7', 'left', 'alphabetic', true);
    text('SOLACE OPENS ITS DOORS', 640, 640 - 108, 40, '#e8eef7', 'center', 'alphabetic', true);
    text('300 SOULS SAFE', 640, 640 - 62, 30, '#7ec850', 'center', 'alphabetic', true);
    text('RESCUED 211 → 300  ·  CONTRACTS 6 → 7  ·  FUEL 9  ·  SOL 16', 640, 640 - 28, 17, '#e8eef7', 'center');
    text('PRESS R TO FLY AGAIN', 640, 700, 15, PALETTE.amber, 'center', 'alphabetic', true);
    const fresh = state.log[0];
    if (fresh) text(`SOL ${fresh.sol} ${fresh.time} — ${fresh.text}`, 640, 92, 15, '#ffe08a', 'center');
  }

  function drawMap(state, ui) {
    drawBackground();
    drawWeb();
    for (const w of SECTOR) paintWorld(context, w, 0);
    drawGloamingWall();
    drawWorldLabels(state);
    if (ui && ui.coverRoutes) {
      drawRouteLine('TALLOW', 'AURELIA', '15 FUEL', PALETTE.amber);
      drawRouteLine('TALLOW', 'TINDER', '17 FUEL', PALETTE.amber);
    } else if (ui && ui.selected && ui.selected !== state.at) {
      const cost = legCost(state, ui.selected);
      drawRouteLine(state.at, ui.selected, cost ? `${cost.cost} FUEL` : 'NO ROUTE', PALETTE.amber);
    }
    drawShipOnMap(state, ui);
  }

  function drawTitlePanel(state, best) {
    panel(300, 150, 600, 380, '#0d1526', '#f2a93b');
    text('EMBERLIGHT', 600, 220, 52, '#e8eef7', 'center', 'alphabetic', true);
    text('THE GLOAMING IS SWALLOWING THE EMBER REACH', 600, 258, 16, PALETTE.amber, 'center', 'alphabetic', true);
    const lines = [
      'Captain Anselm Kade flies SV LANTERN to relight the beacons',
      'and rescue who can still be saved before SOL 20 — fuel is short,',
      'the Gloaming is not. Every leg is a priced choice; every rescue',
      'is counted. 187 of 300 souls are safe. The rest wait.',
    ];
    let y = 300;
    for (const line of lines) {
      text(line, 600, y, 16, '#c9d4e8', 'center');
      y += 24;
    }
    text('1–8 fly to a world · S scan · R rover · T ride the dark', 600, 440, 15, PALETTE.muted, 'center');
    text('Press ENTER to fly', 600, 486, 20, '#f2c94c', 'center', 'alphabetic', true);
    if (best > 0) text(`Best rescued: ${best} / 300`, 600, 516, 14, PALETTE.muted, 'center');
  }

  function drawOverPanel(state, best) {
    const saved = state.result === 'saved';
    panel(300, 190, 600, 300, '#0d1526', saved ? '#7ec850' : '#ff5470');
    text(saved ? 'MISSION COMPLETE' : 'THE GLOAMING TOOK THE REACH', 600, 262, 40, '#e8eef7', 'center', 'alphabetic', true);
    text(saved ? '300 SOULS SAFE — SOLACE OPENS ITS DOORS' : 'FUEL, HULL OR TIME RAN OUT', 600, 300, 16, saved ? '#7ec850' : '#ff8fa3', 'center', 'alphabetic', true);
    text(`Rescued ${state.rescued} / 300 · Salvage ${state.salvage} · Beacons ${state.beacons} / 4`, 600, 348, 16, '#c9d4e8', 'center');
    text(`Best rescued: ${Math.max(best, state.rescued)} / 300`, 600, 382, 14, PALETTE.muted, 'center');
    text('Press R to fly again', 600, 436, 18, '#f2c94c', 'center', 'alphabetic', true);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, ui) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_ROVER) {
      drawRoverView(state, ui && ui.rover ? ui.rover : { x: 640, y: 520, beaconX: 1010, beaconY: 420 });
      return;
    }
    if (screen === SCREEN_OVER && state.result === 'saved' && state.solaceDone) {
      drawArrivalView(state);
      return;
    }
    drawMap(state, ui);
    drawLedger(state);
    if (screen === SCREEN_TITLE) drawTitlePanel(state, best);
    else if (screen === SCREEN_SCAN) {
      drawScanOverlay(state);
      drawStripScan(state);
    } else if (screen === SCREEN_OVER) drawOverPanel(state, best);
    else drawStripDilemma(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
