import { particles, subscribeParticles, tuningParticles } from './particleSettings';
import { useEffect, useRef } from 'react';
import { createFleck, trackCurrent } from './current';

// Each stream has a centre, spread and share of the dust. A few thin folds
// sit inside much wider clouds. Nothing connects one particle to the next.
const folds = [
  { centre: -1.42, spread: 0.28, weight: 0.10 },
  { centre: -1.08, spread: 0.042, weight: 0.20 },
  { centre: -0.84, spread: 0.12, weight: 0.15 },
  { centre: 0.71, spread: 0.08, weight: 0.11 },
  { centre: 0.97, spread: 0.15, weight: 0.22 },
  { centre: 1.19, spread: 0.045, weight: 0.12 },
  { centre: 1.55, spread: 0.37, weight: 0.10 },
];

function seedField(count: number, start = 0) {
  let seed = 721 + start;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  return folds.flatMap(({ centre, spread, weight }) =>
    Array.from({ length: Math.round(count * weight) }, (_, index) => {
      const depth = random();
      const distance = random() + random() + random() - 1.5;
      const loose = random() < 0.18;
      const phase = random() * Math.PI * 2;
      const size = 0.62 + depth ** 3 * 1.55;
      return {
        rank: start + (index + 0.5) / Math.round(count * weight),
        ...createFleck(),
        centre,
        phase,
        size,
        distance: distance * (loose ? 1.2 : spread * 2),
        position: random() * 1.2 - 0.1,
        speed: 0.009 + depth * 0.016,
        brightness: (loose ? 0.52 : 1.05) * (0.32 + random() ** 2),
        sky: random() < 0.095 ? random() : null,
        lateral: (random() + random() - 1) * (loose ? 1.18 : 0.09 + spread * 1.35),
        cloud: distance,
        depth,
      };
    }),
  );
}

export default function OpeningDust({ light }: { light: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    const scene = canvas?.closest('section');
    if (!canvas || !context || !scene) return;
    const current = trackCurrent(scene, 'opening');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let grains: ReturnType<typeof seedField> = [];
    let width = 0, height = 0, frame = 0, previous = 0, elapsed = 0;
    let visible = false;
    const paint = (now: number) => {
      const delta = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;
      elapsed += delta;
      current.decay(delta);
      context.clearRect(0, 0, width, height);
      const p = particles.opening;
      const blue = p.base === '#447ff8' && p.highlight === '#dfedff'
        ? '#82b2ff' : 'color-mix(in srgb, ' + p.base + ' 60%, ' + p.highlight + ')';
      const reach = p.reach / 100 * Math.min(165, Math.max(75, width * 0.12));
      const portrait = Math.min(1, width / height);
      const vx = width * p.vanishX / 100, vy = height * p.vanishY / 100;
      const angle = p.angle * Math.PI / 180;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const gap = p.gap / 100, fill = p.fill / 100;
      const thickness = height * (0.27 + 0.11 * portrait) * p.thickness / 100;
      let previousColour = '';
      for (const grain of grains) {
        if (grain.rank > p.density / 100) continue;
        grain.position += delta * p.speed / 100 * grain.speed * (1 + grain.energy * 1.8);
        if (grain.position > 1.1) {
          grain.position -= 1.2;
          Object.assign(grain, createFleck());
        }
        const t = grain.position - 0.5;
        // Look along the tangent from inside the cloud. The orbit bends
        // sideways with distance while the cross-section shrinks in projection.
        const u = (grain.position + 0.1) / 1.2;
        const sky = grain.sky !== null;
        // Rotate around the vanishing point. All offsets taper to zero there.
        const remaining = 1 - u;
        const scale = sky ? 1 : remaining / (0.32 + p.depth * 0.019 * u);
        const lane = grain.centre * gap + grain.distance * (1 - fill) + grain.cloud * fill;
        const dx = width * (-0.74 * remaining + grain.lateral * scale);
        const dy = height * remaining * (0.08 + p.curve * 0.006 * remaining)
          + thickness * scale * lane;
        const x = sky ? width * grain.position : vx + dx * cos - dy * sin;
        const y = grain.sky !== null ? grain.sky * height : vy + dx * sin + dy * cos;
        if (x < -reach || x > width + reach || y < -reach || y > height + reach) continue;
        if (reduced.matches) Object.assign(grain, createFleck());
        else current.scatter(grain, x, y, reach, elapsed, delta, sky ? NaN : grain.position, lane);
        const wave = sky ? 0 : current.light(grain.position, lane);
        const shimmer = 1 - p.shimmer * 0.0019 * (1 - Math.sin(grain.phase + elapsed * 1.25));
        const cluster = grain.sky === null ? 0.84 + 0.32 * Math.cos(t * 15 + grain.centre * 6) : 0.42;
        const fade = sky ? 1 : Math.min(1, u * 18, (1 - u) * 14);
        context.globalAlpha = fade * Math.min(1, p.exposure / 100 * (grain.brightness * shimmer * cluster + grain.energy * 0.42 + wave * 0.55));
        const catches = grain.depth > 0.96 - wave * 0.38;
        const colour = light && !tuningParticles ? '#474979' : catches ? p.highlight
          : grain.phase < p.tint * Math.PI / 50 ? p.violet
          : grain.depth > 0.8 ? blue : p.base;
        if (previousColour !== colour) {
          context.fillStyle = colour;
          previousColour = colour;
        }
        const size = (sky ? 1 : 0.74 + scale * 0.86) * grain.size * p.size / 100 * (1 + grain.energy * 0.25 + wave * 0.14);
        context.fillRect(x + grain.offsetX - size / 2, y + grain.offsetY - size / 2, size, size);
      }
      if (!reduced.matches) frame = requestAnimationFrame(paint);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      current.leave();
      if (visible && !document.hidden && width && height) paint(performance.now());
    };
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const density = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
      const count = Math.min(26000, Math.max(6200, Math.round(width * height / 48)));
      grains = seedField(count);
      if (tuningParticles) grains = grains.concat(seedField(count, 1), seedField(count, 2).filter(g => g.rank < 2.5));
      grains.sort((a, b) => a.depth - b.depth);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const unsubscribe = subscribeParticles(() => { if (reduced.matches) sync(); });
    resize.observe(canvas);
    observer.observe(canvas);
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
      resize.disconnect();
      observer.disconnect();
      current.dispose();
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [light]);
  return <canvas ref={ref} className="opening-dust" aria-hidden="true" />;
}
