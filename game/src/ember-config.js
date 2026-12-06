// EMBERLIGHT — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. Identity: LIGHT AGAINST DARK — warm amber
// beacons and one lit ship against a Gloaming that swallows suns.
export const FIELD = { width: 1280, height: 720 };

export const PALETTE = {
  backdrop: '#04060d',
  bg: '#04060d',
  panel: '#0e1626',
  panelEdge: '#22304d',
  text: '#e8eef7',
  muted: '#8fa0bd',
  amber: '#f2a93b',
  ember: '#ffb347',
  teal: '#2dd4bf',
  coin: '#f2c94c',
  gloam: '#a78bfa',
  danger: '#ff8fa3',
  good: '#7ec850',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
