import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  resetOrbitSettings,
  setOrbitRing,
  setOrbitSettings,
  settingsToSource,
  useOrbitSettings,
  type OrbitSettings,
  type ResolvedOrbits,
} from '@/orbitControls';

/* ============================================================================
   THE ORBIT CONTROL PANEL (development / tuning only)
   ============================================================================

   PLAIN ENGLISH: open the site with ?orbitPanel in the URL (for example
   http://localhost:5173/?orbitPanel) and this panel appears along the LEFT edge
   of the screen. It is deliberately on the left: the hero portrait and its
   orbits sit on the right, so the panel never covers the thing you are tuning.
   Press "Hide" to fold it down to its title bar when you want a clean look.

   EVERY SLIDER GOES THE FULL RANGE. The tilt and axis sliders run the whole
   way round the circle (-360° to 360°), the crown can be pushed off the photo
   (-200% to 400%), and the ring radius goes to 400% of the photo's width.
   Dragging a slider is for feeling your way; for an exact value — or one
   outside the slider's travel — type it into the number box on the right of
   each row. The slider's thumb simply parks at the end while the typed value
   keeps working.

   ONE SAFETY NET: if you set the camera distance (perspective) smaller than the
   biggest ring, the ring would pass through the camera and the projection turns
   inside-out. The panel pulls the camera back just outside the widest ring and
   tells you it did. Everything else follows your sliders exactly.

   When you are happy, press "Copy settings" — you get the exact
   DEFAULT_SETTINGS block to paste back into src/orbitControls.ts. Nothing you
   do in here is saved by itself, so a refresh always returns to the values
   written in that file. "Reset" does the same thing without refreshing.

   STACKING: the panel is rendered through a portal straight into <body>. It
   used to live inside .hero-portrait (z-index 2), so .hero-copy (z-index 4)
   painted OVER it and the hero text swallowed the clicks. In <body> the panel
   sits in the root stacking context, and .ocp's z-index (1000, solid opaque
   background in index.css) keeps it on top of everything — side nav, hero
   text, orbits, all of it.

   The read-out at the top of the panel shows the measured width of the photo:
   that is the number every percentage in orbitControls.ts is calculated
   against (the ResizeObserver in App.tsx keeps it up to date).
   ========================================================================== */

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  hint?: string;
  onChange: (value: number) => void;
};

/**
 * The number box that sits at the end of every row. It accepts any finite value,
 * including ones the slider cannot reach, and it never eats a half-typed number
 * such as "1." or "-" while you are still typing.
 */
function NumberField({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [text, setText] = useState(String(value));

  // Follow the slider while dragging, but leave whatever is in the box alone when it
  // already means the same number (so "1." is not rewritten to "1" mid-keystroke).
  useEffect(() => {
    setText((previous) => (Number(previous) === value ? previous : String(value)));
  }, [value]);

  return (
    <input
      className="ocp-number"
      type="number"
      step="any"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        const parsed = Number(event.target.value);
        if (event.target.value.trim() !== '' && Number.isFinite(parsed)) onChange(parsed);
      }}
    />
  );
}

/** One labelled row: slider for feel, number box for exact (or out-of-range) values. */
function Slider({ label, value, min, max, step, unit = '', hint, onChange }: SliderProps) {
  return (
    <label className="ocp-row">
      <span className="ocp-label">
        {label}
        {hint && <em>{hint}</em>}
      </span>
      <input
        className="ocp-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="ocp-entry">
        <NumberField value={value} onChange={onChange} />
        {unit && <i>{unit}</i>}
      </span>
    </label>
  );
}

export function OrbitControlPanel({ orbits }: { orbits: ResolvedOrbits }) {
  const settings = useOrbitSettings();
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const source = settingsToSource(settings);

  const patch = (change: Partial<OrbitSettings>) => setOrbitSettings(change);

  /** Copy the ready-to-paste settings block; falls back to a manual selection. */
  const copySettings = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access can be blocked inside an iframe — selecting the text
      // below still lets you press Cmd/Ctrl + C.
      const selection = window.getSelection();
      const node = document.querySelector('.ocp-source');
      if (selection && node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
  };

  // Portal into <body>: the panel must live in the ROOT stacking context, on top of
  // everything (hero text included), with a solid opaque background. Rendering it
  // inside .hero-portrait trapped it under .hero-copy's higher z-index.
  return createPortal(
    <aside className={`ocp${collapsed ? ' is-collapsed' : ''}`} aria-label="Orbit control panel">
      <header className="ocp-head">
        <strong>Orbit control panel</strong>
        <button className="ocp-toggle" onClick={() => setCollapsed((value) => !value)} aria-expanded={!collapsed}>
          {collapsed ? 'Open' : 'Hide'}
        </button>
      </header>

      {!collapsed && (
        <>
          <p className="ocp-note">
            <code>?orbitPanel</code> · sliders run the full range — type into a number box for an exact value beyond one. Press{' '}
            <b>Copy settings</b> and paste the block over <code>DEFAULT_SETTINGS</code> in <code>src/orbitControls.ts</code>. Guide:{' '}
            <code>ORBIT-CUSTOMIZATION.md</code>.
          </p>

          <div className="ocp-section">
            <h4>Measured</h4>
            <ul className="ocp-readout">
              <li>
                Photo width <b>{orbits.photoWidth.toFixed(1)}px</b>
              </li>
              <li>
                Camera distance <b>{orbits.perspectivePx.toFixed(0)}px</b> ({settings.perspective} photo widths)
              </li>
              <li>
                Crown <b>{settings.headX}% / {settings.headY}%</b> of the photo
              </li>
              {orbits.rings.map((resolved) => (
                <li key={resolved.ring.name}>
                  {resolved.ring.name}: radius <b>{resolved.radiusPx.toFixed(0)}px</b> · dot{' '}
                  <b>{resolved.dotPx.toFixed(1)}px</b>
                </li>
              ))}
            </ul>
            {orbits.perspectiveClamped && (
              <p className="ocp-warn">
                Camera pulled back to {orbits.perspectivePx.toFixed(0)}px — at the {orbits.requestedPerspectivePx.toFixed(0)}px you asked
                for, a ring would pass through the camera. Shrink the widest ring to use a tighter camera.
              </p>
            )}
          </div>

          <div className="ocp-section">
            <h4>Head &amp; camera</h4>
            <Slider label="Crown X" hint="% of photo width" value={settings.headX} min={-200} max={400} step={0.1} unit="%" onChange={(headX) => patch({ headX })} />
            <Slider label="Crown Y" hint="% of photo height" value={settings.headY} min={-200} max={400} step={0.1} unit="%" onChange={(headY) => patch({ headY })} />
            <Slider label="Head tilt" hint="the measured 6.6° lean" value={settings.headTilt} min={-360} max={360} step={0.1} unit="°" onChange={(headTilt) => patch({ headTilt })} />
            <Slider label="Perspective" hint="camera distance in photo widths" value={settings.perspective} min={0.1} max={20} step={0.05} onChange={(perspective) => patch({ perspective })} />
            <Slider label="Scale" hint="all rings and dots at once" value={settings.scale} min={0.05} max={5} step={0.01} onChange={(scale) => patch({ scale })} />
          </div>

          {settings.rings.map((ring, index) => (
            <div className="ocp-section" key={ring.name}>
              <h4>
                <i style={{ background: ring.color }} /> {ring.name}
              </h4>
              <Slider label="Radius" hint="% of photo width" value={ring.radiusPercent} min={1} max={400} step={0.5} unit="%" onChange={(radiusPercent) => setOrbitRing(index, { radiusPercent })} />
              <Slider label="Dot size" hint="% of photo width" value={ring.dotPercent} min={0.1} max={50} step={0.1} unit="%" onChange={(dotPercent) => setOrbitRing(index, { dotPercent })} />
              <Slider label="Speed" hint="degrees per second" value={ring.speed} min={-720} max={720} step={0.1} unit="°/s" onChange={(speed) => setOrbitRing(index, { speed })} />
              <Slider label="Start angle" value={ring.startAngle} min={-360} max={720} step={1} unit="°" onChange={(startAngle) => setOrbitRing(index, { startAngle })} />
              <Slider label="Tilt X" hint="flattens the ring" value={ring.tiltX} min={-360} max={360} step={1} unit="°" onChange={(tiltX) => setOrbitRing(index, { tiltX })} />
              <Slider label="Tilt Y" hint="side tilt" value={ring.tiltY} min={-360} max={360} step={1} unit="°" onChange={(tiltY) => setOrbitRing(index, { tiltY })} />
            </div>
          ))}

          <div className="ocp-actions">
            <button onClick={copySettings}>{copied ? 'Copied ✓' : 'Copy settings'}</button>
            <button className="ocp-ghost" onClick={resetOrbitSettings}>
              Reset
            </button>
          </div>

          <pre className="ocp-source" onClick={copySettings}>
            {source}
          </pre>
        </>
      )}
    </aside>,
    document.body,
  );
}

export default OrbitControlPanel;
