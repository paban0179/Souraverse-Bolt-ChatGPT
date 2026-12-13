import { useEffect, useRef, useState } from 'react';
import { camera, createPreview, shape } from './torus';
import { subscribeParticles } from './particleSettings';
import OpeningDust from './OpeningDust';
import { mountFlight } from './portraitFlight';
import { editingFlight, onSeek, playhead } from './transitionSettings';

export default function OpeningTorus({ light, setEntering }: { light: boolean; setEntering: (v: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    const scene = el?.closest('section');
    if (!el || !scene) return;
    let renderer: ReturnType<typeof createPreview>;
    try { renderer = createPreview(el, scene, light); }
    catch { renderer = null; }
    if (!renderer) { setFallback(true); return; }
    const preview = renderer;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const shot = mountFlight(scene,reduced,() => { preview.leave(); setEntering(false); });
    let visible = false, time = 0, previous = 0, frame = 0;
    const draw = (now: number) => {
      if (previous) time += Math.min(.08,(now-previous)/1000);
      previous = now;
      // Scroll starts the camera timeline, but the grains keep their idle clock.
      const seconds = editingFlight ? playhead : reduced.matches ? 0 : time;
      const pose = shot.sample(now,seconds);
      if (!pose?.hidden) preview.draw(pose?.object ?? shape,pose?.view ?? camera,0,seconds,undefined,pose?.flight);
      if (!editingFlight && !reduced.matches) frame = requestAnimationFrame(draw);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if ((visible || editingFlight) && !document.hidden) draw(performance.now());
      else preview.leave();
    };
    const stopSeeking = onSeek(sync);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(sync);
    const unsubscribe = subscribeParticles(() => { if (reduced.matches) sync(); });
    const lost = () => setFallback(true);
    el.addEventListener('webglcontextlost',lost);
    observer.observe(el);
    resize.observe(el);
    reduced.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      stopSeeking();
      observer.disconnect();
      resize.disconnect();
      el.removeEventListener('webglcontextlost',lost);
      reduced.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
      preview.dispose();
      shot.dispose();
    };
  }, [light,fallback,setEntering]);
  return fallback ? <OpeningDust light={light}/> : <canvas key={String(light)} ref={canvas} className="opening-dust" aria-hidden="true"/>;
}
