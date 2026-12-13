import type { OrbitSettings, ResolvedOrbits } from './orbitControls';
import { subscribeParticles } from './particleSettings';
import { editingFlight, playhead, seek } from './transitionSettings';
import { registerPortrait } from './portraitFlight';
import { camera, createPreview, shape } from './torus';

export function mountPortraitTorus(
  scene: HTMLDivElement, stage: HTMLDivElement, back: HTMLCanvasElement, front: HTMLCanvasElement,
  settings: OrbitSettings, orbits: ResolvedOrbits, fallback: () => void,
) {
  const passes: NonNullable<ReturnType<typeof createPreview>>[] = [];
  try {
    for (const layer of [-1, 1] as const) {
      const pass = createPreview(layer < 0 ? back : front, scene, false, layer);
      if (!pass) throw Error('WebGL2 unavailable');
      passes.push(pass);
    }
  } catch (error) {
    console.warn('Using canvas portrait orbit', error);
    passes.forEach(pass => pass.dispose());
    fallback();
    return;
  }

  const { ring, radiusPx, dotPx } = orbits.rings[0];
  // The tunnel lies in XZ. The portrait controls measure tilt from XY.
  const model = { ...shape, rx: -90-ring.tiltX, ry: -ring.tiltY, rz: -settings.headTilt };
  const eye = {
    ...camera, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0,
    z: shape.radius * orbits.perspectivePx / Math.max(.01, radiusPx),
  };
  const projection = {
    x: 0, y: 0, focal: orbits.perspectivePx, photoWidth: orbits.photoWidth,
    dot: dotPx, speed: ring.speed, start: ring.startAngle, color: ring.color, spin: 0,
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let driven = false;
  let visible = false;
  let frame = 0;
  let elapsed = 0;
  let last = 0;
  function draw(now: number) {
    frame = 0;
    if (driven || !visible || document.hidden) return;
    elapsed = reduced.matches ? 0 : elapsed + (last ? Math.min(80, now-last) / 1000 : 0);
    last = now;
    for (const pass of passes) pass.draw(model, eye, 0, elapsed, projection);
    if (!editingFlight && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    draw(performance.now());
  }
  function measure() {
    const bounds = scene.getBoundingClientRect();
    const photo = stage.getBoundingClientRect();
    const scale = bounds.width / scene.clientWidth || 1;
    projection.x = (photo.left - bounds.left + photo.width * settings.headX / 100)/scale;
    projection.y = (photo.top - bounds.top + photo.height * settings.headY / 100)/scale;
    refresh();
  }
  measure();
  const unregister = registerPortrait({ model, eye, projection,
    phase: () => -(ring.startAngle + passes[0].travel*ring.speed)*Math.PI/180,
    drive(object, view, flight, seconds, show) {
      driven = true;
      cancelAnimationFrame(frame);
      projection.spin = flight.spin;
      elapsed = seconds;
      if (show) for (const pass of passes) pass.draw(object,view,0,seconds,projection,flight);
    },
    release() {
      driven = false;
      refresh();
    },
  });
  const resize = new ResizeObserver(() => {
    measure();
    if (editingFlight) seek(playhead);
  });
  resize.observe(scene);
  resize.observe(stage);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    measure();
  });
  observer.observe(scene);
  const unsubscribe = subscribeParticles(() => { if (reduced.matches) refresh(); });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  for (const canvas of [back, front]) canvas.addEventListener('webglcontextlost', fallback);
  return () => {
    cancelAnimationFrame(frame);
    unsubscribe();
    unregister();
    resize.disconnect();
    observer.disconnect();
    document.removeEventListener('visibilitychange', refresh);
    reduced.removeEventListener('change', refresh);
    for (const canvas of [back, front]) canvas.removeEventListener('webglcontextlost', fallback);
    passes.forEach(pass => pass.dispose());
  };
}
