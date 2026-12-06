// The discovery log: every entry carries its SOL and time, newest first.
// The latest entry is the "fresh line" — it pops on the shot that earned it.
export function addLog(state, time, text, fresh = false) {
  const entry = { sol: state.sol, time, text, fresh };
  for (const old of state.log) old.fresh = false;
  state.log.unshift(entry);
  if (state.log.length > 6) state.log.length = 6;
  return entry;
}

export function seedLog(state) {
  state.log = [
    { sol: 13, time: '10:15', text: 'LUMEN beacon: the Gloaming reaches it in 3 days.', fresh: false },
    { sol: 13, time: '09:40', text: 'WICK derelict boarded. New evac contract signed (6/12).', fresh: false },
    { sol: 13, time: '08:12', text: 'SOOT went silent. The Gloaming took it at 02:47.', fresh: false },
  ];
  return state.log;
}

/** Renderable lines, newest first, each "SOL 13 10:15 — text". */
export function logLines(state) {
  return state.log.map((e) => `SOL ${e.sol} ${e.time} — ${e.text}`);
}
