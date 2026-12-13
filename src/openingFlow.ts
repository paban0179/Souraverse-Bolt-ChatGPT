// Local opening preset captured from the flow panel.
export const orbitFlow = {
  placement: { x: 20, y: -10, angle: 60, tilt: 0 },
  scale: 342, pinch: 60, density: 75, speed: 1, fringe: 75,
  baseColor: '#2d57e1', accentColor: '#8436e2',
  advanced: {
    seed: 3, lanes: 25, occupancy: 5, lean: 0,
    coreColor: '#839ad8', midColor: '#343b65', violetColor: '#9179c8',
    hazeColor: '#25346f', dustColor: '#d9dde8', cyanShare: 75, violetShare: 75,
    fibres: 10, haze: 2, bloom: 2, dust: 5, stars: 200, grain: 20, exposure: 150,
    defocus: 150, streakWidth: 1, streakLength: 25, flowSpeed: 175,
    flicker: 0, breathe: 0, hover: 0,
  },
};
export type Flow = typeof orbitFlow;
export const draftKey = 'souraverse.opening-flow.v1';
export const ranges: Record<string, [number, number]> = {
  x: [-200,200], y: [-200,200], angle: [-720,720], tilt: [-85,85],
  scale: [2,450], pinch: [-100,135], density: [10,200], speed: [0,100], fringe: [0,100],
  seed: [0,99], lanes: [10,200], occupancy: [5,100], lean: [-150,300],
  cyanShare: [0,100], violetShare: [0,100], fibres: [0,300], haze: [0,200], bloom: [0,200],
  dust: [0,200], stars: [0,200], grain: [0,100], exposure: [0,600], defocus: [0,300],
  streakWidth: [1,20], streakLength: [3,120], flowSpeed: [-250,400], flicker: [0,100], breathe: [0,30], hover:[0,100],
};

export function readFlowDraft(): Flow {
  const flow = structuredClone(orbitFlow);
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey) || 'null');
    if (!draft) return flow;
    function restore(target: Record<string, unknown>, source: Record<string, unknown>) {
      for (const [key, initial] of Object.entries(target)) {
        const value = source?.[key];
        if (typeof initial === 'object' && value && typeof value === 'object') {
          restore(initial as Record<string, unknown>, value as Record<string, unknown>);
        } else if (typeof initial === 'number' && typeof value === 'number' && Number.isFinite(value)) {
          const [min,max] = ranges[key];
          target[key] = Math.max(min,Math.min(max,value));
        } else if (typeof initial === 'string' && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
          target[key] = value;
        }
      }
    }
    restore(flow,draft);
  } catch { /* Start with the site preset when browser storage is unavailable. */ }
  return flow;
}
