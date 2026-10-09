import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import OrbitControlPanel from '@/OrbitControlPanel';
import {
  DEFAULT_SETTINGS,
  orbitDepth,
  resolveOrbits,
  setOrbitSettings,
  showOrbitPanel,
  toRadians,
  useOrbitSettings,
  type ResolvedOrbits,
} from '@/orbitControls';

// EDIT GUIDE: Replace this path only if you want to use a different cutout image.
const heroImage = '/images/Hero-Cutout.png';

// EDIT GUIDE: Background circles — the page's only gradient element.
// Each circle is an OPAQUE disc: its centre keeps `color` and its edge becomes `pageBackground`, easing
// smoothly between the two (the maths lives in circleGradient() below — never write a gradient here).
// The layer scrolls WITH the page: `top` is the distance from the very top of the document in vh
// (100vh = one screen), so anything under ~100vh belongs to the hero, ~320vh to Philosophy, etc.
// `left` is a share of the page width, `size` is the diameter.
const backgroundCircles = [
  { top: '34vh', left: '74%', size: 'min(76vw, 1150px)', color: '#1d4a8a' },
  { top: '140vh', left: '12%', size: 'min(58vw, 780px)', color: '#183d74' },
  { top: '214vh', left: '84%', size: 'min(44vw, 620px)', color: '#163667' },
  { top: '320vh', left: '76%', size: 'min(64vw, 900px)', color: '#1d4a8a' },
  { top: '420vh', left: '14%', size: 'min(50vw, 700px)', color: '#163667' },
];

// EDIT GUIDE: the single colour every circle fades INTO at its edge. It is also the page colour
// (:root / body / .site-shell in index.css) — keep these in sync or the rims will show.
const pageBackground = '#0d1321';

const hexToRgb = (hex: string): [number, number, number] => {
  const int = parseInt(hex.replace('#', ''), 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
};

// Builds one circle's gradient: the centre stays exactly `color`, and the rim lands on `pageBackground`.
// The COLOUR is interpolated at full opacity (no alpha fade), so the edge is literally the background value
// and the disc dissolves into the page with no halo, no grey banding and no seam where circles overlap.
// `closest-side` is required: it puts the 100% stop on the inscribed circle, i.e. on the border-radius edge.
const circleGradient = (color: string, steps = 16) => {
  const from = hexToRgb(color);
  const to = hexToRgb(pageBackground);
  const stops = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const ease = (1 - Math.cos(Math.PI * t)) / 2; // 0 at the centre -> 1 at the edge, flat at both ends
    const rgb = from.map((channel, c) => Math.round(channel + (to[c] - channel) * ease));
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]}) ${(t * 100).toFixed(1)}%`;
  });
  return `radial-gradient(circle closest-side at center, ${stops.join(', ')})`;
};

// EDIT GUIDE: The visible portfolio text is written directly in this file.
// Change title/description/tags below to update the work cards without touching layout code.
const projects = [
  { year: '2026', title: 'Case Study 1', description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.', tags: ['Branding', 'Visualization'], image: 'https://images.pexels.com/photos/7457918/pexels-photo-7457918.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  { year: '2025', title: "Case Study 2", description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.', tags: ['Branding', 'Logo'], image: 'https://images.pexels.com/photos/9488841/pexels-photo-9488841.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
  { year: '2024', title: 'Case Study 3', description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.', tags: ['Motion Graphics', 'Advertisement'], image: 'https://images.pexels.com/photos/8512440/pexels-photo-8512440.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' },
];

// EDIT GUIDE: Change only the label text here if you want to rename the side navigation items.
const sections = [
  { id: 'top', label: 'Intro' },
  { id: 'about', label: 'About' },
  { id: 'case-studies', label: 'Case Studies' },
  { id: 'philosophy', label: 'Philosophy' },
  { id: 'archive', label: 'Archive' },
  { id: 'contact', label: 'Contact' },
];

const brands = ['YouTube', 'Amazon', 'Google', 'Spotify', 'YouTube', 'Amazon', 'Google', 'Spotify'];

function App() {
  const [activeSection, setActiveSection] = useState('top');

  useEffect(() => {
    const observedSections = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => Boolean(element));
    const observer = new IntersectionObserver((entries) => {
      const visibleEntry = entries.find((entry) => entry.isIntersecting);
      if (visibleEntry) setActiveSection(visibleEntry.target.id);
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    observedSections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <main className="site-shell">
      <div className="background-circles" aria-hidden="true">
        {backgroundCircles.map((circle, index) => (
          <span
            key={index}
            className="background-circle"
            style={{
              top: circle.top,
              left: circle.left,
              width: circle.size,
              height: circle.size,
              background: circleGradient(circle.color),
            } as CSSProperties}
          />
        ))}
      </div>
      <aside className="side-nav" aria-label="Section navigation">
        <button className="side-mark" onClick={() => scrollTo('top')} aria-label="Back to introduction">SB<span>.</span></button>
        <div className="side-links">
          {sections.map((section, index) => (
            <button key={section.id} className={activeSection === section.id ? 'side-link active' : 'side-link'} onClick={() => scrollTo(section.id)}>
              <span>{String(index + 1).padStart(2, '0')}</span><em>{section.label}</em>
            </button>
          ))}
        </div>
        <span className="side-year">2026</span>
      </aside>

      {/* EDIT GUIDE: Hero text can be edited directly inside this section. */}
      <section className="hero section-pad" id="top">
        <div className="hero-copy">
          <p className="eyebrow">Portfolio / Senior Visualizer</p>
          <h1>Sourav Barua</h1>
          <h2>Senior Visualizer / Art Direction</h2>
          <p className="hero-intro">Form is never neutral. I design with the weight of meaning — not just the grammar of aesthetics.</p>
        </div>
        <HeroPortrait />
        <button className="scroll-cue" onClick={() => scrollTo('about')}>Scroll <ArrowDown size={18} /></button>
      </section>

      <section className="about section-pad split-section" id="about">
        <div className="section-image portrait-secondary"><img src={heroImage} alt="Portrait of Sourav Barua" /></div>
        <div className="section-copy">
          <p className="section-index">01 / About</p>
          <h2>About <span>Me</span></h2>
          <h3>I'm Sourav Barua, a Senior Visualizer working across visual communication, brand, campaign, motion and experience.</h3>
          <p>My background in English and visual communication has shaped the way I work: I think through language, then solve through images.</p>
          <p>Currently, I work at Dekko ISHO Group, where I work across corporate brand communication, campaigns and experiences.</p>
          <p className="location">Based in Dhaka · Working across disciplines</p>
        </div>
      </section>

      <section className="work section-pad" id="case-studies">
        <div className="section-heading"><p className="section-index">02 / Selected work</p><h2>Case Studies</h2><p>A dissection of my works across brand, campaign, digital, motion and experience.</p></div>
        <div className="project-grid">{projects.map((project) => <ProjectCard key={project.year} project={project} />)}</div>
      </section>

      <section className="brand-band" aria-label="Brands I have worked with">
        <div className="brand-track">{brands.map((brand, index) => <span key={`${brand}-${index}`}><i>{brand === 'YouTube' ? '▶' : brand === 'Spotify' ? '◉' : brand === 'Amazon' ? 'a' : 'G'}</i>{brand}</span>)}</div>
        <p>Brands I have worked with</p>
        <div className="brand-track reverse">{brands.slice().reverse().map((brand, index) => <span key={`${brand}-${index}-reverse`}><i>{brand === 'YouTube' ? '▶' : brand === 'Spotify' ? '◉' : brand === 'Amazon' ? 'a' : 'G'}</i>{brand}</span>)}</div>
      </section>

      <section className="philosophy section-pad split-section" id="philosophy">
        <div className="section-image portrait-secondary"><img src={heroImage} alt="Sourav Barua in profile" /></div>
        <div className="section-copy"><p className="section-index">03 / Point of view</p><h2>Philosophy</h2><h3>The work is never finished.</h3><p>Plato argued that what we see are only shadows of real things.</p><p>I try to look past the silhouette — toward the idea underneath it.</p><p>The work is never finished.<br />It is only submitted.</p></div>
      </section>

      <section className="archive section-pad" id="archive">
        <div className="section-heading"><p className="section-index">04 / The archive</p><h2>Archive</h2><p>A selection of work across brand, campaign, digital, motion and experience.</p></div>
        <div className="project-grid">{projects.map((project) => <ProjectCard key={`archive-${project.year}`} project={project} />)}</div>
      </section>

      <footer className="footer section-pad" id="contact">
        <div><p className="section-index">05 / Start a conversation</p><h2>Have an idea<br /><span>in mind?</span></h2></div>
        <a className="contact-link" href="mailto:hello@souravbarua.com">hello@souravbarua.com <ArrowUpRight size={24} /></a>
        <div className="footer-bottom"><span>© 2026 Sourav Barua</span><button onClick={() => scrollTo('top')}>Back to top <ArrowUpRight size={16} /></button></div>
      </footer>
    </main>
  );
}

type Project = (typeof projects)[number];

// EDIT GUIDE (HERO CUTOUT + ORBITS):
// You almost certainly do NOT need to touch this file to change the orbits.
// Every knob — where the rings are centred, how big they are, how fast they
// spin, how the head's lean is applied and the camera distance — lives in
// src/orbitControls.ts, which is written in plain English. The walk-through is
// ORBIT-CUSTOMIZATION.md at the repo root.
//
// What this file does:
//   1. .hero-stage is ONE box whose shape always matches the PNG (the aspect
//      ratio is read from the file), so the orbit centre is a percentage of the
//      image itself and can never drift off the head.
//   2. A ResizeObserver measures that box's real width in CSS pixels and hands
//      it to resolveOrbits(); orbitControls.ts stores every size as a % of that
//      width, so the rings keep their proportions on any screen.
//   3. The crown position, the head's 6.6° lean and the camera distance are
//      published to the CSS as --head-x / --head-y / --head-tilt / --perspective.
//
// Re-measuring the crown by hand: add ?headDebug to the URL and click the middle
// of the head. The click writes the new percentages into the live settings.
// Tuning every number live: add ?orbitPanel to the URL.
const headDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('headDebug');

const roundToOneDecimal = (value: number) => Math.round(value * 10) / 10;

function HeroPortrait() {
  const imageRef = useRef<HTMLImageElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState<number | null>(null);
  const [photoWidth, setPhotoWidth] = useState(0);
  const settings = useOrbitSettings();
  const orbits = useMemo(() => resolveOrbits(settings, photoWidth), [settings, photoWidth]);

  const measureImage = (image: HTMLImageElement | null) => {
    if (image && image.naturalWidth && image.naturalHeight) setAspect(image.naturalWidth / image.naturalHeight);
  };

  // Covers the case where the image was already cached and finished loading before React attached onLoad.
  useEffect(() => { measureImage(imageRef.current); }, []);

  // PLAIN ENGLISH: this is the measurement everything else is built on. The
  // observer reports the rendered width of the cutout box in CSS pixels; every
  // ring radius, dot size and the camera distance in orbitControls.ts is a
  // percentage of this number, so resizing the window (or rotating a phone)
  // re-lays the orbits out instead of stretching them.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setPhotoWidth(entry.contentRect.width));
    observer.observe(stage);
    // ResizeObserver fires immediately, but this keeps the first paint correct too.
    setPhotoWidth(stage.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);

  const pickHead = (event: MouseEvent<HTMLDivElement>) => {
    if (!headDebug) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setOrbitSettings({
      headX: roundToOneDecimal(((event.clientX - rect.left) / rect.width) * 100),
      headY: roundToOneDecimal(((event.clientY - rect.top) / rect.height) * 100),
    });
  };

  const stageStyle = {
    ...(aspect ? { '--hero-aspect': aspect } : {}),
    '--head-x': `${settings.headX}%`,
    '--head-y': `${settings.headY}%`,
    '--head-tilt': `${settings.headTilt}deg`,
    ...(photoWidth ? { '--perspective': `${orbits.perspectivePx}px` } : {}),
  } as CSSProperties;

  const ready = Boolean(aspect) && photoWidth > 0;

  return (
    <div className="hero-portrait">
      <div ref={stageRef} className={`hero-stage${ready ? ' is-ready' : ''}${headDebug ? ' is-debug' : ''}`} style={stageStyle} onClick={pickHead}>
        <img ref={imageRef} className="hero-cutout" src={heroImage} alt="Sourav Barua looking upward" onLoad={(event) => measureImage(event.currentTarget)} />
        <OrbitingArtifacts orbits={orbits} />
      </div>
      {headDebug && (
        <div className="head-debug">
          crown: {settings.headX}% / {settings.headY}%{pickedHint(settings.headX, settings.headY)}
        </div>
      )}
      {showOrbitPanel && <OrbitControlPanel orbits={orbits} />}
    </div>
  );
}

/** Small helper for the ?headDebug read-out: have the numbers moved away from the measured crown? */
function pickedHint(headX: number, headY: number) {
  const moved = headX !== DEFAULT_SETTINGS.headX || headY !== DEFAULT_SETTINGS.headY;
  return moved ? '  (click the head to move it · Copy settings in the panel to keep it)' : '  (click the centre of the head to move it)';
}

// PLAIN ENGLISH: one ring, with the sizes already in pixels.
// Why the odd transform: the dot lives on the tilted ring plane, so after moving
// it along the ring we rotate it back by the same tilt (in reverse order) —
// that keeps every dot facing the camera instead of being squashed by the tilt.
function OrbitingArtifacts({ orbits }: { orbits: ResolvedOrbits }) {
  // The animation starts once and runs forever; the newest sizes arrive through
  // this ref, so resizing never restarts or jumps the animation.
  const orbitsRef = useRef(orbits);
  useEffect(() => { orbitsRef.current = orbits; }, [orbits]);

  // The dots are found once per ring count — they are direct children of the two orbit layers.
  const nodesRef = useRef<{ back: HTMLElement[]; front: HTMLElement[] }>({ back: [], front: [] });
  const collectNodes = (count: number) => {
    if (nodesRef.current.back.length !== count || nodesRef.current.front.length !== count) {
      nodesRef.current = {
        back: Array.from(document.querySelectorAll<HTMLElement>('[data-orbit-node-back]')),
        front: Array.from(document.querySelectorAll<HTMLElement>('[data-orbit-node-front]')),
      };
    }
    return nodesRef.current;
  };

  useEffect(() => {
    const startTime = performance.now();
    let animationFrame = 0;
    const animate = (now: number) => {
      const { rings } = orbitsRef.current;
      const { back, front } = collectNodes(rings.length);
      const seconds = (now - startTime) / 1000;
      rings.forEach((resolved, index) => {
        const backNode = back[index];
        const frontNode = front[index];
        if (!backNode || !frontNode) return;
        const { ring, radiusPx } = resolved;
        const angle = ring.startAngle + seconds * ring.speed;
        const x = Math.cos(toRadians(angle)) * radiusPx;
        const y = Math.sin(toRadians(angle)) * radiusPx;
        const depth = orbitDepth(x, y, ring.tiltX, ring.tiltY);
        // Dots on the far side of the ring are drawn a little smaller, as if further away.
        const scale = Math.min(.94, Math.max(.48, 1 + depth / 1000));
        const transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotateY(${-ring.tiltY}deg) rotateX(${-ring.tiltX}deg) scale(${scale})`;
        backNode.style.transform = transform;
        frontNode.style.transform = transform;
        backNode.style.opacity = depth < 0 ? '1' : '0';
        frontNode.style.opacity = depth >= 0 ? '1' : '0';
      });
      animationFrame = requestAnimationFrame(animate);
    };
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  // The back layer sits behind the cutout (z-index 1) and the front layer in front of it (z-index 3).
  // Both are direct children of .hero-stage so they can sandwich the image.
  return <>
    <OrbitLayer side="back" orbits={orbits} />
    <OrbitLayer side="front" orbits={orbits} />
  </>;
}

function OrbitLayer({ side, orbits }: { side: 'back' | 'front'; orbits: ResolvedOrbits }) {
  return <div className={side === 'back' ? 'head-orbits-back' : 'head-orbits-front'} aria-hidden="true">
    {orbits.rings.map((resolved) => (
      <span
        key={`${side}-${resolved.ring.name}`}
        className="orbit-plane"
        style={{
          width: resolved.spanPx,
          height: resolved.spanPx,
          transform: `translate(-50%, -50%) rotateX(${resolved.ring.tiltX}deg) rotateY(${resolved.ring.tiltY}deg)`,
        }}
      >
        <span className="orbit-ring" style={{ clipPath: side === 'back' ? resolved.backClip : resolved.frontClip }} />
        <span
          data-orbit-node-back={side === 'back' ? '' : undefined}
          data-orbit-node-front={side === 'front' ? '' : undefined}
          className="satellite"
          style={{ width: resolved.dotPx, height: resolved.dotPx, backgroundColor: resolved.ring.color, boxShadow: `0 0 ${resolved.dotPx}px ${resolved.ring.color}` }}
        />
      </span>
    ))}
  </div>;
}

function ProjectCard({ project }: { project: Project }) {
  return <article className="project-card"><div className="project-image"><img src={project.image} alt="" /><span className="year-pill">{project.year}</span><button aria-label={`View ${project.title}`} className="project-arrow"><ArrowUpRight size={22} /></button></div><h3>{project.title}</h3><p>{project.description}</p><div className="tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></article>;
}

export default App;
