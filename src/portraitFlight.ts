import { mountObjects } from './openingObjects';
import { camera, shape, type Camera, type Model, type PortraitProjection, type Flight } from './torus';
import { editingFlight, momentum, playhead, seek, settings, timing } from './transitionSettings';
import { mountLetters } from './openingLetters';
import { particles } from './particleSettings';

type Destination = {
  drive: (model: Model, eye: Camera, flight: Flight, time: number, visible: boolean) => void;
  release: () => void;
  model: Model; eye: Camera; projection: PortraitProjection; phase: () => number;
};
let destination: Destination | undefined;

export function orbitMotion(t: number) {
  const speed = destination?.projection.speed ?? -6.5;
  return momentum(t,-speed * particles.portrait.speed/100 * Math.PI/180);
}

export function registerPortrait(target: Destination) {
  destination = target;
  if (editingFlight) seek(playhead);
  return () => { if (target === destination) destination = undefined; };
}

const mix = (a: number, b: number, t: number) => a+(b-a)*t;
function ease(t: number, from: number, to: number) {
  const u = Math.max(0, Math.min(1, (t-from)/(to-from)));
  return u*u*(3-2*u);
}

export function mountFlight(scene: HTMLElement, reduced: MediaQueryList, reveal: () => void) {
  const hero = document.getElementById('top')!;
  const shell = scene.parentElement!;
  const cue = scene.querySelector<HTMLAnchorElement>('.opening-scroll')!;
  const letters = mountLetters(scene);
  const objects = mountObjects(scene,letters);
  let start = -1;
  let deadline = 0;
  let finger = 0;
  let width = 0, height = 0;
  const measure = () => { width = scene.clientWidth; height = scene.clientHeight; letters.measure(); };
  const set = (key: string, value: number | string) => shell.style.setProperty('--shot-'+key, String(value));
  function finish() {
    if (start < 0) return;
    start = -1;
    letters.reset();
    destination?.release();
    window.clearTimeout(deadline);
    shell.classList.remove('in-flight','shot-readable');
    for (const key of ['mark','cover','dust','copy','offset','exposure','shade','occlusion']) {
      shell.style.removeProperty('--shot-'+key);
    }
  }
  function launch() {
    if (start >= 0) return true;
    if (!destination || (!editingFlight && (reduced.matches || window.scrollY > 2 || scene.offsetTop > 2))) return false;
    measure();
    reveal();
    start = performance.now();
    if (!editingFlight) deadline = window.setTimeout(finish, timing().end*1000 + 250);
    set('offset',hero.offsetTop+'px');
    shell.classList.add('in-flight');
    hero.scrollIntoView({behavior:'instant'});
    return true;
  }
  function wheel(e: WheelEvent) {
    if (editingFlight || shell.classList.contains('shot-readable')) return;
    if (e.ctrlKey || e.target instanceof Element && e.target.closest('input,textarea,.particle-panel,.ocp')) return;
    if (start >= 0 || (e.deltaY > 0 && launch())) e.preventDefault();
  }
  function touch(e: TouchEvent) { finger = e.touches[0].clientY; }
  function swipe(e: TouchEvent) {
    if (editingFlight || shell.classList.contains('shot-readable')) return;
    if (e.target instanceof Element && e.target.closest('.grabbable')) return;
    if (e.touches.length !== 1 || !e.cancelable) return;
    if (start >= 0 || (scene.contains(e.target as Node) && finger-e.touches[0].clientY > 2 && launch())) e.preventDefault();
  }
  function key(e: KeyboardEvent) {
    if (editingFlight) return;
    if (e.key === 'Escape') { finish(); return; }
    if (shell.classList.contains('shot-readable')) return;
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target instanceof Element &&
        e.target.closest('input,textarea,button,select')) return;
    if (['ArrowDown','PageDown',' '].includes(e.key) && launch()) e.preventDefault();
  }
  function click(e: MouseEvent) {
    if (!e.ctrlKey && !e.metaKey && launch()) {
      e.preventDefault();
      hero.tabIndex = -1;
      hero.focus({preventScroll:true});
    }
  }
  function resize() {
    if (editingFlight) {
      measure();
      set('offset',hero.offsetTop+'px');
      hero.scrollIntoView({behavior:'instant'});
      seek(playhead);
    } else if (scene.clientWidth !== width || scene.clientHeight !== height) finish();
  }
  function scroll() { if (start >= 0 && Math.abs(hero.getBoundingClientRect().top) > 2) finish(); }
  window.addEventListener('wheel',wheel,{passive:false});
  window.addEventListener('keydown',key);
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',scroll);
  scene.addEventListener('touchstart',touch,{passive:true});
  window.addEventListener('touchmove',swipe,{passive:false});
  cue.addEventListener('click',click);
  reduced.addEventListener('change',finish);
  document.addEventListener('visibilitychange',finish);
  return {
    sample(now: number, particleTime: number) {
      if (editingFlight) launch();
      if (start < 0) { objects.draw(particleTime); return; }
      const t = editingFlight ? playhead : Math.max(0,(now-start)/1000);
      const { copy, end, convergence, landing } = timing();
      if (!destination || (!editingFlight && (reduced.matches || t >= end))) { finish(); return; }
      const { model, eye, projection: target, phase } = destination;
      const { peak, zoom: speed, length, reveal: onset, fade } = settings;
      const { spin, shutter } = orbitMotion(t);
      const cameraTime = 2.62 + (t-peak-.07)*speed;
      const pull = ease(t,peak+.07,convergence);
      const blend = ease(t,convergence,Math.min(landing,convergence+.26/speed));
      const turn = ease(cameraTime,2.65,3.94);
      const zoom = ease(cameraTime,2.74,5.02);
      const focal0 = Math.min(width,height)/2/Math.tan(camera.fov*Math.PI/360);
      const focal = mix(focal0,target.focal,zoom);
      const z = camera.z*Math.pow(eye.z/camera.z,zoom);
      const scale = focal*eye.z/(z*target.focal);
      const arc = ease(cameraTime,2.98,3.65)*(1-ease(cameraTime,3.65,4.95));
      const radius = shape.radius*target.focal/eye.z;
      // Centre the eye before the ring resolves. Carry the remaining framing
      // offset in the lens so the pullback no longer changes the apparent tilt.
      const shift = (1-zoom)*ease(cameraTime,3.18,3.94);
      const x = mix(width/2,target.x,zoom)+arc*.94*radius-camera.x*shift*focal/z;
      const aimY = mix(height/2,target.y,zoom)+arc*.6*radius;
      const y = mix(aimY,Math.min(aimY,target.y*scale-camera.y*(1-zoom)*focal/z),turn)
        + camera.y*shift*focal/z;
      // Back away from the left shoulder of the torus before centring the eye.
      const view = {...eye, x: camera.x*(1-zoom-shift), y: camera.y*(1-zoom-shift), z,
        yaw: camera.yaw*(1-turn), pitch: camera.pitch*(1-turn)};
      const object = {...model, rx:mix(shape.rx,model.rx,turn), ry:mix(shape.ry,model.ry,turn),
        rz:mix(shape.rz,model.rz,turn)};
      set('mark',1-ease(t,.16,1.52));
      objects.draw(particleTime,t >= peak ? 1 : Math.sqrt(shutter),focal0);
      letters.draw(t/peak,shutter,focal0);
      set('cover',1-Math.max(ease(cameraTime,3.52,4.18),ease(t,onset-.66,onset)));
      set('dust',1-blend);
      set('shade',1-ease(t,onset+.02,onset+fade+.04));
      set('occlusion',ease(t,onset-.19,onset+Math.min(.18,fade)));
      set('exposure',ease(t,onset,onset+fade));
      set('copy',ease(t,copy,copy+.52));
      shell.classList.toggle('shot-readable',!editingFlight && t >= copy+.52);
      const flight = {spin,shutter,trailLength:length,pull,arrival:phase(),x,y,focal,
        dot:mix(1,Math.max(1.18,target.dot),pull)};
      destination.drive(object,view,flight,particleTime,blend > 0);
      return { object, view, flight, hidden:blend === 1 };
    },
    dispose() {
      objects.dispose();
      finish();
      window.removeEventListener('wheel',wheel);
      window.removeEventListener('keydown',key);
      window.removeEventListener('resize',resize);
      window.removeEventListener('scroll',scroll);
      scene.removeEventListener('touchstart',touch);
      window.removeEventListener('touchmove',swipe);
      cue.removeEventListener('click',click);
      reduced.removeEventListener('change',finish);
      document.removeEventListener('visibilitychange',finish);
    },
  };
}
