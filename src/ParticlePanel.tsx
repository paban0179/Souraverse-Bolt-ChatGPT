import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { camera, colors, defaults, flatPreview, minimum, particles, ranges, subscribeParticles, updateParticles, type Scene, type Slider } from './particleSettings';
import './particlePanel.css';

export default function ParticlePanel() {
  const [scene, setScene] = useState<Scene>('opening');
  const [open, setOpen] = useState(true);
  const [right, setRight] = useState(false);
  const [saved, setSaved] = useState(true);
  const settings = useSyncExternalStore(subscribeParticles, () => particles[scene]);
  useEffect(() => {
    const sync = () => setScene((document.getElementById('top')?.getBoundingClientRect().top ?? 0) < innerHeight / 2 ? 'portrait' : 'opening');
    sync();
    window.addEventListener('scroll', sync);
    return () => window.removeEventListener('scroll', sync);
  }, []);
  function jump(next: Scene) {
    document.getElementById(next === 'opening' ? 'opening' : 'top')?.scrollIntoView({ behavior: 'instant' });
    setScene(next);
  }
  function sliders(...keys: Slider[]) {
    return keys.map(key => <label key={key}>
      {ranges[key][0]}
      <input type="range" aria-label={ranges[key][0]} min={minimum[key] ?? 0} max={ranges[key][1]} value={settings[key]}
        onChange={e => setSaved(updateParticles(scene, { ...settings, [key]: e.target.valueAsNumber }))} />
      <span>{settings[key]}{key === 'angle' ? '°' : '%'}</span>
    </label>);
  }
  return createPortal(<aside className="particle-panel" data-right={right} aria-label="Particle controls">
    <header>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>Particles {open ? '−' : '+'}</button>
      {open && <button onClick={() => setRight(!right)}>Move {right ? 'left' : 'right'}</button>}
    </header>
    {open && <>
      <div className="particle-switch">
        <button aria-pressed={scene === 'opening'} onClick={() => jump('opening')}>Opening flow</button>
        <button aria-pressed={scene === 'portrait'} onClick={() => jump('portrait')}>Portrait orbit</button>
      </div>
      <div className="particle-scroll" key={scene}>
        {scene === 'opening' && <>
          <h3>Perspective</h3>
          <a href="?torus">Open 3D wireframe</a>
          <a style={{display:'block'}} href={flatPreview ? '?particles' : '?particles&flat'}>{flatPreview ? 'Return to torus' : 'Compare flat study'}</a>
          {flatPreview && sliders('angle', 'depth', 'curve', 'vanishX', 'vanishY')}
          <h3>Cloud shape</h3>
          {flatPreview && sliders('gap')}
          {sliders('fill', 'thickness')}
          <button onClick={() => setSaved(updateParticles(scene, { ...settings, ...camera }))}>Reset perspective and cloud</button>
          <h3>Particles</h3>
        </>}
        {sliders('size', 'density', 'speed', 'dispersion', 'reach')}
        <h3>Reflected light</h3>
        <div className="particle-colors">{(Object.keys(colors) as (keyof typeof colors)[]).map(key =>
          <label key={key}><input type="color" value={settings[key]} title={settings[key]}
            onChange={e => setSaved(updateParticles(scene, { ...settings, [key]: e.target.value }))} />{colors[key]}</label>)}</div>
        {sliders('tint', 'exposure', 'shimmer')}
        <h3>Hover pulse</h3>
        {matchMedia('(prefers-reduced-motion: reduce)').matches && <p>Reduced motion pauses movement and hover.</p>}
        {sliders('pulse', 'travel', 'width')}
      </div>
      <footer><span>{saved ? 'Local draft' : 'Session only'}</span>
        <button onClick={() => setSaved(updateParticles(scene, defaults[scene]))}>Reset this scene</button>
      </footer>
    </>}
  </aside>, document.body);
}
