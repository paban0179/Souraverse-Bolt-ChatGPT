export const tuningParticles = import.meta.env.DEV && new URLSearchParams(location.search).has('particles');
export const flatPreview = tuningParticles && new URLSearchParams(location.search).has('flat');
export type Scene = 'opening' | 'portrait';
export const camera = {
  angle: 0, depth: 100, curve: 90, vanishX: 94, vanishY: 57,
  gap: 0, fill: 80, thickness: 100,
};
export const minimum: Partial<Record<Slider, number>> = {
  angle: -180, curve: -250, vanishX: -50, vanishY: -50, depth: 5,
};
export const ranges = {
  angle: ['Camera angle', 180], depth: ['Depth', 300], curve: ['Curvature', 250],
  vanishX: ['Vanishing X', 150], vanishY: ['Vanishing Y', 150],
  gap: ['Stream gap', 200], fill: ['Cloud fill', 100], thickness: ['Thickness', 250],
  size: ['Size', 300], density: ['Density', 250], speed: ['Speed', 400],
  dispersion: ['Dispersion', 300], reach: ['Hover radius', 250],
  exposure: ['Brightness', 250], shimmer: ['Shimmer', 250], tint: ['Violet share', 100],
  pulse: ['Pulse strength', 250], travel: ['Travel speed', 300], width: ['Wave width', 250],
} as const;
export type Slider = keyof typeof ranges;
export const colors = { base: 'Dust', violet: 'Violet', highlight: 'Glint' };
export type Settings = Record<Slider, number> & Record<keyof typeof colors, string>;
const common = {
  ...camera,
  size: 100, exposure: 100, shimmer: 100, pulse: 60, travel: 100, width: 100,
  tint: 12, base: '#5089e6', violet: '#8f5cd6',
};
export const defaults = {
  opening: { ...common, density: 75, speed: 50, dispersion: 30, reach: 75, highlight: '#dfedff' },
  portrait: { ...common, density: 100, speed: 100, dispersion: 50, reach: 100, highlight: '#c7deff' },
};
const storageKey = 'souraverse.particles.v1.';
function read(scene: Scene): Settings {
  const values = { ...defaults[scene] };
  if (!tuningParticles) return values;
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey + scene) || '{}');
    for (const key of Object.keys(ranges) as Slider[]) {
      if (Number.isFinite(draft[key])) values[key] = Math.max(minimum[key] ?? 0, Math.min(ranges[key][1], draft[key]));
    }
    for (const key of Object.keys(colors) as (keyof typeof colors)[]) {
      if (typeof draft[key] === 'string' && /^#[a-f0-9]{6}$/i.test(draft[key])) values[key] = draft[key];
    }
  } catch { /* A blocked or invalid draft should never prevent rendering. */ }
  return values;
}
export const particles = { opening: read('opening'), portrait: read('portrait') };
const listeners = new Set<() => void>();
export function subscribeParticles(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function updateParticles(scene: Scene, settings: Settings) {
  particles[scene] = settings;
  listeners.forEach(fn => fn());
  try {
    localStorage.setItem(storageKey + scene, JSON.stringify(settings));
    return true;
  } catch { return false; }
}
