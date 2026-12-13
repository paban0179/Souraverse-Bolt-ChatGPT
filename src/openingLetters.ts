import { camera, shape } from './torus';

export function mountLetters(scene: HTMLElement) {
  const logo = scene.querySelector<SVGSVGElement>('.opening-wordmark')!;
  const letters = Array.from(logo.querySelectorAll('path'));
  const centres = letters.map(path => {
    const box = path.getBBox();
    return box.x + box.width/2 - logo.viewBox.baseVal.width/2;
  });
  const view = new DOMMatrix().rotate(-camera.roll).rotate(camera.pitch,0,0)
    .rotateAxisAngle(0,1,0,camera.yaw).translate(-camera.x,-camera.y,-camera.z)
    .translate(shape.x,shape.y,shape.z).rotate(shape.rx,-shape.ry,shape.rz);
  let unit = 1, baseline = 0, done = false;
  let entries: number[] = [];
  let exit = 0;

  // Sample a single streamline in the upper half of the tube. Increasing arc
  // follows the shader's decreasing polar angle, starting at the left shoulder.
  function project(arc: number, focal: number, elevation = .54) {
    const p = view.transformPoint({
      x: -shape.radius*Math.cos(arc), y: shape.tube*elevation, z: -shape.radius*Math.sin(arc),
    });
    return { x: -p.x*focal/p.z, y: p.y*focal/p.z, depth: -p.z };
  }
  function reset() {
    logo.style.removeProperty('visibility');
    letters.forEach(path => path.removeAttribute('style'));
    done = false;
  }

  const focalLength = (unit: number) => unit/2/Math.tan(camera.fov*Math.PI/360);
  let focal = 1;
  function arcAt(x: number) {
    let lo = -.08, hi = 2.54;
    for (let j = 0; j < 15; j++) {
      const mid = (lo+hi)/2;
      if (project(mid,focal).x < x) lo = mid;
      else hi = mid;
    }
    return (lo+hi)/2;
  }
  return {
    project, focalLength, arcAt, get exit() { return exit; },
    reset,
    measure() {
      unit = logo.getBoundingClientRect().width / logo.viewBox.baseVal.width;
      baseline = scene.clientHeight * .01;
      focal = focalLength(Math.min(scene.clientWidth,scene.clientHeight));
      // Locate the point above each letter once per resize so capture doesn't
      // send neighbouring letters across each other on narrow screens.
      entries = centres.map(x => arcAt(x*unit));
      exit = arcAt(scene.clientWidth*.48);
    },
    draw(progress: number, speedFraction: number, focal: number) {
      if (progress >= 1) {
        if (!done) logo.style.visibility = 'hidden';
        done = true;
        return;
      }
      if (done) reset();
      // Hold until the current builds. The first grain of motion depends on
      // angular speed, so the hold follows edits to the acceleration curve.
      const beat = Math.sqrt(speedFraction);
      letters.forEach((path, i) => {
        const order = 1-i/(letters.length-1);
        const start = .42 + .30*order;
        if (beat <= start) {
          path.removeAttribute('style');
          return;
        }
        // A short, resisted slip before capture. No recoil or overshoot.
        const slip = Math.min(1,(beat-start)/(.37-.09*order));
        const u = slip*(.28+.72*slip);
        const capture = Math.min(1,u/.6);
        const join = capture*capture*(3-2*capture);
        const arc = entries[i] + (exit-entries[i])*u*u;
        const p = project(arc,focal);
        const next = project(arc+.01,focal);
        const tilt = Math.atan2(next.y-p.y,next.x-p.x)*join;
        const dx = p.x/unit-centres[i];
        const dy = (baseline+p.y)*join/unit;
        const scale = (1-u*u)**2;
        path.style.transform = `translate(${dx}px,${dy}px) rotate(${tilt}rad) scale(${scale})`;
        path.style.fill = `rgb(${255-135*u*u} ${255-72*u*u} 255)`;
      });
    },
  };
}
