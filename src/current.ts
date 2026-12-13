import { particles, type Scene } from './particleSettings';

export const createFleck = () => ({
  energy: 0, velocityX: 0, velocityY: 0, offsetX: 0, offsetY: 0,
});

export function trackCurrent(element: HTMLElement, scene: Scene) {
  const pointer = { x: 0, y: 0, driftX: 0, driftY: 0, active: false };
  // Capture the closest point on the current, then move the light in path
  // coordinates so it follows the orbit even as it goes behind the portrait.
  let closest = 0, contact = 0, contactBand = 0;
  let origin = 0, band = 0, radius = 2, strength = 0, cooldown = 0;
  const loop = scene === 'portrait';
  const move = (event: PointerEvent) => {
    const rect = element.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    pointer.driftX = pointer.active ? Math.tanh((x - pointer.x) / 16) : 0;
    pointer.driftY = pointer.active ? Math.tanh((y - pointer.y) / 16) : 0;
    Object.assign(pointer, { x, y, active: true });
  };
  const leave = () => { pointer.active = false; closest = 0; };
  const lift = (event: PointerEvent) => { if (event.pointerType !== 'mouse') leave(); };
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerdown', move);
  element.addEventListener('pointerup', lift);
  element.addEventListener('pointerleave', leave);
  element.addEventListener('pointercancel', leave);
  window.addEventListener('blur', leave);
  return {
    leave,
    light(position: number, lane = 0) {
      if (!strength) return 0;
      let distance = Math.abs(position - origin);
      if (loop) distance = Math.abs(distance - Math.round(distance));
      const width = particles[scene].width * (loop ? 0.00085 : 0.0013);
      if (!width) return 0;
      const offset = (distance - radius) / width;
      if (Math.abs(offset) >= 1) return 0;
      const cross = (lane - band) / (0.62 + radius * 4);
      return strength * (1 - offset * offset) ** 2 / (1 + cross * cross);
    },
    decay(delta: number) {
      const settings = particles[scene];
      const limit = loop ? 0.5 : 1;
      if (!delta || !settings.pulse || !settings.width || !settings.travel) {
        strength = cooldown = closest = 0;
        radius = 2;
      } else {
        cooldown -= delta;
        radius += delta * settings.travel * limit / 270;
        if (closest > 0.25 && cooldown <= 0) {
          origin = contact;
          band = contactBand;
          radius = 0;
          cooldown = 335 / settings.travel;
        }
        strength = settings.pulse / 100 * Math.max(0, 1 - radius / limit);
      }
      closest = 0;
      pointer.driftX *= Math.exp(-delta * 4);
      pointer.driftY *= Math.exp(-delta * 4);
    },
    scatter(grain: ReturnType<typeof createFleck> & { size: number; phase: number },
      x: number, y: number, reach: number, elapsed: number, delta: number, position: number, lane = 0) {
      if (!pointer.active && !grain.energy) return;
      const proximity = pointer.active && reach > 0 ? Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / reach) : 0;
      if (proximity > closest && Number.isFinite(position)) {
        closest = proximity;
        contact = position;
        contactBand = lane;
      }
      grain.energy = Math.max(proximity ** 1.2 * particles[scene].dispersion / 100, grain.energy * Math.exp(-delta * (1.3 + grain.size)));
      if (!grain.energy) return;
      if (grain.energy < 0.001 && Math.abs(grain.offsetX) + Math.abs(grain.offsetY) < 0.1) {
        Object.assign(grain, createFleck());
        return;
      }
      const swirl = 2.5 * (Math.sin(x * 0.025 + elapsed * 1.6) + Math.cos(y * 0.038 - elapsed)) + grain.phase;
      const force = grain.energy * reach * (2.8 + grain.size * 4);
      const drag = Math.exp(-delta * 4);
      grain.velocityX = (grain.velocityX + (force * (Math.cos(swirl) + pointer.driftX) - grain.offsetX * 10) * delta) * drag;
      grain.velocityY = (grain.velocityY + (force * (Math.sin(swirl) + pointer.driftY) - grain.offsetY * 10) * delta) * drag;
      grain.offsetX += grain.velocityX * delta;
      grain.offsetY += grain.velocityY * delta;
    },
    dispose() {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerdown', move);
      element.removeEventListener('pointerup', lift);
      element.removeEventListener('pointerleave', leave);
      element.removeEventListener('pointercancel', leave);
      window.removeEventListener('blur', leave);
    },
  };
}
