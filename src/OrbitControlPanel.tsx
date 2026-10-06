import { useState } from 'react';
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
   http://localhost:5173/?orbitPanel) and this panel appears in the top-right
   corner. Every slider edits the live settings from src/orbitControls.ts, so
   you see the change on the page immediately.

   When you are happy, press "Copy settings" — you get the exact
   DEFAULT_SETTINGS block to paste back into src/orbitControls.ts. Nothing you
   do in here is saved by itself, so a refresh always returns to the values
   written in that file. "Reset" does the same thing without refreshing.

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

/** One labelled slider row. */
function Slider({ label, value, min, max, step, unit = '', hint, onChange }: SliderProps) {
  return (
    <label className="ocp-row">
      <span className="ocp-label">
        {label}
        {hint && <em>{hint}</em>}
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <output className="ocp-value">
        {value}
        {unit}
      </output>
    </label>
  );
}

export function OrbitControlPanel({ orbits }: { orbits: ResolvedOrbits }) {
  const settings = useOrbitSettings();
  const [copied, setCopied] = useState(false);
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

  return (
    <aside className="ocp" aria-label="Orbit control panel">
      <header className="ocp-head">
        <strong>Orbit control panel</strong>
        <span>?orbitPanel</span>
      </header>

      <p className="ocp-note">
        Every slider is live. Press <b>Copy settings</b> and paste the block over <code>DEFAULT_SETTINGS</code> in{' '}
        <code>src/orbitControls.ts</code> to keep it. Guide: <code>ORBIT-CUSTOMIZATION.md</code>.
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
      </div>

      <div className="ocp-section">
        <h4>Head &amp; camera</h4>
        <Slider label="Crown X" hint="% of photo width" value={settings.headX} min={0} max={100} step={0.1} unit="%" onChange={(headX) => patch({ headX })} />
        <Slider label="Crown Y" hint="% of photo height" value={settings.headY} min={0} max={100} step={0.1} unit="%" onChange={(headY) => patch({ headY })} />
        <Slider label="Head tilt" hint="the measured 6.6° lean" value={settings.headTilt} min={-30} max={30} step={0.1} unit="°" onChange={(headTilt) => patch({ headTilt })} />
        <Slider label="Perspective" hint="camera distance in photo widths" value={settings.perspective} min={0.4} max={5} step={0.05} onChange={(perspective) => patch({ perspective })} />
        <Slider label="Scale" hint="all rings and dots at once" value={settings.scale} min={0.3} max={2} step={0.01} onChange={(scale) => patch({ scale })} />
      </div>

      {settings.rings.map((ring, index) => (
        <div className="ocp-section" key={ring.name}>
          <h4>
            <i style={{ background: ring.color }} /> {ring.name}
          </h4>
          <Slider label="Radius" hint="% of photo width" value={ring.radiusPercent} min={4} max={90} step={0.5} unit="%" onChange={(radiusPercent) => setOrbitRing(index, { radiusPercent })} />
          <Slider label="Dot size" hint="% of photo width" value={ring.dotPercent} min={0.4} max={10} step={0.1} unit="%" onChange={(dotPercent) => setOrbitRing(index, { dotPercent })} />
          <Slider label="Speed" hint="degrees per second" value={ring.speed} min={-40} max={40} step={0.1} unit="°/s" onChange={(speed) => setOrbitRing(index, { speed })} />
          <Slider label="Start angle" value={ring.startAngle} min={0} max={360} step={1} unit="°" onChange={(startAngle) => setOrbitRing(index, { startAngle })} />
          <Slider label="Tilt X" hint="flattens the ring" value={ring.tiltX} min={0} max={89} step={1} unit="°" onChange={(tiltX) => setOrbitRing(index, { tiltX })} />
          <Slider label="Tilt Y" hint="side tilt" value={ring.tiltY} min={-45} max={45} step={1} unit="°" onChange={(tiltY) => setOrbitRing(index, { tiltY })} />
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
    </aside>
  );
}
export default OrbitControlPanel;
