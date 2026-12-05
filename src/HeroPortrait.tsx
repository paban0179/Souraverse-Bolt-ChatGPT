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

const headDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('headDebug');

function buildGrains() {
  // Seed the scatter so the composition is stable across renders and settings changes.
  let seed = 721;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 1150 }, () => ({
    angle: random() * Math.PI * 2,
    radial: (random() + random() + random() - 1.5) * 0.052,
    lift: (random() + random() + random() - 1.5) * 0.031,
    size: 0.24 + random() ** 3 * 0.9,
    brightness: 0.23 + random() ** 2 * 0.77,
    phase: random() * Math.PI * 2,
    energy: 0,
    velocityX: 0,
    velocityY: 0,
    offsetX: 0,
    offsetY: 0,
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
  const pointer = { x: 0, y: 0, driftX: 0, driftY: 0, active: false };
  let bounds = scene.getBoundingClientRect();
  let centerX = 0;
  let centerY = 0;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let visible = true;

  const paint = (delta: number) => {
    backContext.clearRect(0, 0, bounds.width, bounds.height);
    frontContext.clearRect(0, 0, bounds.width, bounds.height);
    const reach = Math.min(130, Math.max(55, orbits.photoWidth * 0.17));
    const still = reducedMotion.matches;
    const pointerActive = pointer.active && !still;
    const drag = Math.exp(-delta * 3.2);
    pointer.driftX *= Math.exp(-delta * 3);
    pointer.driftY *= Math.exp(-delta * 3);
    for (const ring of rings) {
      backContext.fillStyle = ring.color;
      frontContext.fillStyle = ring.color;
      const rotation = ring.start + elapsed * ring.speed;
      for (const grain of ring.grains) {
        const angle = grain.angle + rotation;
        const radius = ring.radius * (1 + grain.radial);
        const x = Math.cos(angle) * radius * ring.cosY;
        const tippedDepth = -Math.cos(angle) * radius * ring.sinY;
        const y = Math.sin(angle) * radius;
        const depth = y * ring.sinX + tippedDepth * ring.cosX;
        const vertical = y * ring.cosX - tippedDepth * ring.sinX + ring.radius * grain.lift;
        const perspective = orbits.perspectivePx / Math.max(1, orbits.perspectivePx - depth);
        const px = centerX + (x * cosLean - vertical * sinLean) * perspective;
        const py = centerY + (x * sinLean + vertical * cosLean) * perspective;

        const dx = px - pointer.x;
        const dy = py - pointer.y;
        const distance = Math.hypot(dx, dy);
        const proximity = pointerActive ? Math.max(0, 1 - distance / reach) : 0;
        // Grains retain turbulence as the orbit carries them past the pointer.
        // Neighbours follow the same shifting current with different response times.
        grain.energy = Math.max(proximity ** 1.3, grain.energy * Math.exp(-delta * (0.9 + grain.size)));
        if (still) {
          grain.energy = grain.offsetX = grain.offsetY = grain.velocityX = grain.velocityY = 0;
        }
        const flow = Math.sin(px * 0.025 + elapsed * 1.6) + Math.cos(py * 0.038 - elapsed);
        const swirl = flow * 2.5 + grain.phase * 0.65;
        const force = grain.energy * (240 + grain.size * 380);
        grain.velocityX = (grain.velocityX + (force * (Math.cos(swirl) + pointer.driftX) - grain.offsetX * 8) * delta) * drag;
        grain.velocityY = (grain.velocityY + (force * (Math.sin(swirl) + pointer.driftY - 0.23) - grain.offsetY * 8) * delta) * drag;
        grain.offsetX += grain.velocityX * delta;
        grain.offsetY += grain.velocityY * delta;

        const context = depth < 0 ? backContext : frontContext;
        const shimmer = 0.81 + Math.sin(elapsed * 2.1 + grain.phase) * 0.19;
        const cluster = 0.67 + Math.cos(angle * 5 + 1.3) * 0.2 + Math.sin(angle * 9) * 0.13;
        const isGlint = grain.size > 0.91;
        const size = Math.max(isGlint ? 0.85 : 0.35, grain.size * ring.size * perspective);
        const opacity = Math.min(1, grain.brightness * shimmer * cluster * (depth < 0 ? 0.94 : 1.35) + grain.energy * 0.24);
        if (isGlint) {
          context.globalAlpha = opacity * 0.22;
          context.fillRect(px + grain.offsetX - size, py + grain.offsetY - size, size * 2, size * 2);
          context.fillStyle = '#e5e1ff';
        }
        context.globalAlpha = opacity;
        context.fillRect(px + grain.offsetX - size / 2, py + grain.offsetY - size / 2, size, size);
        if (isGlint) context.fillStyle = ring.color;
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
      paint(1);
    } else if (visible && !document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    const rect = scene.getBoundingClientRect();
    if (pointer.active) {
      pointer.driftX = Math.tanh((event.clientX - rect.left - pointer.x) / 16);
      pointer.driftY = Math.tanh((event.clientY - rect.top - pointer.y) / 16);
    }
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
  };
  const leave = () => { pointer.active = false; };
  const sizeObserver = new ResizeObserver(measure);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) leave();
    syncMotion();
  });
  measure();
  syncMotion();
  sizeObserver.observe(scene);
  sizeObserver.observe(stage);
  visibilityObserver.observe(scene);
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  scene.addEventListener('pointermove', move);
  scene.addEventListener('pointerleave', leave);
  return () => {
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visibilityObserver.disconnect();
    reducedMotion.removeEventListener('change', syncMotion);
    document.removeEventListener('visibilitychange', syncMotion);
    scene.removeEventListener('pointermove', move);
    scene.removeEventListener('pointerleave', leave);
  };
}

export default function HeroPortrait({ src }: { src: string }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const [photoWidth, setPhotoWidth] = useState(0);
  const settings = useOrbitSettings();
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
    if (scene && stage && back && front) return mountOrbit(scene, stage, back, front, settings, orbits);
  }, [settings, orbits]);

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
        <canvas ref={backRef} className="hero-orbit hero-orbit-back" aria-hidden="true" />
        <div ref={stageRef} className={headDebug ? 'hero-stage is-debug' : 'hero-stage'} onClick={pickHead}>
          <img className="hero-cutout" src={src} width="891" height="1677" alt="Sourav Barua looking upward" />
        </div>
        <canvas ref={frontRef} className="hero-orbit hero-orbit-front" aria-hidden="true" />
      </div>
      {headDebug && <div className="head-debug">Orbit centre: {settings.headX}% / {settings.headY}% · Click the portrait to reposition</div>}
      {showOrbitPanel && <OrbitControlPanel orbits={orbits} />}
    </>
  );
}
