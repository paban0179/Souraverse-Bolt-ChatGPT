import { useSyncExternalStore } from 'react';
import { defaults as particleDefaults } from './particleSettings';

// The hero renderer and development panel share these settings.
// Position is relative to the cutout and sizes are percentages of its width.
// Use ?orbitPanel to tune and ?headDebug to pick the orbit centre.

/** One ring around the head. All the sizes are percentages of the photo width. */
export type OrbitRing = {
  /** Only used as a label in the control panel. */
  name: string;
  /** Ring radius, as a % of the photo's width. */
  radiusPercent: number;
  /** Nominal particle diameter, as a % of the photo's width. */
  dotPercent: number;
  /** Particle travel speed in degrees per second (negative spins the other way). */
  speed: number;
  /** Initial rotation of the particles on the ring, in degrees (0 = right-hand side). */
  startAngle: number;
  /** Ring tip away from the viewer, in degrees (larger = flatter ellipse). */
  tiltX: number;
  /** Ring tip towards the viewer's left/right, in degrees. */
  tiltY: number;
  /** Main particle colour. */
  color: string;
};

/** Everything the orbit system needs to draw itself. */
export type OrbitSettings = {
  /** Crown position across the photo, in % of the photo's WIDTH. */
  headX: number;
  /** Crown position down the photo, in % of the photo's HEIGHT. */
  headY: number;
  /** Rotation of the whole orbit system, in degrees (the head's measured lean). */
  headTilt: number;
  /** Camera distance, measured in photo widths. */
  perspective: number;
  /** Master size switch for every ring and dot (1 = the numbers above). */
  scale: number;
  rings: OrbitRing[];
};

/* ---------------------------------------------------------------------------
   The measurements. Taken once from public/images/Hero-Cutout.png (739 x 1179).
   You should not need to touch these — change DEFAULT_SETTINGS instead.
   ------------------------------------------------------------------------ */

/** Top of the head, as a percentage of the cutout (x = % of width, y = % of height). */
export const MEASURED_CROWN = { x: 51.8, y: 6.8 } as const;

/** How far the head leans, in degrees. The orbit system is rotated by this much. */
export const MEASURED_LEAN_DEG = 6.6;

/* ---------------------------------------------------------------------------
   THE SETTINGS — this is the block you edit (or paste over from the panel).
   ------------------------------------------------------------------------ */

// Tuned for the granular orbit around the hero cutout.
export const DEFAULT_SETTINGS: OrbitSettings = {
  headX: 51.5,
  headY: 12.7,
  headTilt: 20,
  perspective: 4.2,
  scale: 1,
  rings: [
    { name: 'Blue orbit', radiusPercent: 46, dotPercent: 0.31, speed: -6.5, startAngle: 0, tiltX: -76, tiltY: 0, color: particleDefaults.portrait.base },
  ],
};

/* ===========================================================================
   BELOW THIS LINE IS MACHINERY — you normally do not need to change anything.
   ========================================================================= */

export const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Freezes the defaults so the panel can never mutate them by accident. */
const cloneSettings = (settings: OrbitSettings): OrbitSettings => ({
  ...settings,
  rings: settings.rings.map((ring) => ({ ...ring })),
});

/** One ring with every percentage already turned into CSS pixels. */
export type ResolvedOrbit = {
  ring: OrbitRing;
  /** Ring radius in CSS pixels. */
  radiusPx: number;
  /** Nominal particle diameter in CSS pixels. */
  dotPx: number;
};

export type ResolvedOrbits = {
  /** The measured width of the photo in CSS pixels (0 before the first measurement). */
  photoWidth: number;
  /** Camera distance in CSS pixels actually applied (see perspectiveClamped). */
  perspectivePx: number;
  /** Camera distance the sliders asked for, before the guard below. */
  requestedPerspectivePx: number;
  /** True when a ring was so big that the camera had to be pulled back (see resolveOrbits). */
  perspectiveClamped: boolean;
  /** The sizes the renderer should use right now (empty until the photo is measured). */
  rings: ResolvedOrbit[];
};

/**
 * Turns the percentages in `settings` into the pixels the renderer draws with.
 * `photoWidth` comes from the ResizeObserver in HeroPortrait.tsx — it is the real,
 * rendered width of the hero cutout, so a resize (or a phone rotation) simply
 * produces new numbers here and everything stays in proportion.
 */
export const resolveOrbits = (settings: OrbitSettings, photoWidth: number): ResolvedOrbits => {
  const scale = photoWidth * settings.scale;
  // Rounded to two decimals so the values written into the DOM (inline styles and
  // CSS variables) stay tidy — 973.8px instead of 973.8000000000001px.
  const px = (value: number) => Math.round(value * 100) / 100;
  const requestedPerspectivePx = px(photoWidth * settings.perspective);
  // SAFETY NET for the full-range sliders: The renderer divides by (perspective - depth), so if a
  // ring could reach level with the camera the projection flips inside-out and the dots
  // fly off screen. Pulling the camera back to just outside the widest ring keeps every
  // setting usable; the panel says so when it happens.
  const widestRadiusPx = settings.rings.reduce((widest, ring) => Math.max(widest, (ring.radiusPercent / 100) * scale), 0);
  const perspectivePx = px(Math.max(requestedPerspectivePx, widestRadiusPx * 1.02));
  return {
    photoWidth,
    perspectivePx,
    requestedPerspectivePx,
    perspectiveClamped: perspectivePx > requestedPerspectivePx + 0.01,
    rings: photoWidth
      ? settings.rings.map((ring) => {
          const radiusPx = px((ring.radiusPercent / 100) * scale);
          return {
            ring,
            radiusPx,
            dotPx: px((ring.dotPercent / 100) * scale),
          };
        })
      : [],
  };
};

/* ---------------------------------------------------------------------------
   Showing the tuning panel. Add ?orbitPanel to the URL (the short ?orbitDebug
   works too) and OrbitControlPanel renders itself along the LEFT edge of the
   screen (it clears the side navigation) so it never covers the hero orbits.
   ------------------------------------------------------------------------ */

export const showOrbitPanel =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).has('orbitPanel') ||
    new URLSearchParams(window.location.search).has('orbitDebug'));

/* ---------------------------------------------------------------------------
   Live settings store — lets the ?orbitPanel UI edit the numbers above while
   the page is running. Plain React, no extra dependencies.
   ------------------------------------------------------------------------ */

let currentSettings: OrbitSettings = cloneSettings(DEFAULT_SETTINGS);
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

/** The settings the page is drawing with right now. */
export const getOrbitSettings = () => currentSettings;

/** Merge a change into the live settings (used by the panel and the head picker). */
export const setOrbitSettings = (patch: Partial<OrbitSettings>) => {
  currentSettings = cloneSettings({ ...currentSettings, ...patch });
  notify();
};

/** Change one ring while preserving the other settings. */
export const setOrbitRing = (index: number, patch: Partial<OrbitRing>) => {
  currentSettings = {
    ...currentSettings,
    rings: currentSettings.rings.map((ring, i) => (i === index ? { ...ring, ...patch } : ring)),
  };
  notify();
};

/** Throw away every edit and go back to DEFAULT_SETTINGS. */
export const resetOrbitSettings = () => {
  currentSettings = cloneSettings(DEFAULT_SETTINGS);
  notify();
};

export const subscribeOrbitSettings = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** React hook — re-renders the hero whenever a setting changes. */
export const useOrbitSettings = () => useSyncExternalStore(subscribeOrbitSettings, getOrbitSettings, getOrbitSettings);

/* ---------------------------------------------------------------------------
   The panel's "Copy settings" button: prints the current values as a ready-to-
   paste DEFAULT_SETTINGS block, so what you tuned live is what ships.
   ------------------------------------------------------------------------ */

const round = (value: number, digits = 2) => Number(value.toFixed(digits));

export const settingsToSource = (settings: OrbitSettings): string => {
  const rings = settings.rings
    .map(
      (ring) =>
        `    { name: ${JSON.stringify(ring.name)}, radiusPercent: ${round(ring.radiusPercent, 3)}, dotPercent: ${round(
          ring.dotPercent,
          3,
        )}, speed: ${round(ring.speed, 3)}, startAngle: ${round(ring.startAngle, 2)}, tiltX: ${round(
          ring.tiltX,
          2,
        )}, tiltY: ${round(ring.tiltY, 2)}, color: ${JSON.stringify(ring.color)} },`,
    )
    .join('\n');
  return `export const DEFAULT_SETTINGS: OrbitSettings = {
  headX: ${round(settings.headX, 2)},
  headY: ${round(settings.headY, 2)},
  headTilt: ${round(settings.headTilt, 2)},
  perspective: ${round(settings.perspective, 3)},
  scale: ${round(settings.scale, 3)},
  rings: [
${rings}
  ],
};`;
};
