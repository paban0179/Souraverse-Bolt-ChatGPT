import { useState, type CSSProperties } from 'react';
import { ArrowDown } from 'lucide-react';
import GlowingHourglassShaped from './GlowingHourglassShaped';
import './openingScene.css';
import { orbitFlow, readFlowDraft } from './openingFlow';
import FlowPanel from './FlowPanel';
import OpeningDust from './OpeningDust';
import OpeningTorus from './OpeningTorus';
import { editingFlight } from './transitionSettings';
import { flatPreview, tuningParticles } from './particleSettings';

import outlines from '../public/images/souraverse-logo.svg?raw';

// The artwork stores the paths in Illustrator stacking order.
const paths = Array.from(outlines.matchAll(/<path[^>]* d="([^"]+)"/g), match => match[1]);
const readingOrder = [0,2,1,3,5,6,4,7,8,9];

const tuning = new URLSearchParams(window.location.search).has('flowPanel');

export default function OpeningScene() {
  const [flow, setFlow] = useState(() => tuning ? readFlowDraft() : orbitFlow);
  const [entering, setEntering] = useState(() => !editingFlight && !tuning && !tuningParticles && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const logo = import.meta.env.BASE_URL + 'images/souraverse-logo.svg';
  return <section id="opening" className="opening-scene" aria-label="Inside Souraverse" data-entering={entering}>
    {tuning ? (
      <div className="opening-hourglass" aria-hidden="true">
        <GlowingHourglassShaped {...flow} background="#0d1019" />
      </div>
    ) : flatPreview ? <OpeningDust light={false} /> : <OpeningTorus light={false} setEntering={setEntering} />}
    <svg className="opening-wordmark" role="img" aria-label="Souraverse" viewBox="0 0 154.86 18.74" fill="white">
      {readingOrder.map(i => <path key={i} d={paths[i]} />)}
    </svg>
    <a tabIndex={entering ? -1 : undefined} className="opening-scroll" href="#top">Scroll to explore <ArrowDown size={16}/></a>
    {tuning && <FlowPanel flow={flow} onChange={setFlow} />}
    {entering && <div className="opening-entry" aria-hidden="true" style={{
      '--leak-blue': flow.baseColor, '--leak-violet': flow.accentColor,
      '--leak-core': flow.advanced.coreColor, '--leak-dust': flow.advanced.dustColor,
    } as CSSProperties}
      onAnimationEnd={event => { if (event.animationName === 'entry-complete') setEntering(false); }}>
      <div className="entry-registration">
        <div className="entry-axis">
          <i className="entry-shutter left" /><i className="entry-shutter right" />
          <i className="entry-slit" /><i className="entry-light" />
        </div>
        {['left', 'right'].map(side => <div key={side} className={'entry-mask ' + side}>
          <img src={logo} alt="" draggable={false}/>
        </div>)}
      </div>
    </div>}
  </section>;
}
