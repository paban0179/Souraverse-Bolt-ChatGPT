import { particles, tuningParticles } from './particleSettings';
import { editingFlight } from './transitionSettings';

export const shape = { radius: 6.5, tube: 2.5, rx: 10, ry: 0, rz: -15, x: 0, y: 0, z: 0 };
export const camera = {
  x: -5.5, y: 1.5, z: 2.5,
  yaw: 20, pitch: 0.35, roll: 0, fov: 50,
};
export type Model = typeof shape;
export type Camera = typeof camera;

// Look slightly ahead along the bend from the centreline.
export function tubePose(m: Model, c: Camera) {
  const rad = Math.PI / 180;
  const rotate = (a: number, b: number, angle: number) => [
    a*Math.cos(angle*rad)-b*Math.sin(angle*rad),
    a*Math.sin(angle*rad)+b*Math.cos(angle*rad),
  ];
  const world = (x: number, y: number, z: number) => {
    [y,z] = rotate(y,z,m.rx);
    [x,z] = rotate(x,z,m.ry);
    [x,y] = rotate(x,y,m.rz);
    return { x,y,z };
  };
  const p = world(-m.radius,0,0);
  const aim = Math.acos(m.radius / (m.radius + m.tube)) * 0.4;
  const d = world(Math.sin(aim),0,-Math.cos(aim));
  return { ...c, x:p.x+m.x, y:p.y+m.y, z:p.z+m.z,
    yaw: Math.atan2(d.x,-d.z)/rad, pitch: -Math.asin(Math.max(-1,Math.min(1,d.y)))/rad, roll:0 };
}

const vertex = `#version 300 es
uniform vec2 lens;
uniform vec2 radii;
uniform vec3 rotation, translation, view;
uniform vec3 eye;
uniform bool dust;
uniform float clock, pointScale, violetShare, centreDistance;
uniform vec3 blue, violet, glint;
uniform vec2 viewport, pointer, origin;
uniform float energy, reach, dispersion, pulse, waveRadius, waveWidth;
uniform float exposure, shimmerAmount, travel, fill, thickness;
uniform bool opening;
uniform bool trails;
uniform float spin, shutter, trailLength, pull, arrival, orbitCount;
uniform float layer, orbitRate, startAngle;
uniform vec2 centre;
layout(location=0) in vec4 motion;
out vec4 nextMotion;
uniform float dt;
uniform vec2 driftVelocity;
out vec4 grain;
float random(uint i) {
  i ^= i >> 16u;
  i *= 0x7feb352du;
  i ^= i >> 15u;
  i *= 0x846ca68bu;
  i ^= i >> 16u;
  return float(i) / 4294967296.;
}

out vec2 uv;
out vec3 position;

mat2 turn(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
vec3 camera(vec3 p) {
  p.xz = turn(-view.x) * p.xz;
  p.yz = turn(view.y) * p.yz;
  p.xy = turn(-view.z) * p.xy;
  return p;
}
vec3 objectSpace(vec3 p) {
  p.yz = turn(rotation.x) * p.yz;
  p.xz = turn(rotation.y) * p.xz;
  p.xy = turn(rotation.z) * p.xy;
  return p;
}
void main(){
  float depth = 1.;
  float seed = 0.;
  float sparkle = 0.;
  float crossRadius = 1.;
  float cloud = 1.;
  grain = vec4(0.);
  nextMotion = vec4(0.);
  if(dust) {
    uint id = uint(trails ? gl_InstanceID : gl_VertexID)*8u;
    seed = random(id+1u);
    sparkle = random(id+2u);
    // Continuous cross-section. Neighbours drift together without sharing
    // fixed paths. Broad folds and fine eddies move with the current.
    float t = random(id)*6.283185307;
    float b = random(id+3u)*6.283185307;
    float r = sqrt(random(id+4u));
    float idle = travel*(.015+.006*random(id+5u));
    float diff = mod(idle-arrival+3.14159265,6.28318531)-3.14159265;
    float drift = layer == 0. ? (pull == 0. ? idle : arrival+diff*(1.-pull))
                              : -startAngle-travel*orbitRate;
    float fold = sin(3.*b+4.*t+.35*drift+.7*sin(7.*t-b));
    float eddy = sin(8.*t-5.*b+2.*r+.45*drift);
    float angle = b + .16*fold + .075*eddy;
    float lag = trails ? float(gl_VertexID)/12.*shutter*trailLength*(.21+.64*sparkle) : 0.;
    uv = vec2(t-drift-spin+lag,angle)/6.283185307;
    float spread = mix(.86+.12*r, r, fill);
    crossRadius = thickness*spread*(.96+.12*fold+.08*eddy+.15*(random(id+6u)-.5));
    cloud = .63+.48*smoothstep(-.8,.85,fold+.6*eddy);
    if (layer != 0. || pull > 0.) {
      // A dense core falls away into sparse dust. The same drifting pockets
      // pass through both portrait layers without a seam at the silhouette.
      float pocket = sin(5.*t+.4*drift+sin(3.*t)) + .55*cos(11.*t-.7*drift);
      float distanceFromCore = sqrt(-2.*log(max(.0001,1.-r*r)));
      float stray = pow(random(id+7u), 5.);
      float blend = layer != 0. ? 1. : pull;
      crossRadius = mix(crossRadius,.095*distanceFromCore*(.68+.16*pocket+.95*stray),blend);
      cloud *= mix(1.,(1.-.13*pocket)*(1.-.32*stray),blend);
    }
  } else {
    int cell = gl_VertexID / 6;
    int corner = gl_VertexID % 6;
    vec2 offset = vec2(corner==1 || corner==2 || corner==4 ? 1. : 0.,
                       corner==2 || corner==4 || corner==5 ? 1. : 0.);
    uv = (vec2(cell % 192, cell / 192) + offset) / vec2(192.,64.);
  }
  vec2 a = uv * 6.283185307;
  vec3 radial = vec3(cos(a.x), 0., -sin(a.x));
  vec3 n = radial * cos(a.y) + vec3(0.,sin(a.y),0.);
  vec3 p = radial * radii.x + n * radii.y * crossRadius;
  position = camera(objectSpace(p) + translation - eye);
  float w = -position.z;
  if(dust) {
    // Both portrait passes project the same grains. Split them at the
    // portrait plane so the cutout can occlude only the distant arc.
    float side = position.z + eye.z;
    position.xy += centre*w/lens;
    depth = max(.01,w)/radii.x;
    float shimmer = 1.-.19*shimmerAmount*(1.-sin(clock*1.25+seed*62.));
    float beyond = max(0.,centreDistance-radii.x-radii.y)/radii.x;
    float visibility = smoothstep(.025,.19,depth)*(1.-smoothstep(.95,2.4,depth-beyond));
    if(layer != 0.) {
      visibility = (side >= 0. ? 1. : -1.) == layer ? (layer > 0. ? 1. : .68) : 0.;
    }
    vec2 screen = position.xy*lens/max(w,.01);
    vec2 px = (.5+.5*screen)*viewport;
    vec2 delta = px-pointer;
    float local = energy*(1.-smoothstep(0.,max(reach,.01),length(delta)));
    // A soft light front crosses the grains at slightly different depths.
    float dist = length(px-origin)*(1.+.12*(layer == 0. ? depth : abs(side)/radii.x));
    float wave = pulse*(1.-smoothstep(0.,max(.01,waveWidth),abs(dist-waveRadius)));
    if((opening || layer != 0.) && clock > 0. && dispersion > 0. && reach > 0.) {
      // Each grain keeps its own spring relative to its moving orbit.
      // Contact controls the strength only. Direction comes from the eddy.
      float swirl = 2.5*(sin(px.x*.025+clock*1.6)+cos(px.y*.038-clock))+seed*62.;
      vec2 force = (vec2(cos(swirl),sin(swirl)) + .48*driftVelocity)
                 * local * reach * dispersion * (1.4+9.*sparkle*sparkle);
      vec2 velocity = (motion.zw + (force - motion.xy*10.)*dt)*exp(-4.*dt);
      vec2 offset = motion.xy + velocity*dt;
      nextMotion = vec4(offset,velocity);
      position.xy += offset*w*2./(viewport*lens);
    }
    if(opening) {
      visibility *= mix(.38+.62*smoothstep(.05,.23,length(screen*vec2(.36,1.))),1.,min(1.,shutter+pull*4.));
      float keep = 1.-smoothstep(.22,.84,pull);
      float index = float(trails ? gl_InstanceID : gl_VertexID);
      visibility = mix(visibility,side >= 0. ? 1. : .68, smoothstep(.05,.53,pull));
      if(index >= orbitCount) visibility *= keep*keep;
      visibility *= 1.+.5*shutter*(1.-pull);
    }
    float size = (.76+2.6*pow(sparkle,4.))*(1.+.22*wave);
    gl_PointSize = pointScale * clamp(size * inversesqrt(depth),.9,5.);
    if(layer != 0. || pull > 0.) {
      float projected = pointScale*(.55+1.03*pow(sparkle,3.))*(1.+.22*wave)*eye.z/max(.01,w);
      gl_PointSize = mix(gl_PointSize,projected,layer != 0. ? 1. : pull);
      gl_PointSize *= 1.+2.6*pull*(1.-pull);
    }
    vec3 tint = seed < violetShare ? violet : blue;
    grain = vec4(mix(tint,glint,smoothstep(.94-.29*wave,1.,sparkle)),visibility*exposure*(cloud*shimmer*(.4+.58*sparkle)+.42*wave+.14*local));
    if(trails) {
      float head = 1.-float(gl_VertexID)/12.;
      grain.a *= shutter*head*head*(.14+1.05*pow(sparkle,5.));
    }
  } else gl_PointSize = 1.;
  gl_Position = vec4(position.xy * lens, layer == 0. ? 1.0002*w - 0.02 : 0., w);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 grain;
uniform bool dust;
uniform bool trails;
in vec3 position;
uniform float grid, centreDistance;
uniform vec2 radii;
out vec4 color;
void main(){
  if(trails) { color = grain; return; }
  if(dust) {
    float mask = 1.-smoothstep(.18,.5,length(gl_PointCoord-.5));
    color = vec4(grain.rgb,grain.a*mask);
    return;
  }
  vec2 cell = uv * vec2(64.,24.);
  vec2 pixel = max(fwidth(cell),vec2(0.0001));
  vec2 edge = abs(fract(cell+0.5)-0.5)/pixel;
  vec2 lines = (1.-smoothstep(vec2(0.1),vec2(1.05),edge))*(1.-smoothstep(vec2(.28),vec2(.85),pixel));
  float fade = clamp(.68+(centreDistance-length(position))/radii.x*.52,.1,1.);
  float line = max(lines.x*.8,lines.y);
  color = vec4(vec3(.70,.80,1.)*line*fade*grid,1.);
}`;

export type PortraitProjection = {
  x: number; y: number; focal: number; dot: number; speed: number; start: number;
  color: string; photoWidth: number; spin?: number;
};

export type Flight = {
  spin: number; shutter: number; trailLength: number; pull: number; arrival: number;
  x: number; y: number; focal: number; dot: number;
};

export function createPreview(canvas: HTMLCanvasElement, scene?: HTMLElement, light = false, layer: -1 | 0 | 1 = 0) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: !!scene });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) || 'Shader error');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  if (scene) gl.transformFeedbackVaryings(program, ['nextMotion'], gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || 'Link error');
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  const locations = new Map<string, WebGLUniformLocation | null>();
  const loc = (key: string) => {
    if (!locations.has(key)) locations.set(key, gl.getUniformLocation(program,key));
    return locations.get(key)!;
  };
  const colour = (name: string, hex: string) => {
    const rgb = parseInt(hex.slice(1),16);
    gl.uniform3f(loc(name), (rgb>>16)/255, ((rgb>>8)&255)/255, (rgb&255)/255);
  };
  const rad = Math.PI / 180;
  const pointer = { x:0, y:0, dx:0, dy:0, active:false };
  const move = (e: PointerEvent) => {
    if (editingFlight) return;
    const box = canvas.getBoundingClientRect();
    const x = e.clientX-box.left, y = box.bottom-e.clientY;
    pointer.dx = pointer.active ? Math.tanh((x-pointer.x)/16) : 0;
    pointer.dy = pointer.active ? Math.tanh((y-pointer.y)/16) : 0;
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;
  };
  const leave = () => { pointer.active = false; };
  const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave(); };
  scene?.addEventListener('pointermove',move);
  scene?.addEventListener('pointerdown',move);
  scene?.addEventListener('pointerleave',leave);
  scene?.addEventListener('pointercancel',leave);
  scene?.addEventListener('pointerup',up);
  window.addEventListener('blur',leave);
  let previous = 0, travel = 0, energy = 0, wave = 2;
  // Alternate GPU buffers so the vertex pass can integrate and draw at once.
  const buffers = scene ? [gl.createBuffer()!,gl.createBuffer()!] : [];
  let countLast = 0, source = 0;
  const drawDust = (count: number) => {
    if (!scene) { gl.drawArrays(gl.POINTS,0,count); return; }
    if (count !== countLast) {
      for (const buffer of buffers) {
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,count*16,gl.DYNAMIC_COPY);
      }
      countLast = count;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[source]);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
    source = 1-source;
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffers[source]);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS,0,count);
    gl.endTransformFeedback();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
    gl.disableVertexAttribArray(0);
  };
  return {
    leave,
    get travel() { return travel; },
    draw(m: Model, c: Camera, grid: number, seconds: number, portrait?: PortraitProjection, flight?: Flight) {
      const p = portrait ? particles.portrait : particles.opening;
      const dt = Math.max(0, Math.min(.08,seconds-previous));
      previous = seconds;
      if (!(portrait && flight)) travel = editingFlight ? seconds*p.speed/100 : travel+dt*p.speed/100;
      if (!seconds) { energy = 0; wave = 2; travel = 0; }
      energy += (Number(pointer.active)-energy)*(1-Math.exp(-dt*(pointer.active ? 12 : 4)));
      wave += dt*p.travel/270;
      if (pointer.active && seconds && wave > 1.24) {
        wave = 0;
        gl.uniform2f(loc('origin'),pointer.x,pointer.y);
      }
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const span = portrait ? portrait.photoWidth : Math.max(width,height);
      gl.uniform1f(loc('layer'), layer);
      const view = flight ?? portrait;
      gl.uniform2f(loc('centre'), view ? 2*view.x/width-1 : 0, view ? 1-2*view.y/height : 0);
      gl.uniform1f(loc('spin'),flight?.spin ?? portrait?.spin ?? 0);
      gl.uniform1f(loc('pull'),flight?.pull ?? 0);
      gl.uniform1f(loc('arrival'),flight?.arrival ?? 0);
      gl.uniform1f(loc('shutter'),flight?.shutter ?? 0);
      gl.uniform1f(loc('trailLength'),flight ? flight.trailLength*(1-.85*flight.pull) : 1);
      gl.uniform1f(loc('orbitCount'),Math.round(2550*particles.portrait.density/100));
      gl.uniform1f(loc('orbitRate'), (portrait?.speed ?? 0)*rad);
      gl.uniform1f(loc('startAngle'), (portrait?.start ?? 0)*rad);
      gl.uniform2f(loc('viewport'),width,height);
      gl.uniform2f(loc('pointer'),pointer.x,pointer.y);
      pointer.dx *= Math.exp(-4*dt);
      pointer.dy *= Math.exp(-4*dt);
      gl.uniform2f(loc('driftVelocity'),pointer.dx,pointer.dy);
      gl.uniform1f(loc('dt'),dt);
      gl.uniform1f(loc('energy'),energy);
      gl.uniform1f(loc('reach'),p.reach/100*(portrait ? Math.min(130,Math.max(55,span*.17)) : Math.min(165,Math.max(75,width*.12))));
      gl.uniform1f(loc('dispersion'),p.dispersion/100);
      gl.uniform1f(loc('waveRadius'),wave*span);
      gl.uniform1f(loc('waveWidth'),p.width*.0013*span);
      gl.uniform1f(loc('pulse'),p.width && p.travel ? p.pulse/100*Math.max(0,1-wave) : 0);
      gl.uniform1f(loc('travel'),travel);
      gl.uniform1f(loc('exposure'),p.exposure/100);
      gl.uniform1f(loc('shimmerAmount'),p.shimmer/100);
      gl.uniform1f(loc('fill'),p.fill/100);
      gl.uniform1f(loc('thickness'),portrait ? .095 : p.thickness/100);
      gl.uniform1i(loc('opening'),scene && !portrait ? 1 : 0);
      colour('blue',light ? '#425389' : portrait && !tuningParticles ? portrait.color : p.base);
      colour('violet',light ? '#785ba2' : p.violet);
      colour('glint',light ? '#223868' : p.highlight);
      if (portrait || flight) gl.clearColor(0,0,0,0);
      else if (light) gl.clearColor(.965,.949,.933,1);
      else gl.clearColor(.03,.035,.055,1);
      const dpr = Math.min(devicePixelRatio, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth*dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight*dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const focal = view ? 2*view.focal*dpr : Math.min(w,h)/Math.tan(c.fov*rad/2);
      gl.uniform2f(loc('lens'), focal/w, focal/h);
      gl.uniform2f(loc('radii'), m.radius, m.tube);
      gl.uniform3f(loc('rotation'), m.rx*rad, m.ry*rad, m.rz*rad);
      gl.uniform3f(loc('translation'), m.x,m.y,m.z);
      gl.uniform3f(loc('view'), c.yaw*rad,c.pitch*rad,c.roll*rad);
      gl.uniform1f(loc('grid'), grid/100);
      gl.uniform3f(loc('eye'),c.x,c.y,c.z);
      gl.uniform1f(loc('centreDistance'),Math.hypot(c.x-m.x,c.y-m.y,c.z-m.z));
      gl.uniform1f(loc('clock'), seconds);

      gl.uniform1f(loc('pointScale'), dpr*p.size/100*(view ? Math.max(1,view.dot) : 1));
      gl.uniform1f(loc('violetShare'), p.tint/100);
      gl.uniform1i(loc('dust'),1);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const count = portrait ? 2550 : Math.min(140000, Math.max(38000,canvas.clientWidth*canvas.clientHeight/8));
      if (p.size && p.density) {
        const total = Math.round(count*p.density/100);
        if (flight && flight.shutter > .003 && flight.trailLength > 0) {
          gl.uniform1i(loc('trails'),1);
          gl.blendFuncSeparate(gl.SRC_ALPHA,light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.drawArraysInstanced(gl.LINE_STRIP,0,13,Math.min(total,9500));
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.uniform1i(loc('trails'),0);
        }
        drawDust(total);
      }
      if (grid > 0) {
        gl.uniform1i(loc('dust'),0);
        gl.blendEquation(gl.MAX);
        gl.drawArrays(gl.TRIANGLES,0,192*64*6);
      }
    },
    dispose() {
      scene?.removeEventListener('pointermove',move);
      scene?.removeEventListener('pointerdown',move);
      scene?.removeEventListener('pointerleave',leave);
      scene?.removeEventListener('pointercancel',leave);
      scene?.removeEventListener('pointerup',up);
      window.removeEventListener('blur',leave);
      buffers.forEach(buffer => gl.deleteBuffer(buffer));
      gl.deleteProgram(program);
    },
  };
}
