# Orbit settings — tuned on the demo hero image (archived)

These are the orbit settings tuned live in the control panel (`?orbitPanel`) while the
**demo** `public/images/Hero-Cutout.png` was in place. They are currently pasted over
`DEFAULT_SETTINGS` in [`src/orbitControls.ts`](src/orbitControls.ts), and this file keeps a
copy so the values survive future edits.

## When the final hero image replaces the demo one

1. Swap the image (the path is the `heroImage` constant at the top of `src/App.tsx`).
2. Open the site with `?headDebug` and click the crown of the new head — this writes the
   new `headX` / `headY` percentages. The `headTilt` (the head's lean) must be re-measured
   too; the old `6.6°` belongs to the demo photo.
3. Paste the block below back over `DEFAULT_SETTINGS` in `src/orbitControls.ts` as the
   starting point, then put the freshly measured crown/tilt numbers in.
4. Open `?orbitPanel` and fine-tune the rings against the new photo. Press **Copy settings**
   and paste the new block over `DEFAULT_SETTINGS` again — and refresh this file so the
   archive stays current.

## The archived block (paste-ready)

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

## Notes on the values

- `headX: 49` / `headY: 26` / `headTilt: 0` were tuned for the **demo** cutout — re-measure
  all three on the final image (see steps above). The measured constants
  `MEASURED_CROWN` (`51.8%` / `6.8%`) and `MEASURED_LEAN_DEG` (`6.6°`) in
  `src/orbitControls.ts` are the record of the demo photo's original measurement.
- `perspective: 3` = the camera sits 3 photo widths away (gentler 3D than the old `1.8`).
- All three rings use `radiusPercent: 50` (half the photo's width) with strong tilts
  (`tiltX` 119–132, `tiltY` 15–45) — well outside the classic "planet ring" 45–80 range,
  giving a more dramatic, flatter sweep around the head.
- Speeds: blue 16°/s clockwise, amber −10.6°/s counter-clockwise, pink 7.1°/s clockwise.
