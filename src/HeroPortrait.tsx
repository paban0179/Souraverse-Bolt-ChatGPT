import { particles, subscribeParticles, tuningParticles } from './particleSettings';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import OrbitControlPanel from '@/OrbitControlPanel';
import {
  resolveOrbits,
  setOrbitSettings,
  showOrbitPanel,
  toRadians,
  useOrbitSettings,
  type OrbitSettings,
  type ResolvedOrbits,
} from '@/orbitControls';
import './heroPortrait.css';
import { createFleck, trackCurrent } from './current';
import { mountPortraitTorus } from './portraitTorus';

const headDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('headDebug');

function buildGrains() {
  // Seed the scatter so the composition is stable across renders and settings changes.
  let seed = 721;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: tuningParticles ? 5625 : 2250 }, () => ({
    angle: random() * Math.PI * 2,
    radial: (random() + random() + random() - 1.5) * 0.042,
    lift: (random() + random() + random() - 1.5) * 0.028,
    size: 0.24 + random() ** 3 * 0.9,
    brightness: 0.23 + random() ** 2 * 0.77,
    phase: random() * Math.PI * 2,
    ...createFleck(),
    advance: 0,
  }));
}

function prepareRings(orbits: ResolvedOrbits) {
  return orbits.rings.map(({ ring, radiusPx, dotPx }) => ({
    grains: buildGrains(),
    radius: radiusPx,
    size: Math.max(0, dotPx),
    start: toRadians(ring.startAngle),
    speed: toRadians(ring.speed),
    sinX: Math.sin(toRadians(ring.tiltX)),
    cosX: Math.cos(toRadians(ring.tiltX)),
    sinY: Math.sin(toRadians(ring.tiltY)),
    cosY: Math.cos(toRadians(ring.tiltY)),
    color: ring.color,
  }));
}

function mountOrbit(
  scene: HTMLDivElement,
  stage: HTMLDivElement,
  back: HTMLCanvasElement,
  front: HTMLCanvasElement,
  settings: OrbitSettings,
  orbits: ResolvedOrbits,
) {
  const backContext = back.getContext('2d');
  const frontContext = front.getContext('2d');
  if (!backContext || !frontContext || !orbits.photoWidth) return;

  const rings = prepareRings(orbits);
  const lean = toRadians(settings.headTilt);
  const sinLean = Math.sin(lean);
  const cosLean = Math.cos(lean);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const current = trackCurrent(scene, 'portrait');
  let bounds = scene.getBoundingClientRect();
  let centerX = 0;
  let centerY = 0;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0, travel = 0;
  let visible = true;

  const paint = (delta: number) => {
    backContext.clearRect(0, 0, bounds.width, bounds.height);
    frontContext.clearRect(0, 0, bounds.width, bounds.height);
    const p = particles.portrait;
    travel += delta * p.speed / 100;
    const reach = p.reach / 100 * Math.min(130, Math.max(55, orbits.photoWidth * 0.17));
    const still = reducedMotion.matches;
    if (still) current.leave();
    current.decay(delta);
    for (const ring of rings) {
      const rotation = ring.start + travel * ring.speed;
      const count = Math.round(2250 * p.density / 100);
      for (let i = 0; i < count; i++) {
        const grain = ring.grains[i];
        if (still) Object.assign(grain, createFleck(), { advance: 0 });
        // A local rush carries scattered grains downstream as the spring relaxes.
        grain.advance += (ring.speed * p.speed / 100 * grain.energy * 1.5 - grain.advance * 0.85) * delta;
        const angle = grain.angle + rotation + grain.advance;
        const radius = ring.radius * (1 + grain.radial);
        const x = Math.cos(angle) * radius * ring.cosY;
        const tippedDepth = -Math.cos(angle) * radius * ring.sinY;
        const y = Math.sin(angle) * radius;
        const depth = y * ring.sinX + tippedDepth * ring.cosX;
        const vertical = y * ring.cosX - tippedDepth * ring.sinX + ring.radius * grain.lift;
        const perspective = orbits.perspectivePx / Math.max(1, orbits.perspectivePx - depth);
        const px = centerX + (x * cosLean - vertical * sinLean) * perspective;
        const py = centerY + (x * sinLean + vertical * cosLean) * perspective;

        const position = angle / (2 * Math.PI);
        current.scatter(grain, px, py, reach, elapsed, delta, position);
        const wave = current.light(position);

        const context = depth < 0 ? backContext : frontContext;
        const shimmer = 1 - p.shimmer * 0.0019 * (1 - Math.sin(elapsed * 2.1 + grain.phase));
        const cluster = 0.67 + Math.cos(angle * 5 + 1.3) * 0.2 + Math.sin(angle * 9) * 0.13;
        const isGlint = grain.size > 0.96;
        const size = p.size / 100 * (1 + wave * 0.14) * Math.max(isGlint ? 1.1 : 0.52, grain.size * ring.size * perspective);
        const opacity = Math.min(1, p.exposure / 100 * (grain.brightness * shimmer * cluster * (depth < 0 ? 1.12 : 1.65) + grain.energy * 0.32 + wave * 0.45));
        const gx = px + grain.offsetX;
        const gy = py + grain.offsetY;
        context.fillStyle = grain.size > 0.96 - wave * 0.46 ? p.highlight
          : grain.phase < p.tint * Math.PI / 50 ? p.violet : tuningParticles ? p.base : ring.color;
        context.globalAlpha = opacity;
        context.fillRect(gx - size / 2, gy - size / 2, size, size);
      }
    }
  };

  const measure = () => {
    bounds = scene.getBoundingClientRect();
    const portrait = stage.getBoundingClientRect();
    centerX = portrait.left - bounds.left + portrait.width * settings.headX / 100;
    centerY = portrait.top - bounds.top + portrait.height * settings.headY / 100;
    const density = Math.min(2, window.devicePixelRatio || 1);
    for (const [canvas, context] of [[back, backContext], [front, frontContext]] as const) {
      canvas.width = Math.round(bounds.width * density);
      canvas.height = Math.round(bounds.height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
    }
    paint(0);
  };

  const animate = (now: number) => {
    const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0;
    previousTime = now;
    elapsed += delta;
    paint(delta);
    frame = requestAnimationFrame(animate);
  };

  const syncMotion = () => {
    cancelAnimationFrame(frame);
    previousTime = 0;
    if (reducedMotion.matches) {
      elapsed = 0;
      travel = 0;
      paint(0);
    } else if (visible && !document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  };

  const unsubscribe = subscribeParticles(() => { if (reducedMotion.matches) syncMotion(); });
  const sizeObserver = new ResizeObserver(measure);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) current.leave();
    syncMotion();
  });
  measure();
  syncMotion();
  sizeObserver.observe(scene);
  sizeObserver.observe(stage);
  visibilityObserver.observe(scene);
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  return () => {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visibilityObserver.disconnect();
    reducedMotion.removeEventListener('change', syncMotion);
    document.removeEventListener('visibilitychange', syncMotion);
    unsubscribe();
    current.dispose();
  };
}

export default function HeroPortrait({ src }: { src: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const [photoWidth, setPhotoWidth] = useState(0);
  const settings = useOrbitSettings();
  const [fallback, setFallback] = useState(() => import.meta.env.DEV && new URLSearchParams(location.search).has('legacyOrbit'));
  const legacy = fallback || settings.rings.length !== 1;
  const orbits = useMemo(() => resolveOrbits(settings, photoWidth), [settings, photoWidth]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setPhotoWidth(entry.contentRect.width));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    if (!scene || !stage || !back || !front || !orbits.photoWidth) return;
    if (legacy) return mountOrbit(scene, stage, back, front, settings, orbits);
    return mountPortraitTorus(scene, stage, back, front, settings, orbits, () => setFallback(true));
  }, [settings, orbits, legacy]);

  const pickHead = (event: MouseEvent<HTMLDivElement>) => {
    if (!headDebug) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setOrbitSettings({
      headX: Math.round((event.clientX - rect.left) / rect.width * 1000) / 10,
      headY: Math.round((event.clientY - rect.top) / rect.height * 1000) / 10,
    });
  };

  return (
    <>
      <div ref={sceneRef} className="hero-portrait">
        <canvas key={'back'+legacy} ref={backRef} className="hero-orbit hero-orbit-back" aria-hidden="true" />
        <div ref={stageRef} className={headDebug ? 'hero-stage is-debug' : 'hero-stage'} onClick={pickHead}>
          <img className="hero-cutout" src={src} width="891" height="1677" alt="Sourav Barua looking upward" />
        </div>
        <canvas key={'front'+legacy} ref={frontRef} className="hero-orbit hero-orbit-front" aria-hidden="true" />
      </div>
      {headDebug && <div className="head-debug">Orbit centre: {settings.headX}% / {settings.headY}% · Click the portrait to reposition</div>}
      {showOrbitPanel && <OrbitControlPanel orbits={orbits} />}
    </>
  );
}
