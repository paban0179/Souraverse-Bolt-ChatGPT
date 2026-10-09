import { useSyncExternalStore } from 'react';

/* ============================================================================
   ORBIT CONTROL PANEL — the ONE place that decides how the hero orbits behave.
   ============================================================================

   ---------------------------------------------------------------------------
   PLAIN-ENGLISH GUIDE (read this before changing a number)
   ---------------------------------------------------------------------------

   WHAT YOU SEE ON THE PAGE
     Three tilted rings circle the hero portrait. Each ring carries one coloured
     dot ("satellite"). A ring is cut in half where it passes behind the head:
     the far half is painted behind the cutout, the near half in front of it, so
     the dot really disappears behind the head and comes back out.

   THE TWO NUMBERS THAT WERE MEASURED FROM THE PHOTO
     1. THE CROWN — where the rings are centred. The cutout is 739 x 1179 px.
        Measuring the top of the silhouette puts the crown of the head at
        x = 51.8% of the photo's WIDTH and y = 6.8% of the photo's HEIGHT.
        Every ring hangs off that single point (see DEFAULT_SETTINGS below).
     2. THE LEAN — how much the head is tilted. The head leans 6.6 degrees to
        the side, so the whole orbit system is rotated by the same 6.6 degrees
        (`--head-tilt` in the CSS) and the rings stay parallel to the head
        instead of looking pasted on.

   WHY EVERYTHING IS A PERCENTAGE
     Ring sizes and dot sizes are written as a % of the PHOTO'S WIDTH, and the
     perspective is written as "how many photo widths away the camera is".
     A ResizeObserver in App.tsx measures the real rendered width of the photo
     in CSS pixels and calls resolveOrbits() below, which turns these
     percentages into pixels. That is why the rings keep their proportions on
     every screen, phone included — nothing here is a hard-coded pixel value.

   HOW TO CHANGE SOMETHING
     * Quick + visual: open the site with ?orbitPanel in the URL. The panel on
       the left edge edits these same settings live and copies the result out.
     * Permanent: edit DEFAULT_SETTINGS below (or press "Copy settings" in the
       panel and paste the block over DEFAULT_SETTINGS).
     * Re-measuring the crown by hand: open the site with ?headDebug and click
       the middle of the head; the readout shows the two percentages.
     * A fuller walk-through lives in ORBIT-CUSTOMIZATION.md at the repo root.

   Units used by the settings
     headX / headY ....... position of the crown, in % of the photo (% of width
                          for X, % of height for Y — same as CSS left/top).
     headTilt ............ rotation of the whole orbit system, in degrees.
     perspective ......... camera distance, in photo widths (1.8 = the camera
                          sits 1.8 photo widths away — smaller = stronger 3D).
     scale ............... master size switch, 1 = the sizes written below.
     radiusPercent ....... ring radius, % of the photo's width.
     dotPercent .......... dot diameter, % of the photo's width.
     speed ............... travel speed of the dot, in degrees per second.
                           Positive = clockwise on screen, negative = the other way.
     startAngle .......... where the dot starts, in degrees (0 = right side).
     tiltX / tiltY ....... how the ring is tipped over, in degrees. X = away
                           from the viewer (bigger X = flatter ring), Y = the
                           side tilt. Keep tiltX between 45 and 80 for the
                           "planet rings" look; 90 would be a flat line, 0 a
                           full circle straight at the camera.
     color ............... the dot's colour (the CSS lightens the ring line).

   IMPORTANT: one ring at a time. Change radiusPercent, then dotPercent, then
   tiltX/tiltY. Changing several at once makes it hard to see what moved.
   ========================================================================== */

/** One ring around the head. All the sizes are percentages of the photo width. */
export type OrbitRing = {
  /** Only used as a label in the control panel. */
  name: string;
  /** Ring radius, as a % of the photo's width. */
  radiusPercent: number;
  /** Satellite dot diameter, as a % of the photo's width. */
  dotPercent: number;
  /** Dot travel speed in degrees per second (negative spins the other way). */
  speed: number;
  /** Where the dot starts on the ring, in degrees (0 = right-hand side). */
  startAngle: number;
  /** Ring tip away from the viewer, in degrees (larger = flatter ellipse). */
  tiltX: number;
  /** Ring tip towards the viewer's left/right, in degrees. */
  tiltY: number;
  /** Dot colour. */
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

// TUNED IN THE PANEL (?orbitPanel) on the DEMO Hero-Cutout.png. The crown below
// (49% / 26%) and the 0° tilt belong to that photo — they are NOT the measured
// values in MEASURED_CROWN / MEASURED_LEAN_DEG above. When the final hero image
// replaces the demo one: re-measure the crown with ?headDebug, then start from
// the archived block in ORBIT-SETTINGS-TUNED.md (repo root) and re-tune. The
// ring radii, tilts, speeds and colours below are the starting point to keep.
export const DEFAULT_SETTINGS: OrbitSettings = {
  headX: 49,
  headY: 26,
  headTilt: 0,
  perspective: 3,
  scale: 1,
  rings: [
    // radiusPercent / dotPercent are read against the photo's width, so these
    // three rings keep their proportions from a phone up to a 4K screen.
    { name: 'Blue ring', radiusPercent: 50, dotPercent: 2, speed: 16, startAngle: 0, tiltX: 132, tiltY: 45, color: '#54a0ff' },
    { name: 'Amber ring', radiusPercent: 50, dotPercent: 3, speed: -10.6, startAngle: 103, tiltX: 119, tiltY: 15, color: '#ffcf56' },
    { name: 'Pink ring', radiusPercent: 50, dotPercent: 4.2, speed: 7.1, startAngle: 212, tiltX: 124, tiltY: 28, color: '#ff6b9a' },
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

/**
 * How far a point on the ring (x, y = offset from the ring centre, measured on
 * the ring itself) sits toward the viewer. Positive = in front of the head,
 * negative = behind it. Matches the CSS transform order
 * `rotateX(tiltX) rotateY(tiltY)` used on the ring plane.
 */
export const orbitDepth = (x: number, y: number, tiltX: number, tiltY: number) => {
  const tx = toRadians(tiltX);
  const ty = toRadians(tiltY);
  return y * Math.sin(tx) - x * Math.sin(ty) * Math.cos(tx);
};

/**
 * Cuts a ring in half along the line where its depth is zero, so the far half
 * can be drawn behind the head and the near half in front of it.
 * `radiusPx` is the ring's radius in CSS pixels (from resolveOrbits below).
 */
export const halfRingClip = (tiltX: number, tiltY: number, radiusPx: number, side: 'back' | 'front') => {
  const tx = toRadians(tiltX);
  const ty = toRadians(tiltY);
  const lineX = Math.sin(tx);
  const lineY = Math.sin(ty) * Math.cos(tx);
  const length = Math.hypot(lineX, lineY);
  // No tilt at all (0°, or a full 180° on both axes): the ring faces the camera as a
  // plain circle, so there is no front/back split to cut along. The whole ring is drawn
  // in the front layer and the back layer draws nothing — otherwise the clip polygon
  // would collapse to a single point and the ring would vanish.
  if (length < 1e-6) return side === 'front' ? 'none' : 'polygon(0px 0px, 0px 0px, 0px 0px)';
  const ux = lineX / length;
  const uy = lineY / length;
  const sign = side === 'front' ? 1 : -1;
  const nx = -uy * sign;
  const ny = ux * sign;
  const reach = radiusPx * 2 + 4;
  const points = [
    [radiusPx + ux * reach, radiusPx + uy * reach],
    [radiusPx - ux * reach, radiusPx - uy * reach],
    [radiusPx - ux * reach + nx * reach, radiusPx - uy * reach + ny * reach],
    [radiusPx + ux * reach + nx * reach, radiusPx + uy * reach + ny * reach],
  ];
  return `polygon(${points.map(([px, py]) => `${px.toFixed(1)}px ${py.toFixed(1)}px`).join(', ')})`;
};

/** One ring with every percentage already turned into CSS pixels. */
export type ResolvedOrbit = {
  ring: OrbitRing;
  /** Ring radius in CSS pixels. */
  radiusPx: number;
  /** Dot diameter in CSS pixels. */
  dotPx: number;
  /** Diameter of the 2D ring plane in CSS pixels (radius x 2). */
  spanPx: number;
  /** Overflow-safe clip paths for the half of the ring drawn behind/in front of the head. */
  backClip: string;
  frontClip: string;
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
 * `photoWidth` comes from the ResizeObserver in App.tsx — it is the real,
 * rendered width of the hero cutout, so a resize (or a phone rotation) simply
 * produces new numbers here and everything stays in proportion.
 */
export const resolveOrbits = (settings: OrbitSettings, photoWidth: number): ResolvedOrbits => {
  const scale = photoWidth * settings.scale;
  // Rounded to two decimals so the values written into the DOM (inline styles and
  // CSS variables) stay tidy — 973.8px instead of 973.8000000000001px.
  const px = (value: number) => Math.round(value * 100) / 100;
  const requestedPerspectivePx = px(photoWidth * settings.perspective);
  // SAFETY NET for the full-range sliders: CSS divides by (perspective - depth), so if a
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
            spanPx: radiusPx * 2,
            backClip: halfRingClip(ring.tiltX, ring.tiltY, radiusPx, 'back'),
            frontClip: halfRingClip(ring.tiltX, ring.tiltY, radiusPx, 'front'),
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

/** Change one ring only — keeps the other two exactly as they are. */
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
