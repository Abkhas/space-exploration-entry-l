// EMBERLIGHT economy: one state object, every number reconciled from it.
// The Gloaming is swallowing the Ember Reach, one sun at a time. Captain
// Anselm Kade flies SV LANTERN, a light-tender cutter, to relight beacons and
// rescue who can still be saved before SOL 20. Fuel is short (49/60): every
// leg is a priced choice — AURELIA or TINDER, not both — and every rescue is
// counted. 187 of 300 souls are safe. The rest wait on LUMEN, TINDER and
// SOLACE while the Gloaming takes a world every few days.
// No drawing and no browser in here: pure rules, so shots, the live game and
// the run-gate all read the same numbers and no figure can drift apart.
import { LEG_COSTS, SECTOR } from './worlds.js';

export const FUEL_MAX = 60;
export const HULL_MAX = 100;
export const BEACONS_MAX = 4;
export const CONTRACTS_MAX = 12;
export const RESCUED_MAX = 300;
export const EVAC_DEADLINE_SOL = 20;
/** The Gloaming takes LUMEN on this SOL and TINDER on this SOL (counted from SOL 13). */
export const GLOAMING_TAKES = { LUMEN: 16, TINDER: 18 };
export const SHORTCUT_SAVING = 4;

/** The canonical opening state: SOL 13, anchored at TALLOW, fuel 49. Everything later derives from it. */
export function createState() {
  return {
    sol: 13,
    at: 'TALLOW',
    fuel: 49,
    hull: 86,
    crew: 14,
    salvage: 88,
    beacons: 2,
    contracts: 6,
    rescued: 187,
    shortcut: false,
    beaconRelit: false,
    solaceDone: false,
    lost: ['SOOT'],
    gloamDay: 0,
    log: [],
    result: null, // 'saved' | 'lost-fuel' | 'lost-hull' | 'lost-gloam'
    leg: null, // { from, to, cost, ride } while flying
    rover: null,
    scan: null,
  };
}

export function worldByName(name) {
  return SECTOR.find((w) => w.name === name) || null;
}

export function isLost(state, name) {
  return state.lost.includes(name);
}

export function gloamingTakesOn(name) {
  return GLOAMING_TAKES[name] ?? null;
}

/** Days until the Gloaming takes `name` from the state's SOL; null when it never takes it. */
export function daysUntilGloaming(state, name) {
  const takes = gloamingTakesOn(name);
  if (takes === null) return null;
  return takes - state.sol;
}

/** Fuel a leg costs from the state's current world, shortcut applied when found. */
export function legCost(state, to) {
  const key = `${state.at}>${to}`;
  const base = LEG_COSTS[key];
  if (base === undefined) return null;
  const cost = state.shortcut ? Math.max(4, base - SHORTCUT_SAVING) : base;
  return { base, cost, shortcut: state.shortcut && cost < base };
}

/** Ride the dark instead of burning: 0 fuel, hull −16, salvage +55, gloaming +1 day. */
export function rideTheDark(state) {
  state.hull = Math.max(0, state.hull - 16);
  state.salvage += 55;
  state.gloamDay += 1;
  state.sol += 1;
  if (state.hull <= 0) state.result = 'lost-hull';
  return state;
}

/** Fly a priced leg. Returns false when the leg is impossible (lost world, unknown route, no fuel). */
export function flyLeg(state, to) {
  if (isLost(state, to) || to === state.at) return false;
  const leg = legCost(state, to);
  if (leg === null || state.fuel < leg.cost) return false;
  state.fuel -= leg.cost;
  state.sol += 1;
  const from = state.at;
  state.at = to;
  state.leg = { from, to, cost: leg.cost, base: leg.base, ride: false };
  advanceGloaming(state);
  if (state.fuel <= 0) state.result = 'lost-fuel';
  return true;
}

/** The Gloaming advances one SOL: worlds whose day has come are lost. */
export function advanceGloaming(state) {
  for (const name of Object.keys(GLOAMING_TAKES)) {
    if (state.sol >= GLOAMING_TAKES[name] && !state.lost.includes(name)) {
      state.lost.push(name);
      if (state.at === name) state.result = 'lost-gloam';
    }
  }
  if (state.sol >= EVAC_DEADLINE_SOL && state.rescued < RESCUED_MAX) state.result = 'lost-gloam';
}

/** TALLOW scan: finds the shortcut lane (−4 fuel/leg from now on). Free, same SOL. */
export function scanTallow(state) {
  if (state.at !== 'TALLOW' || state.shortcut) return false;
  state.shortcut = true;
  state.scan = { world: 'TALLOW', progress: 100, found: 'shortcut' };
  return true;
}

/** TINDER rover landing: hull 86 → 74 (−12), beacon relit (+1), crew +6,
 *  salvage +12, and the relit beacon lets 18 more souls reach the shuttle:
 *  rescued +24 in all. */
export function landRover(state) {
  if (state.at !== 'TINDER' || state.beaconRelit) return false;
  const hullBefore = state.hull;
  state.hull = Math.max(0, state.hull - 12);
  state.beacons += 1;
  state.crew += 6;
  state.salvage += 12;
  state.rescued += 24;
  state.beaconRelit = true;
  state.rover = { hullBefore, hullAfter: state.hull };
  if (state.hull <= 0) state.result = 'lost-hull';
  return true;
}

/** SOLACE evac: the final 89 souls aboard, one contract closed, mission complete at 300. */
export function evacSolace(state) {
  if (state.at !== 'SOLACE' || state.solaceDone) return false;
  state.rescued = Math.min(RESCUED_MAX, state.rescued + 89);
  state.contracts = Math.min(CONTRACTS_MAX, state.contracts + 1);
  state.solaceDone = true;
  if (state.rescued >= RESCUED_MAX) state.result = 'saved';
  return true;
}

/** AURELIA beacon chart: +1 beacon, +40 salvage. */
export function recoverChart(state) {
  if (state.at !== 'AURELIA' || state.beacons >= BEACONS_MAX) return false;
  state.beacons += 1;
  state.salvage += 40;
  return true;
}

/** ORISON salvage run: +30 salvage, hull −6 in the swells. */
export function salvageOrison(state) {
  if (state.at !== 'ORISON') return false;
  state.salvage += 30;
  state.hull = Math.max(0, state.hull - 6);
  if (state.hull <= 0) state.result = 'lost-hull';
  return true;
}

/** LUMEN rescue: +40 souls, hull −4 in the ice. */
export function rescueLumen(state) {
  if (state.at !== 'LUMEN' || isLost(state, 'LUMEN')) return false;
  state.rescued = Math.min(RESCUED_MAX, state.rescued + 40);
  state.hull = Math.max(0, state.hull - 4);
  if (state.hull <= 0) state.result = 'lost-hull';
  return true;
}

/** WICK derelict boarding: +50 salvage, one evac contract unlocked, hull −4. */
export function boardWick(state) {
  if (state.at !== 'WICK') return false;
  state.salvage += 50;
  state.contracts = Math.min(CONTRACTS_MAX, state.contracts + 1);
  state.hull = Math.max(0, state.hull - 4);
  if (state.hull <= 0) state.result = 'lost-hull';
  return true;
}

/** TALLOW fuel scoop: +10 fuel, capped at the tank. */
export function scoopTallow(state) {
  if (state.at !== 'TALLOW') return false;
  state.fuel = Math.min(FUEL_MAX, state.fuel + 10);
  return true;
}

/** One-line resource summary, used by the HUD and the shots so both always agree. */
export function resourceLine(state) {
  return `FUEL ${state.fuel}/${FUEL_MAX} · HULL ${state.hull}% · CREW ${state.crew} · SALVAGE ${state.salvage} · BEACONS ${state.beacons}/${BEACONS_MAX} · CONTRACTS ${state.contracts}/${CONTRACTS_MAX} · RESCUED ${state.rescued}/${RESCUED_MAX} · SOL ${state.sol}`;
}
