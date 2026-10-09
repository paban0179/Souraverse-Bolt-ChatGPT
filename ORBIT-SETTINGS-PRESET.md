# Orbit settings preset — tuned look (kept for reference)

Captured from the `?orbitPanel` control panel on **2026-10-10**. Kept here for future
reference — **not applied to the site**: `src/orbitControls.ts` still ships the measured
defaults (crown `51.8% / 6.8%`, lean `6.6°`, perspective `1.8` photo widths).

## When the final hero image is in place

1. Swap `public/images/Hero-Cutout.png` for the final cutout (it is used by the hero and
   the about / philosophy sections).
2. Open `/?headDebug` and click the crown on the new image — `headX` / `headY` are
   percentages **of the image**, so they will move with a different crop.
3. Paste the block below over `DEFAULT_SETTINGS` in `src/orbitControls.ts` as the
   starting point, then fine-tune live with `/?orbitPanel`.
4. Press **Copy settings** in the panel, paste the fresh block over `DEFAULT_SETTINGS`,
   and refresh to confirm.

## The block

Paste it over the existing `DEFAULT_SETTINGS` in `src/orbitControls.ts`
(the `OrbitSettings` type is already imported there). The panel's **Copy settings**
button produces exactly this shape, so this file and the panel always agree.

```ts
export const DEFAULT_SETTINGS: OrbitSettings = {
  headX: 49,
  headY: 26,
  headTilt: 0,
  perspective: 3,
  scale: 1,
  rings: [
    { name: "Blue ring", radiusPercent: 50, dotPercent: 2, speed: 16, startAngle: 0, tiltX: 132, tiltY: 45, color: "#54a0ff" },
    { name: "Amber ring", radiusPercent: 50, dotPercent: 3, speed: -10.6, startAngle: 103, tiltX: 119, tiltY: 15, color: "#ffcf56" },
    { name: "Pink ring", radiusPercent: 50, dotPercent: 4.2, speed: 7.1, startAngle: 212, tiltX: 124, tiltY: 28, color: "#ff6b9a" },
  ],
};
```

## What is in it, in one line each

- `headX: 49 / headY: 26` — the orbit anchor sits lower and a touch left of the measured
  crown (`51.8 / 6.8`); `headTilt: 0` — the rings are **not** spun by the head's lean.
- `perspective: 3` — a wider camera than the shipped `1.8`, so the rings read flatter.
- All three rings share `radiusPercent: 50` and lean the same way (`tiltX` 119–132, past
  90°, so they mirror over; `tiltY` 15–45) — concentric, same plane family.
- Speeds `16 / -10.6 / 7.1` °/s with staggered start angles `0 / 103 / 212`.
