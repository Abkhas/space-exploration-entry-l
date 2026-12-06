// SV LANTERN — a light-tender cutter: a long shaded hull, a beacon dome on her
// back that throws a cone of warm light ahead of her, twin amber engines with
// a visible thrust trail, and a dashed drift vector. The ship carries light:
// that is the whole fiction, so the beacon cone is drawn first and widest.
// No drawing happens anywhere else; the map, the cover and the live game all
// call drawShip.
import { worldByName } from './ember.js';

/** Ship position on the map: at its world, or mid-leg along the leg curve (`t` 0..1). */
export function shipPosition(state, t = 0.55) {
  if (!state.leg) {
    const at = worldByName(state.at);
    return { x: at.x, y: at.y - at.r - 52, leg: null };
  }
  const from = worldByName(state.leg.from);
  const to = worldByName(state.leg.to);
  const mx = (from.x + to.x) / 2;
  const my = Math.max(from.y, to.y) + 40;
  const x = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * mx + t * t * to.x;
  const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * my + t * t * to.y;
  return { x, y, leg: state.leg };
}

/** The leg's curved path, for the dashed route line. */
export function legPath(state) {
  if (!state.leg) return null;
  const from = worldByName(state.leg.from);
  const to = worldByName(state.leg.to);
  return {
    x0: from.x, y0: from.y,
    cx: (from.x + to.x) / 2, cy: Math.max(from.y, to.y) + 40,
    x1: to.x, y1: to.y,
  };
}

/** Draw the cutter at (x, y), nose pointing along `angle`, scale `s`. */
export function drawShip(ctx, x, y, angle, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(s, s);
  // Beacon-light cone: warm light thrown ahead of the nose, widest at the far end.
  const cone = ctx.createLinearGradient(18, 0, 190, 0);
  cone.addColorStop(0, 'rgba(255,179,71,0.34)');
  cone.addColorStop(0.6, 'rgba(255,179,71,0.10)');
  cone.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(190, -46);
  ctx.lineTo(190, 46);
  ctx.lineTo(18, 6);
  ctx.closePath();
  ctx.fill();
  // Thrust trail: two amber gradients streaming back from the engines, with embers.
  const trail = ctx.createLinearGradient(-14, 0, -96, 0);
  trail.addColorStop(0, 'rgba(255,179,71,0.95)');
  trail.addColorStop(0.5, 'rgba(242,169,59,0.45)');
  trail.addColorStop(1, 'rgba(242,169,59,0)');
  ctx.fillStyle = trail;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(-96, -4);
  ctx.lineTo(-96, 4);
  ctx.lineTo(-12, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,224,138,0.9)';
  for (const [ex, ey, er] of [[-58, -2, 2], [-74, 3, 1.6], [-88, -4, 1.3]]) {
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hull: a long shaded spine — pale on the lit top edge, dark below — with
  // swept lantern-frame wings. The shading is the silhouette: you know her
  // by the beacon dome and the amber trim, not by an outline alone.
  const hullGrad = ctx.createLinearGradient(0, -22, 0, 22);
  hullGrad.addColorStop(0, '#f4f7fb');
  hullGrad.addColorStop(0.5, '#c3cede');
  hullGrad.addColorStop(1, '#5d6b82');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(6, -9);
  ctx.lineTo(-14, -22);
  ctx.lineTo(-24, -22);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-24, 22);
  ctx.lineTo(-14, 22);
  ctx.lineTo(6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2a93b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Beacon dome on her back: the light she carries, glowing.
  ctx.save();
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 14;
  const dome = ctx.createRadialGradient(-2, -14, 1, -2, -14, 9);
  dome.addColorStop(0, '#fff3d6');
  dome.addColorStop(0.5, '#ffb347');
  dome.addColorStop(1, '#b26a00');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(-2, -14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Lit windows: a warm row along the spine.
  ctx.fillStyle = '#ffe08a';
  for (const wx of [16, 6, -4]) {
    ctx.fillRect(wx, -2, 5, 3);
  }
  // Twin engine glows.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(-20, -13, 3.5, 0, Math.PI * 2);
  ctx.arc(-20, 13, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(-20, -13, 1.6, 0, Math.PI * 2);
  ctx.arc(-20, 13, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Drift vector: dashed line ahead of the nose, past the cone.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255,179,71,0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.lineTo(146, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(152, 0);
  ctx.lineTo(142, -4);
  ctx.lineTo(142, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
