import { editingFlight } from './transitionSettings';
import { tuningParticles } from './particleSettings';
import type { mountLetters } from './openingLetters';

// Lens framing for the foreground: desktop and portrait centres, diameter,
// release threshold, distance from the camera in scene units.
const near = [
  ['ctrl',16,24,18,23,19,.48,3.3], ['z',25,18,36,19,9,.39,5.3],
  ['pencil',0,0,0,0,15,.34,3.8], ['cursor',0,0,0,0,17,.31,3.1],
  ['psd',36,79,30,72,12,.54,4.1], ['type-tool',73,23,75,28,10,.43,4.6],
] as const;
const framed = [
  ...near,
  ['monstera',1,96,1,93,57,.41,1.15], ['gear',99,3,100,2,50,.36,1.32],
  ['dragon-ball-graphite',64,74,67,79,12,.33,3.9],
] as const;

// Small silhouettes recede along the bend. Arc, tube height, diameter, release.
const horizon = [
  ['loading-99',1.62,.92,.32,.16],
  ['skull-satin',1.08,-.82,.33,.22],
] as const;

export function mountObjects(scene: HTMLElement, path: ReturnType<typeof mountLetters>) {
  const logo = scene.querySelector<SVGSVGElement>('.opening-wordmark')!;
  const layer = document.createElement('div');
  layer.className = 'opening-objects';
  layer.setAttribute('aria-hidden','true');
  if (!tuningParticles || editingFlight) scene.insertBefore(layer,logo);
  let width = 0, height = 0, last = 0;
  const pieces = [...framed,...horizon].map(([name],i) => {
    const frame = framed[i];
    const distant = horizon[i-framed.length];
    const start = frame ? frame[6] : distant[4];
    const overlaps = name === 'pencil' || name === 'cursor';
    const image = new Image();
    image.src = import.meta.env.BASE_URL+'images/current/'+name+'.png';
    image.alt = '';
    image.draggable = false;
    const front = i < near.length;
    image.className = front ? 'grabbable' : '';
    layer.append(image);
    let dx = 0, dy = 0, vx = 0, vy = 0, pointer = -1, px = 0, py = 0, stamp = 0;
    let orientation = '';
    let originX = 0, originY = 0;
    let homeX = 0, homeY = 0, radius = 0, depth = 0;
    if (front && !editingFlight) {
      image.onpointerdown = e => {
        if (e.button || pointer !== -1) return;
        pointer = e.pointerId;
        image.setPointerCapture(pointer);
        px = e.clientX; py = e.clientY; stamp = e.timeStamp;
        originX = dx; originY = dy;
        vx = vy = 0;
      };
      image.onpointermove = e => {
        if (pointer !== e.pointerId) return;
        // Discard the first few pixels and resist the rest, independent of event rate.
        const x = e.clientX-px, y = e.clientY-py;
        const distance = Math.hypot(x,y);
        const threshold = e.pointerType === 'touch' ? 14 : 10;
        const gain = distance > threshold ? .63*(1-threshold/distance) : 0;
        const nextX = originX+x*gain, nextY = originY+y*gain;
        const dt = Math.max(8,e.timeStamp-stamp);
        vx = Math.max(-270,Math.min(270,600*(nextX-dx)/dt));
        vy = Math.max(-270,Math.min(270,600*(nextY-dy)/dt));
        dx = nextX; dy = nextY;
        stamp = e.timeStamp;
      };
      image.onlostpointercapture = e => {
        pointer = -1;
        if (e.timeStamp-stamp > 80) vx = vy = 0;
      };
    }
    return {
      measure(mark: DOMRect) {
        const phone = width < height;
        const unit = Math.min(width,height);
        if (frame) {
          depth = frame[7];
          radius = frame[5]*unit*(phone ? .006 : .005);
          homeX = width*frame[phone ? 3 : 1]/100;
          homeY = height*frame[phone ? 4 : 2]/100;
          // Anchor to the actual artwork even when its width hits the desktop cap.
          if (overlaps) {
            const pen = name === 'pencil';
            radius = Math.min(radius,mark.height*(phone ? .74 : .68));
            homeX = width/2 + mark.width*(pen ? -.25 : .46) + radius*(pen ? -.63 : .67);
            homeY = height*.49 + (pen ? -1 : 1)*(mark.height/2+radius*(pen ? .54 : .57));
          }
        } else {
          const [,arc,elevation,diameter] = distant;
          const lens = path.focalLength(unit);
          const point = path.project(arc,lens,elevation);
          depth = point.depth;
          radius = diameter*lens/(2*depth);
          homeX = width/2+point.x;
          homeY = height/2+point.y;
        }
        // Circle of confusion grows with inverse depth on either side of focus.
        const blur = Math.max(0,Math.abs(1/depth-1/3.9)-.06)*unit*.019;
        image.style.filter = blur > .2 ? 'blur('+blur+'px)' : 'none';
        image.style.zIndex = String(name === 'cursor' ? 2 : depth > 6 || name === 'pencil' ? 0 : 1);
        if (name === 'type-tool') {
          orientation = `perspective(${radius*4}px) rotateY(-14deg) rotateX(7deg) rotateZ(2deg)`;
        }
        image.style.width = radius*2+'px';
      },
      draw(time: number, dt: number, beat: number, focal: number) {
        if (beat && pointer !== -1) {
          if (image.hasPointerCapture(pointer)) image.releasePointerCapture(pointer);
          pointer = -1;
        }
        if (pointer === -1 && !beat) {
          vx += (-6*dx-4*vx)*dt;
          vy += (-6*dy-4*vy)*dt;
          dx += vx*dt; dy += vy*dt;
        }
        const phase = 2.4*i + time*(.31+.03*(i%5));
        const drift = radius*(overlaps ? .043 : depth < 2 ? .07 : .14);
        if (front) {
          dx = Math.max(radius-homeX,Math.min(width-radius-homeX,dx));
          dy = Math.max(radius-homeY,Math.min(height-radius-homeY,dy));
        }
        const x0 = homeX+dx+drift*Math.sin(phase)-width/2;
        const y0 = homeY+dy+drift*Math.cos(phase*.73)-height/2;
        const u = Math.max(0,Math.min(1,(beat-start)/(.58-.32*start)));
        const pull = u*u;
        let tx = x0, ty = y0;
        if (pull > 0) {
          const entry = distant ? distant[1] : path.arcAt(x0);
          const arc = entry+(path.exit-entry)*pull;
          // Ride the nearer wall of the tube until the bend closes in.
          const elevation = distant ? distant[2] : y0 > 0 ? -.36+.9*pull*pull : .54;
          const point = path.project(arc,focal,elevation);
          const join = pull*(3-2*u);
          tx += point.x-path.project(entry,focal,elevation).x;
          ty += (point.y-y0)*join;
        }
        const tilt = orientation ? 0 : 5*Math.sin(phase*.8)+pull*22;
        image.style.transform = `translate3d(${tx-radius}px,${ty-radius}px,0) ${orientation} rotate(${tilt}deg) scale(${(1-pull)**2})`;
      },
    };
  });
  function measure() {
    width = scene.clientWidth; height = scene.clientHeight;
    const mark = logo.getBoundingClientRect();
    pieces.forEach(piece => piece.measure(mark));
  }
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(scene);
  observer.observe(logo);
  return {
    draw(time: number, beat = 0, focal = 0) {
      const dt = Math.max(0,Math.min(.05,time-last));
      last = time;
      layer.hidden = beat >= 1;
      if (!layer.hidden) pieces.forEach(piece => piece.draw(time,dt,beat,focal));
    },
    dispose() {
      observer.disconnect();
      layer.remove();
    },
  };
}
