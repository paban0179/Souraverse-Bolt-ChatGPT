import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';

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
// The cutout image and the orbit layers now live inside ONE box (.hero-stage in CSS).
// That box always has exactly the same shape as the PNG (its aspect ratio is read from the file),
// so the orbit centre is a simple percentage of the image itself and can never drift off the head.
//
// To place the orbit centre on the head:
//   1. Run the site and add ?headDebug to the URL (for example http://localhost:5173/?headDebug).
//   2. Click the middle of the head. The orbit jumps there and a label shows the two values.
//   3. Copy those two values into --head-x and --head-y on .hero-stage in the CSS.
// You only do this once. The same values work on desktop and mobile.
const headDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('headDebug');

function HeroPortrait() {
  const imageRef = useRef<HTMLImageElement>(null);
  const [aspect, setAspect] = useState<number | null>(null);
  const [pickedHead, setPickedHead] = useState<{ x: number; y: number } | null>(null);

  const measureImage = (image: HTMLImageElement | null) => {
    if (image && image.naturalWidth && image.naturalHeight) setAspect(image.naturalWidth / image.naturalHeight);
  };

  // Covers the case where the image was already cached and finished loading before React attached onLoad.
  useEffect(() => { measureImage(imageRef.current); }, []);

  const pickHead = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!headDebug) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPickedHead({
      x: Math.round(((event.clientX - rect.left) / rect.width) * 1000) / 10,
      y: Math.round(((event.clientY - rect.top) / rect.height) * 1000) / 10,
    });
  };

  const stageStyle = {
    ...(aspect ? { '--hero-aspect': aspect } : {}),
    ...(pickedHead ? { '--head-x': `${pickedHead.x}%`, '--head-y': `${pickedHead.y}%` } : {}),
  } as CSSProperties;

  return (
    <div className="hero-portrait">
      <div className={`hero-stage${aspect ? ' is-ready' : ''}${headDebug ? ' is-debug' : ''}`} style={stageStyle} onClick={pickHead}>
        <img ref={imageRef} className="hero-cutout" src={heroImage} alt="Sourav Barua looking upward" onLoad={(event) => measureImage(event.currentTarget)} />
        <OrbitingArtifacts />
      </div>
      {headDebug && <div className="head-debug">{pickedHead ? `--head-x: ${pickedHead.x}%;  --head-y: ${pickedHead.y}%;` : 'Click the centre of the head'}</div>}
    </div>
  );
}

type OrbitConfig = { radius: number; speed: number; angle: number; tiltX: number; tiltY: number; color: string; size: number };

// EDIT GUIDE: These are the three orbit rings around the hero's head.
// radius = ring size, speed = rotation speed, angle = starting point.
// tiltX/tiltY = ring angle. Change one value at a time to adjust the perspective.
// The orbit center is controlled in CSS by --head-x and --head-y on .hero-stage.
// The orbit size on small screens is controlled in CSS by --orbit-scale on .hero-stage.
const orbitConfigs: OrbitConfig[] = [
  { radius: 250, speed: 0.018, angle: 0, tiltX: 64, tiltY: -8, color: '#54a0ff', size: 11 },
  { radius: 195, speed: -0.012, angle: 1.8, tiltX: 58, tiltY: 12, color: '#ffcf56', size: 17 },
  { radius: 250, speed: 0.008, angle: 3.7, tiltX: 68, tiltY: -18, color: '#ff6b9a', size: 23 },
];

const toRadians = (degrees: number) => degrees * Math.PI / 180;

// How far a point on the ring (x, y measured from the ring centre, before tilt) sits toward the viewer.
// Positive = in front of the head, negative = behind it. This matches the CSS transform order
// used on the ring: rotateX(tiltX) rotateY(tiltY).
const orbitDepth = (x: number, y: number, tiltX: number, tiltY: number) => {
  const tx = toRadians(tiltX);
  const ty = toRadians(tiltY);
  return y * Math.sin(tx) - x * Math.sin(ty) * Math.cos(tx);
};

// Cuts a ring in half along the line where its depth is zero, so the far half is drawn behind
// the head and the near half is drawn in front of it.
const halfRingClip = ({ radius, tiltX, tiltY }: OrbitConfig, side: 'back' | 'front') => {
  const tx = toRadians(tiltX);
  const ty = toRadians(tiltY);
  const lineX = Math.sin(tx);
  const lineY = Math.sin(ty) * Math.cos(tx);
  const length = Math.hypot(lineX, lineY) || 1;
  const ux = lineX / length;
  const uy = lineY / length;
  const sign = side === 'front' ? 1 : -1;
  const nx = (-uy) * sign;
  const ny = ux * sign;
  const reach = radius * 2 + 4;
  const points = [
    [radius + ux * reach, radius + uy * reach],
    [radius - ux * reach, radius - uy * reach],
    [radius - ux * reach + nx * reach, radius - uy * reach + ny * reach],
    [radius + ux * reach + nx * reach, radius + uy * reach + ny * reach],
  ];
  return `polygon(${points.map(([px, py]) => `${px.toFixed(1)}px ${py.toFixed(1)}px`).join(', ')})`;
};

function OrbitingArtifacts() {
  useEffect(() => {
    const startTime = performance.now();
    const backOrbitNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-orbit-node-back]'));
    const frontOrbitNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-orbit-node-front]'));
    let animationFrame = 0;
    const animate = (now: number) => {
      const elapsed = now - startTime;
      orbitConfigs.forEach((config, index) => {
        const backNode = backOrbitNodes[index];
        const frontNode = frontOrbitNodes[index];
        if (!backNode || !frontNode) return;
        const angle = config.angle + elapsed * config.speed / 65;
        const x = Math.cos(angle) * config.radius;
        const y = Math.sin(angle) * config.radius;
        const depth = orbitDepth(x, y, config.tiltX, config.tiltY);
        const scale = Math.min(.94, Math.max(.48, 1 + depth / 1000));
        // Counter-rotation (reverse order of the ring's rotation) keeps each dot facing the viewer.
        const transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotateY(${-config.tiltY}deg) rotateX(${-config.tiltX}deg) scale(${scale})`;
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
    <OrbitLayer side="back" />
    <OrbitLayer side="front" />
  </>;
}

function OrbitLayer({ side }: { side: 'back' | 'front' }) {
  return <div className={side === 'back' ? 'head-orbits-back' : 'head-orbits-front'} aria-hidden="true">
    {orbitConfigs.map((config, index) => (
      <span
        key={`${side}-${index}`}
        className="orbit-plane"
        style={{ width: config.radius * 2, height: config.radius * 2, transform: `translate(-50%, -50%) rotateX(${config.tiltX}deg) rotateY(${config.tiltY}deg)` }}
      >
        <span className="orbit-ring" style={{ clipPath: halfRingClip(config, side) }} />
        <span
          data-orbit-node-back={side === 'back' ? '' : undefined}
          data-orbit-node-front={side === 'front' ? '' : undefined}
          className="satellite"
          style={{ width: config.size, height: config.size, backgroundColor: config.color, boxShadow: `0 0 ${config.size}px ${config.color}` }}
        />
      </span>
    ))}
  </div>;
}

function ProjectCard({ project }: { project: Project }) {
  return <article className="project-card"><div className="project-image"><img src={project.image} alt="" /><span className="year-pill">{project.year}</span><button aria-label={`View ${project.title}`} className="project-arrow"><ArrowUpRight size={22} /></button></div><h3>{project.title}</h3><p>{project.description}</p><div className="tags">{project.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></article>;
}

export default App;
