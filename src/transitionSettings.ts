export const editingFlight = import.meta.env.DEV && new URLSearchParams(location.search).has('transition');

export const controls = {
  peak: ['Time to peak', .5, 6, .05, 's'],
  power: ['Acceleration curve', 1.1, 6, .1, ''],
  length: ['Trail length', 0, 3, .05, '×'],
  zoom: ['Zoom speed', .25, 3, .05, '×'],
  merge: ['Orbit convergence', 35, 95, 1, '%'],
  lead: ['Brake before full reveal', .1, 8, .05, 's'],
  settle: ['Final easing', .2, 8, .05, 's'],
  linger: ['Trail persistence', 0, 3, .05, 's'],
  reveal: ['Reveal starts', 0, 16, .01, 's'],
  fade: ['Reveal duration', .1, 5, .05, 's'],
} as const;
export type Control = keyof typeof controls;
export const keys = Object.keys(controls) as Control[];
export const defaults = { peak: 2.55, power: 3, length: 1, zoom: 1, merge: 72,
  lead: 1.2, settle: 1.35, linger: .5, reveal: 4.32, fade: 1.2 };
const storageKey = 'souraverse.transition.v1';
export const settings = { ...defaults };
export function clamp(key: Control, value: number) {
  const [,min,max] = controls[key];
  return Math.min(max,Math.max(min,value));
}
if (editingFlight) {
  try {
    const draft = JSON.parse(localStorage.getItem(storageKey) || '{}');
    for (const key of keys) {
      if (Number.isFinite(draft[key])) settings[key] = clamp(key,draft[key]);
    }
  } catch { /* Private browsing can disable storage. */ }
}
export function saveDraft() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(settings));
    return true;
  } catch { return false; }
}

export function timing() {
  const {peak,zoom,reveal,fade,merge,lead,settle,linger} = settings;
  const landing = peak + .07 + 2.4/zoom;
  const convergence = peak + .07 + 2.4*merge/100/zoom;
  const full = reveal + fade;
  const slowdown = Math.max(peak, full - lead);
  // If an editor draft reveals the face before peak, preserve the half-turn.
  const nearRest = Math.max(peak + .1, full);
  const settled = nearRest + settle;
  const copy = Math.max(landing,reveal+fade,peak+.75,1.65)+.16;
  return { landing, convergence, slowdown, full, nearRest, settled, copy, end: Math.max(copy+.52,settled+linger) };
}

// Integrate velocity in closed form so reverse seeks follow exactly the same arc.
// The integral of 1 - smoothstep(u) is u - u³ + u⁴/2.
export function momentum(t: number, restingRate: number) {
  const {peak,power,linger} = settings;
  const {slowdown,nearRest,settled} = timing();
  const rate = Math.PI*power/peak;
  if (t < peak) {
    const u = t/peak;
    return { spin: Math.PI*u**power, shutter: u**(power-1), velocity: rate*u**(power-1) };
  }
  const approach = restingRate * 1.2;
  const braking = nearRest - slowdown;
  const tail = Math.max(0, Math.min(1, (t-slowdown)/(braking+linger)));
  const easing = t >= nearRest;
  const from = easing ? approach : rate;
  const to = easing ? restingRate : approach;
  const duration = easing ? settled-nearRest : braking;
  const u = Math.max(0, Math.min(1, (t-(easing ? nearRest : slowdown))/duration));
  const spin = Math.PI + rate*(Math.min(t,slowdown)-peak)
    + (easing ? braking*(rate+approach)/2 : 0)
    + duration*(to*u+(from-to)*(u-u**3+.5*u**4))
    + restingRate*Math.max(0,t-settled);
  const velocity = to+(from-to)*(1-u*u*(3-2*u));
  return { spin, shutter: 1-tail*tail*(3-2*tail), velocity };
}

// In the editor both renderers sample one absolute clock, including on reverse seeks.
export let playhead = 0;
const listeners = new Set<() => void>();
export function seek(seconds: number) {
  playhead = Math.max(0,Math.min(timing().end,seconds));
  for (const draw of listeners) draw();
}
export function onSeek(draw: () => void) {
  if (editingFlight) listeners.add(draw);
  return () => { listeners.delete(draw); };
}
