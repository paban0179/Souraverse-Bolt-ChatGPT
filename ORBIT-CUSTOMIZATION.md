# Orbit customisation — the plain-English guide

The landing portrait uses one violet particle orbit. The particles revolve and part near a mouse or pen pointer. Reduced motion shows a still ring. Use `?orbitPanel` for live tuning and `?headDebug` to move the centre.

The notes below document the earlier three-ring version. Refer to `DEFAULT_SETTINGS` in `src/orbitControls.ts` for the current settings and `src/HeroPortrait.tsx` for the renderer.
This guide explains where every number comes from and how to change it **without breaking
the effect on other screens**.

Everything the rings do is decided in **one file**: [`src/orbitControls.ts`](src/orbitControls.ts).
The CSS and the React component only *read* those numbers — if you find yourself editing a
pixel value somewhere else to move a ring, stop and come back here.

---

## 1. The two measurements the whole effect is built on

Both were taken once from the cutout itself, `public/images/Hero-Cutout.png` (739 × 1179 px).

| What | Value | What it means |
| --- | --- | --- |
| **The crown** | `51.8%` across · `6.8%` down | Where the top of the head sits in the photo. This is the centre of the orbit system. |
| **The lean** | `6.6°` | How far the head is tilted sideways. Both orbit layers are spun by this much so the rings stay parallel to the head instead of looking pasted on. |

They are stored as `MEASURED_CROWN` and `MEASURED_LEAN_DEG` at the top of `src/orbitControls.ts`
and then copied into `DEFAULT_SETTINGS`. Use the copies — the two constants are just the record
of the original measurement.

**Why the crown, and not the middle of the face?** The rings read as a halo around the top of the
head. Anchoring to the measured crown keeps the rings on the skull at every screen size, and the
6.6° lean matches the head instead of fighting it.

**Re-measuring by hand.** Add `?headDebug` to the URL (e.g. `http://localhost:5173/?headDebug`) and
click the centre of the head. The click writes the new percentages into the live settings and the
rings jump there, with the current values shown in the read-out in the bottom-left corner. Copy them
from the panel (below) when you are happy.

---

## 2. Why nothing is a pixel value any more

A phone and a 4K monitor do not share a screen width, so hard-coded pixel radii can only ever be
right on one of them. Instead:

* `radiusPercent` and `dotPercent` are **percentages of the photo's width**.
* `perspective` is **how many photo widths away the camera is** (1.8 = 1.8 × the photo width).

A `ResizeObserver` in `src/App.tsx` watches the real rendered width of the cutout box. Whenever it
changes, `resolveOrbits()` in `src/orbitControls.ts` turns those percentages into the pixels the
renderer draws with. So the rings keep their proportions on a phone, on a laptop and on a 4K screen,
and a resize mid-animation re-lays them out instead of stretching them.

---

## 3. The knobs, one by one

### Whole system

| Setting | Default | What it does |
| --- | --- | --- |
| `headX` | `51.8` | Crown position across the photo, in % of the photo's **width**. |
| `headY` | `6.8` | Crown position down the photo, in % of the photo's **height**. |
| `headTilt` | `6.6` | Rotates the whole orbit system in degrees (the measured lean). |
| `perspective` | `1.8` | Camera distance in photo widths. **Smaller = stronger 3D** (rings get exaggerated and dots change size more as they travel), larger = flatter and more diagram-like. |
| `scale` | `1` | Master size switch for every ring *and* dot. `0.8` shrinks the whole system by 20%. |

### Per ring (`rings[]`)

| Setting | What it does |
| --- | --- |
| `name` | Label used by the control panel only. |
| `radiusPercent` | Ring radius, in % of the photo's width. `46` ≈ a ring that reaches from the crown past the ear; `20` hugs the top of the head. |
| `dotPercent` | Dot diameter, in % of the photo's width. Keep it between about `1` and `5` — anything bigger stops reading as a satellite. |
| `speed` | Dot travel speed in **degrees per second**. Positive = clockwise on screen, negative = anticlockwise. A full lap takes roughly `360 ÷ speed` seconds, so `16` is a 22-second lap. |
| `startAngle` | Where the dot sits at page load, in degrees (`0` = the right-hand edge of the ring). |
| `tiltX` | Tips the ring away from the viewer. `0` = a full circle facing the camera, `90` = a flat line, and past `90` the ring mirrors over. The defaults (`58`–`68`) give the planet-ring look. |
| `tiltY` | Tips the ring to the side — this is what makes the ellipse look hand-placed rather than centred. |
| `color` | The dot's colour. The ring line is fixed in CSS, because it is a single faint blue in both the back and front layers. |

**Change one value at a time.** Tweak `radiusPercent`, look, then `dotPercent`, look, then the tilts.
Two changes at once and you cannot tell which one did what.

---

## 4. Tuning live: the control panel

Add `?orbitPanel` to the URL — `http://localhost:5173/?orbitPanel`.

The panel appears along the **left edge** of the screen, just clear of the side navigation. It is on
the left on purpose: the portrait and its orbits are on the right, so the panel never covers the thing
you are tuning. Press **Hide** in its title bar to fold it down to a single strip when you want an
unobstructed look, and **Open** to bring it back.

It carries a control for every knob above, plus a read-out of the numbers measured at runtime: the
photo's real width in pixels, each ring's radius and dot size in pixels, and the derived camera
distance. It is development-only: without the query parameter it never renders.

**The sliders run the full range.** Tilt X and Tilt Y go all the way round (`-360°` to `360°` — past
90° the ring mirrors over, and both axes together with no tilt at all are handled: the ring simply
becomes a flat circle drawn in front of the head). Head tilt goes `-360°` to `360°`, the crown can be
pushed right off the photo (`-200%` to `400%` on both axes), ring radius goes to `400%` of the photo's
width and dot size to `50%`.

For an exact value — or one past the end of a slider — **type it into the number box** at the right of
the row. The slider's thumb parks at the end of its travel while the typed value keeps working, so the
sliders are a convenience, never a limit.

Workflow:

1. Drag a slider (or type a number) until the hero looks right.
2. Press **Copy settings** — you get a ready-to-paste block.
3. Open `src/orbitControls.ts` and replace the `DEFAULT_SETTINGS` object with the block.
4. Refresh without the query parameter and confirm.

Edits are **not** saved anywhere. A refresh always returns to whatever is written in
`src/orbitControls.ts`, and **Reset** does the same without refreshing.

The panel is rendered in a portal straight into `<body>` with a solid opaque background and a very
high `z-index`, so it always sits **on top of everything** — side nav, hero text, orbits. Where the
hero copy overlaps it, the panel wins and the sliders stay clickable.

The settings currently tuned on the demo hero image are archived in
[`ORBIT-SETTINGS-TUNED.md`](ORBIT-SETTINGS-TUNED.md) — when the final hero image replaces the demo
one, re-measure the crown and start from that archived block.

One safety net while you experiment: if the camera distance is set smaller than the widest ring, that
ring would pass through the camera and the projection would turn inside-out, so the panel pulls the
camera back to just outside the widest ring and shows a note saying it did. Nothing else is limited.

---

## 5. How the depth works (the part that makes dots disappear)

For every frame the renderer knows how far the dot is *toward the viewer*:

```
depth = y · sin(tiltX) − x · sin(tiltY) · cos(tiltX)
```

Positive depth means the dot is **in front of the head**, negative means **behind it**. Two things
follow from that single number:

* The dot is drawn by the front layer when `depth ≥ 0` and by the back layer when `depth < 0`, so it
  genuinely passes behind the cutout.
* Its scale is nudged between `0.48` and `0.94` by that depth, which is what sells the 3D.

Each ring is also cut in half along the line where `depth` is zero — that is the `halfRingClip()`
function. Because the cut is derived from the tilt values, **changing `tiltX` or `tiltY` automatically
moves both the ring's cut and the swap point of the dot**. There is no second place to update.

---

## 6. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Rings sit beside the head, not around it | `headX` / `headY` are from a different image crop. Re-measure with `?headDebug` and copy the values out. |
| The top of a ring is cut off by the page top | The ring is longer than the space above the crown. Lower `radiusPercent`, raise `headY`, or tilt the ring harder with a larger `tiltX` (a flatter ellipse takes less vertical room). |
| Rings look squashed and flat | `tiltX` is too close to `90`. Bring it back towards `55`–`70`. |
| Dots are huge on a phone | They should scale with the photo — check that the width read-out in the panel is following the window. If a dot is still wrong, `dotPercent` is too high. |
| Dots flicker as they pass the head | The tilt values of that ring are so small the cut line degenerates. Keep `tiltX` above ~`20`. |
| The effect feels too busy | Either raise `speed` a lot (fast, obviously decorative) or drop to two rings by deleting one entry from `rings[]` — nothing else needs to change. |
| The panel says the camera was pulled back | Your `perspective` is smaller than the widest ring's radius. Either raise `perspective`, or shrink `radiusPercent` / `scale` on that ring. |

---

## 7. Files this feature touches

| File | Role |
| --- | --- |
| `src/orbitControls.ts` | **The single source of truth.** Measurements, `DEFAULT_SETTINGS`, the maths, the live settings store. |
| `src/OrbitControlPanel.tsx` | The `?orbitPanel` UI. Sliders edit the live settings; *Copy settings* prints a paste-ready block. |
| `src/App.tsx` | Measures the photo (aspect ratio + `ResizeObserver` width), publishes `--head-x`, `--head-y`, `--head-tilt`, `--perspective`, and runs the animation loop. |
| `src/index.css` | Places the anchor, applies `--head-tilt` to both layers, and paints the ring lines. |
