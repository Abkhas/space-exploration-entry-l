// The screenshot scenes behind ?shot=1..4. Each one builds its state by playing the
// real rules forward from the canonical opening — scan, fly, land, evac — so the
// frame is what a real playthrough looks like at that moment, and every number in
// it reconciles with the same state object. Same seed, same frame, every run.
import { createState, evacSolace, flyLeg, landRover, scanTallow } from './ember.js';
import { addLog, seedLog } from './log.js';
import { createRover } from './rover.js';
import { SCREEN_MAP, SCREEN_OVER, SCREEN_ROVER, SCREEN_SCAN } from './render.js';

/** Shot 1 — the cover: SOL 13 at TALLOW, the lived dilemma, both priced options. */
function shotCover() {
  const state = createState();
  seedLog(state);
  addLog(state, '11:02', 'FUEL 49. AURELIA or TINDER — not both.', true);
  return { state, screen: SCREEN_MAP, ui: { coverRoutes: true, shipAngle: 2.86 } };
}

/** Shot 2 — the TALLOW scan: sweep complete, shortcut lane found, then the ship
 *  flies the lane to WICK (12 − 4 = 8 fuel: 49 → 41, SOL 13 → 14). */
function shotScan() {
  const state = createState();
  seedLog(state);
  scanTallow(state);
  flyLeg(state, 'WICK');
  addLog(state, '11:20', 'TALLOW scan complete: shortcut lane found, −4 FUEL/leg.', true);
  return { state, screen: SCREEN_SCAN, ui: { shipAngle: -0.5, shipT: 0.35 } };
}

/** Shot 3 — the TINDER rover: beacon relit, hull 86 → 74, crew +6, rescued +24.
 *  WICK → TINDER is 17 − 4 = 13 fuel: 41 → 28, SOL 14 → 15. */
function shotRover() {
  const staged = shotScan();
  const { state } = staged;
  flyLeg(state, 'TINDER');
  landRover(state);
  addLog(state, '04:31', 'TINDER: BEACON RELIT, CREW +6, RESCUED +24.', true);
  const rover = createRover();
  rover.x = rover.beaconX - 30;
  rover.y = rover.beaconY + 12;
  rover.reached = true;
  return { state, screen: SCREEN_ROVER, ui: { rover } };
}

/** Shot 4 — the SOLACE arrival: 300 souls safe, mission complete.
 *  TINDER → SOLACE is 23 − 4 = 19 fuel: 28 → 9, SOL 15 → 16. */
function shotArrival() {
  const staged = shotRover();
  const { state } = staged;
  flyLeg(state, 'SOLACE');
  evacSolace(state);
  addLog(state, '09:12', 'SOLACE OPENS ITS DOORS: 300 SOULS SAFE.', true);
  return { state, screen: SCREEN_OVER, ui: {} };
}

/**
 * Set up the named scene (1, 2, 3 or 4; any other value is the cover) and return
 * the state, the screen to draw and the UI hints for the renderer.
 */
export function stageShot(name) {
  if (name === '2') return shotScan();
  if (name === '3') return shotRover();
  if (name === '4') return shotArrival();
  return shotCover();
}
