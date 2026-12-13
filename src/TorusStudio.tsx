import { useEffect, useRef, useState } from 'react';
import { createPreview, shape, camera as startCamera, tubePose } from './torus';
import './torus.css';

const initial = { shape, camera: startCamera, grid: 85 };
const key = 'souraverse.torus.flow.v2';
function loadDraft(): typeof initial {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? initial; }
  catch { return initial; }
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const wrap = (v: number) => ((v + 180) % 360 + 360) % 360 - 180;
const rad = Math.PI / 180;
const rotate = (x: number, y: number, degrees: number) => {
  const a = degrees * rad;
  return [x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)];
};

// Keep the object's projected centre fixed even after the camera has panned.
function orbit(d: typeof initial, dx: number, dy: number) {
  const { camera: c, shape: m } = d;
  const yaw = wrap(c.yaw + dx), pitch = wrap(c.pitch + dy);
  let x = c.x-m.x, y = c.y-m.y, z = c.z-m.z;
  [x,z] = rotate(x,z,-c.yaw);
  [y,z] = rotate(y,z,c.pitch-pitch);
  [x,z] = rotate(x,z,yaw);
  return { ...d, camera: { ...c, yaw, pitch, x:clamp(m.x+x,-300,300), y:clamp(m.y+y,-300,300), z:clamp(m.z+z,-300,300) } };
}

function frame(d: typeof initial, axis = '', reverse = false) {
  const { shape: m, camera: c } = d;
  const yaw = axis === 'X' ? (reverse ? 90 : -90) : axis === 'Z' && reverse ? 180 : axis ? 0 : c.yaw;
  const pitch = axis === 'Y' ? (reverse ? -90 : 90) : axis ? 0 : c.pitch;
  const distance = (m.radius + m.tube) * 1.12 / Math.sin(c.fov * rad / 2);
  const [y, depth] = rotate(0, distance, -pitch);
  const [x,z] = rotate(0, depth, yaw);
  return { ...d, camera: { ...c, yaw, pitch, roll:axis ? 0 : c.roll, x:m.x+x, y:m.y+y, z:m.z+z } };
}

function NumericControl({label,value,min,max,change,step,suffix}: {
  label:string; value:number; min:number; max:number; change:(v:number)=>void; step:number; suffix:string;
}) {
  const [text, edit] = useState<string | null>(null);
  const original = useRef(value);
  const cancel = useRef(false);
  const shown = Number(value.toFixed(4));
  const extent = max === 300 ? Math.max(40,Math.ceil(Math.abs(value)/40)*40) : max;
  return <div className="torus-row">
    <span>{label}</span>
    <input type="range" aria-label={label} min={max === 300 ? -extent : min} max={extent} step="any" value={value}
      onChange={e => change(Number(e.target.valueAsNumber.toFixed(4)))}/>
    <div className="torus-number">
      <input aria-label={label+' value'} type="number" min={min} max={max} step="any" value={text ?? shown}
        onFocus={e => { original.current = value; cancel.current = false; e.target.select(); }}
        onChange={e => {
          edit(e.target.value);
          const v = e.target.valueAsNumber;
          if (v >= min && v <= max) change(v);
        }}
        onKeyDown={e => {
          if (e.key === 'Escape' || e.key === 'Enter') {
            cancel.current = e.key === 'Escape';
            e.currentTarget.blur();
          }
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const delta = step * (e.shiftKey ? .1 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
            const next = clamp(Number((value+delta).toFixed(5)), min, max);
            edit(String(next));
            change(next);
          }
        }}
        onBlur={e => {
          const v = e.target.valueAsNumber;
          if (text !== null) change(cancel.current || !Number.isFinite(v) ? original.current : clamp(v,min,max));
          edit(null);
        }}/>
      <small>{suffix}</small>
    </div>
  </div>;
}

export default function TorusStudio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createPreview>>(null);
  const [draft, set] = useState(loadDraft);
  const [open, toggle] = useState(false);
  const [wire, setWire] = useState(false);
  const time = useRef(0);
  const [saved, save] = useState(true);
  const [failed, fail] = useState(false);
  const { shape: model, camera, grid } = draft;
  const drag = useRef<{x: number; y: number; mode: 'pan' | 'orbit' | 'zoom' | 'look'}>();
  useEffect(() => {
    const shortcuts = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey) return;
      const axis = ({ Numpad1:'Z', Numpad3:'X', Numpad7:'Y', NumpadDecimal:'', Home:'' } as Record<string,string>)[e.code];
      if (axis === undefined) return;
      e.preventDefault();
      set(d => frame(d,axis,e.ctrlKey));
    };
    window.addEventListener('keydown',shortcuts);
    return () => window.removeEventListener('keydown',shortcuts);
  }, []);
  useEffect(() => {
    const el = canvas.current!;
    const init = () => { renderer.current = createPreview(el); fail(!renderer.current); };
    init();
    el.addEventListener('webglcontextrestored', init);
    return () => { el.removeEventListener('webglcontextrestored', init); renderer.current?.dispose(); };
  }, []);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(draft)); save(true); }
    catch { save(false); }
    const el = canvas.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frameId = 0, last = 0;
    const paint = () => renderer.current?.draw(model, camera, wire ? grid : 0, time.current);
    const tick = (now: number) => {
      if (last) time.current += Math.min(0.08,(now-last)/1000);
      last = now;
      paint();
      frameId = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frameId);
      last = 0;
      paint();
      if (!document.hidden && !reduced.matches && renderer.current) frameId = requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    el.addEventListener('webglcontextrestored', sync);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      el.removeEventListener('webglcontextrestored', sync);
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
    };
  }, [draft, model, camera, grid, wire]);

  function slider(label: string, value: number, min: number, max: number, change: (v: number) => void, step = 1, suffix = '') {
    return <NumericControl {...{label,value,min,max,change,step,suffix}}/>;
  }
  function axis(field: keyof typeof shape, label: string, min = -15, max = 15, step = 0.05, suffix = '') {
    return slider(label, model[field], min, max, v => set({ ...draft, shape: { ...model, [field]: v } }), step, suffix);
  }
  function lens(field: keyof typeof camera, label: string, min = -180, max = 180) {
    return slider(label, camera[field], min, max, v => set({ ...draft, camera: { ...camera, [field]: v } }), 1, '°');
  }
  function move(right: number, up: number, forward: number) {
    set(d => {
      const c = d.camera;
      const rad = Math.PI/180;
      const a = c.roll*rad, b = c.pitch*rad, g = c.yaw*rad;
      const x = right*Math.cos(a) - up*Math.sin(a);
      const y = right*Math.sin(a) + up*Math.cos(a);
      const z = -y*Math.sin(b) - forward*Math.cos(b);
      return { ...d, camera: { ...c,
        x: clamp(c.x+x*Math.cos(g)-z*Math.sin(g),-300,300),
        y: clamp(c.y+y*Math.cos(b)-forward*Math.sin(b),-300,300),
        z: clamp(c.z+x*Math.sin(g)+z*Math.cos(g),-300,300),
      }};
    });
  }
  return <main className="torus-studio">
    <div className="torus-viewport">
    <canvas ref={canvas} aria-label="Particle flow through the torus"
      onContextMenu={e => e.preventDefault()}
      onPointerDown={e => {
        e.preventDefault();
        if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
        e.currentTarget.setPointerCapture(e.pointerId);
        const mode = e.shiftKey || e.button === 2 ? 'pan' : e.ctrlKey ? 'zoom' : e.button === 1 || e.altKey ? 'orbit' : 'look';
        drag.current = { x: e.clientX, y: e.clientY, mode };
      }}
      onLostPointerCapture={() => { drag.current = undefined; }}
      onPointerMove={e => {
        const start = drag.current;
        if (!start) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        start.x = e.clientX; start.y = e.clientY;
        if (start.mode === 'pan') move(-dx*.01,dy*.01,0);
        else if (start.mode === 'orbit') set(d => orbit(d,dx*.35,dy*.35));
        else if (start.mode === 'zoom') move(0,0,-dy*.025);
        else set(d => ({ ...d, camera: { ...d.camera, yaw: wrap(d.camera.yaw-dx*.25), pitch: wrap(d.camera.pitch-dy*.25) } }));
      }}
      onWheel={e => move(0,0,-e.deltaY*.003)}/>
      <div className="torus-axes">
        <button aria-pressed={wire} onClick={()=>setWire(!wire)}>Wireframe</button>
        <button onClick={()=>set(d=>frame(d))} title="Frame torus (Home)">Frame</button>
        {['X','Y','Z'].map((a,i)=><button key={a} title={['Right · Num 3','Top · Num 7','Front · Num 1'][i]+' · Ctrl for reverse'}
          onClick={e=>set(d=>frame(d,a,e.ctrlKey))}>{a}</button>)}
      </div>
    </div>
    {failed && <p role="alert">This wireframe needs WebGL 2. Enable hardware acceleration or try Edge.</p>}
    <aside>
      <button aria-expanded={open} onClick={() => toggle(!open)}>Torus {open ? '−' : '+'}</button>
      {open && <>
        <div className="torus-switch">
          <button onClick={()=>set({...draft,camera:tubePose(model,camera)})}>Move into tube</button>
          <button onClick={()=>set({...draft,camera:startCamera})}>Reset camera</button>
        </div>
        <section>
          <p>Middle drag or Alt-drag to orbit · Shift-drag to pan · Scroll or Ctrl-drag to zoom · Drag to look</p>
          <details open><summary>Shape</summary>
          {axis('radius','Ring radius',model.tube+.05,12)}
          {axis('tube','Tube radius',.1,model.radius-.05)}
          {slider('Line brightness',grid,10,100,v=>set({...draft,grid:v}),1,'%')}
          </details>
          <details open><summary>Camera</summary>
          {(['x','y','z'] as const).map(k => <div key={k}>{slider('Camera '+k.toUpperCase(),camera[k],-300,300,
            v=>set({...draft,camera:{...camera,[k]:v}}),.01)}</div>)}
          {lens('yaw','Yaw')}{lens('pitch','Pitch')}{lens('roll','Roll')}{lens('fov','Field of view',12,145)}
          </details>
          <details open><summary>Object transform</summary>
            {axis('rx','Rotate X',-180,180,1,'°')}{axis('ry','Rotate Y',-180,180,1,'°')}{axis('rz','Rotate Z',-180,180,1,'°')}
            {axis('x','Position X')}{axis('y','Position Y')}{axis('z','Position Z')}
          </details>
        </section>
        <footer>{saved ? 'Local draft' : 'Session only'}<button onClick={()=>set(initial)}>Reset all</button></footer>
      </>}
    </aside>
  </main>;
}
