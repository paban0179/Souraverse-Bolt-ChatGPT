import { useState } from 'react';
import { draftKey, orbitFlow, ranges, type Flow } from './openingFlow';

type Group = 'placement' | 'advanced' | 'main';

export default function FlowPanel({flow,onChange}:{flow:Flow;onChange:(flow:Flow)=>void}) {
  const [open,setOpen] = useState(true);
  const [exported,setExported] = useState(false);
  const [status,setStatus] = useState('');
  function save(next:Flow) {
    onChange(next);
    try {
      localStorage.setItem(draftKey,JSON.stringify(next));
      setStatus('Draft saved in this browser');
    } catch { setStatus('Browser storage unavailable. Use Show settings to keep your values.'); }
  }
  function controls(group:Group) {
    const values = group === 'main' ? flow : flow[group];
    return Object.entries(values).map(([key,value])=>{
      if (typeof value === 'object') return null;
      const label = ({x:'Horizontal position (%)',y:'Vertical position (%)',angle:'Rotation (°)',tilt:'Tilt (°)'} as Record<string,string>)[key] ?? key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase());
      const update = (v:number|string) => save(group === 'main' ? {...flow,[key]:v} : {...flow,[group]:{...flow[group],[key]:v}});
      if(typeof value === 'string') return <label className="flow-color" key={key}>{label}<input type="color" value={value} onChange={e=>update(e.target.value)} /></label>;
      const [min,max] = ranges[key];
      return <div className="flow-row" key={key}><label htmlFor={'flow-'+key}>{label}</label>
        <input id={'flow-'+key} type="range" min={min} max={max} value={value} onChange={e=>update(e.target.valueAsNumber)} />
        <input aria-label={label+' value'} type="number" min={min} max={max} key={String(value)} defaultValue={value}
          onBlur={e=>{const n=e.currentTarget.valueAsNumber;if(Number.isFinite(n))update(Math.max(min,Math.min(max,n)));e.currentTarget.value=String(Number.isFinite(n)?Math.max(min,Math.min(max,n)):value);}}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} /></div>;
    });
  }
  return <aside className="flow-panel" aria-label="Opening flow controls">
    <header><strong>Opening flow</strong><button onClick={()=>setOpen(!open)} aria-expanded={open}>{open?'Hide':'Show'}</button></header>
    {open && <><details open><summary>Placement</summary>{controls('placement')}</details>
    <details open><summary>Shape and motion</summary>{controls('main')}</details>
    <details><summary>Particles and lighting</summary>{controls('advanced')}</details>
    <footer><button onClick={()=>setExported(!exported)}>{exported?'Hide settings':'Show settings'}</button>
    <button onClick={()=>save(structuredClone(orbitFlow))}>Restore preset</button></footer>
    {exported && <textarea aria-label="Current settings" readOnly value={JSON.stringify(flow,null,2)} onFocus={e=>e.target.select()} />}
    <small role="status">{status}</small></>}
  </aside>;
}
