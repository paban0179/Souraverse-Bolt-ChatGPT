import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { controls, defaults, playhead, saveDraft, seek, settings, timing, type Control } from './transitionSettings';
import './transitionPanel.css';
import { orbitMotion } from './portraitFlight';

type Linked = 'velocity' | 'arrival' | 'slowdown';
function Field({ name, change }: { name: Control | Linked; change: (value: number) => void }) {
  const { landing,slowdown,full } = timing();
  const { peak,power } = settings;
  const linked = {
    velocity: ['Peak speed',30*power,360*power,.1,'°/s',180*power/peak],
    arrival: ['Camera arrival',peak+.87,peak+9.67,.01,'s',landing],
    slowdown: ['Slowdown starts',Math.max(peak,full-8),Math.max(peak,full-.1),.01,'s',slowdown],
  } as const;
  const [label,min,max,step,unit,value] = name === 'velocity' || name === 'arrival' || name === 'slowdown'
    ? linked[name] : [...controls[name],settings[name]] as const;
  const [draft,setDraft] = useState<string>();
  return <div className="shot-field">
    <label htmlFor={'shot-'+name}>{label}</label>
    <input id={'shot-'+name} type="range" min={min} max={max} step={step} value={value}
      onChange={e => change(e.target.valueAsNumber)} />
    <input aria-label={label+' value'} type="number" step="any" min={min} max={max}
      value={draft ?? Number(value.toFixed(2))} onChange={e => {
        setDraft(e.target.value);
        const n = e.target.valueAsNumber;
        if (Number.isFinite(n) && n >= min && n <= max) change(n);
      }} onBlur={e => {
        if (draft !== undefined && Number.isFinite(e.target.valueAsNumber)) change(Math.min(max,Math.max(min,e.target.valueAsNumber)));
        setDraft(undefined);
      }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    <span>{unit}</span>
  </div>;
}

export default function TransitionPanel() {
  const [playing,play] = useState(false);
  const [small,collapse] = useState(false);
  const [right,move] = useState(false);
  const [saved,setSaved] = useState(true);
  const [rate,setRate] = useState(1);
  const [,render] = useState(0);
  const {end,landing,convergence,slowdown,full,nearRest,settled} = timing();
  const motion = orbitMotion(playhead);
  function show(t: number) {
    seek(t);
    render(i => i+1);
  }
  function scrub(t: number) {
    play(false);
    show(t);
  }
  function update(patch: Partial<typeof settings>) {
    Object.assign(settings,patch);
    setSaved(saveDraft());
    show(playhead);
  }
  function field(name: Control | Linked) {
    return <Field key={name} name={name} change={value=>{
      if (name === 'velocity') update({peak:180*settings.power/value});
      else if (name === 'arrival') update({zoom:2.4/(value-settings.peak-.07)});
      else if (name === 'slowdown') update({lead:Math.max(.1,full-value)});
      else update({[name]:value});
    }}/>;
  }
  useEffect(() => {
    const pause = () => play(false);
    document.addEventListener('visibilitychange',pause);
    return () => document.removeEventListener('visibilitychange',pause);
  },[]);
  useEffect(() => {
    if (!playing) return;
    const from = playhead;
    const start = performance.now();
    let frame = 0;
    function tick(now: number) {
      show(from+Math.max(0,now-start)*rate/1000);
      if (playhead >= timing().end) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  },[playing,rate]);
  const toggle = () => {
    if (!playing && playhead >= end) show(0);
    play(!playing);
  };
  return createPortal(<aside className="shot-panel" aria-label="Transition controls" data-right={right}>
    <header><strong>Transition</strong>
      <button onClick={()=>move(!right)}>Move {right?'left':'right'}</button>
      <button aria-expanded={!small} onClick={()=>collapse(!small)}>{small?'Expand':'Minimize'}</button>
    </header>
    <div className="shot-transport">
      <button onClick={()=>scrub(0)}>Start</button>
      <button className="shot-play" onClick={toggle}>{playing?'Pause':playhead >= end?'Replay':'Play'}</button>
      <select aria-label="Playback speed" value={rate} onChange={e=>setRate(Number(e.target.value))}>
        {[.25,.5,1,1.5].map(v=><option key={v} value={v}>{v}×</option>)}
      </select>
      <output>{playhead.toFixed(2)} / {end.toFixed(2)} s</output>
    </div>
    <input className="shot-scrub" type="range" aria-label="Transition timeline" min="0" max={end} step=".01"
      value={playhead} onPointerDown={()=>play(false)} onChange={e=>scrub(e.target.valueAsNumber)} />
    <div className="shot-meter">
      <span>{playhead < settings.peak ? 'Accelerating' : playhead < slowdown ? 'Peak speed' : playhead < nearRest ? 'Decelerating' : playhead < settled ? 'Settling' : 'Cruising'}</span>
      <span>{(motion.spin*180/Math.PI).toFixed(1)}°</span>
      <span>{(motion.velocity*180/Math.PI).toFixed(1)}°/s</span>
    </div>
    {!small && <>
      <div className="shot-jumps">
        <button onClick={()=>scrub(settings.peak)}>Peak</button>
        <button onClick={()=>scrub(convergence)}>Merge</button>
        <button onClick={()=>scrub(landing)}>Arrival</button>
        <button onClick={()=>scrub(slowdown)}>Brake</button>
        <button onClick={()=>scrub(settled)}>Settled</button>
      </div>
      <div className="shot-jumps">
        <button onClick={()=>scrub(settings.reveal)}>Portrait</button>
        <button onClick={()=>scrub(full)}>Full</button>
        <button onClick={()=>scrub(Math.max(0,playhead-.05))}>−0.05 s</button>
        <button onClick={()=>scrub(playhead+.05)}>+0.05 s</button>
        <button onClick={()=>scrub(end)}>End</button>
      </div>
      <section>
        <h3>Momentum</h3>
        {field('lead')}{field('slowdown')}{field('settle')}{field('linger')}
        <p>{nearRest > full ? 'Move the full reveal at least 0.1 s past peak to allow braking.' : 'Brake to 120% at full reveal, then ease to 100%.'}</p>
        <h3>Pullback</h3>
        {field('merge')}{field('zoom')}{field('arrival')}
        <p>Convergence sets where the particles form the portrait orbit during the pullback.</p>
        <h3>Acceleration · 180°</h3>
        {field('peak')}{field('velocity')}{field('power')}{field('length')}
        <p>Peak speed and time are linked to preserve the half-turn.</p>
        <h3>Portrait</h3>
        {field('reveal')}{field('fade')}
      </section>
      <footer><span>{saved?'Local draft':'In memory only'}</span>
        <button onClick={()=>{play(false);update(defaults);}}>Reset values</button>
        <a href="./#opening">Exit</a>
      </footer>
    </>}
  </aside>,document.body);
}
