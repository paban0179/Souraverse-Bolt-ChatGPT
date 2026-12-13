export function mountOpening(canvas: HTMLCanvasElement, light: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const field = document.createElement('canvas');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let w = 1, h = 1, frame = 0, previous = 0, time = 0;
  let visible = true;
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx!.setTransform(dpr,0,0,dpr,0,0);
    field.width=canvas.width;field.height=canvas.height;
    const bg=field.getContext('2d')!;bg.scale(dpr,dpr);
    let seed=197;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<12000;i++){
      const t=rand()*2-1,noise=(rand()+rand()+rand()-1.5);
      const x=w*(.79+t*.94+noise*(.006+.035*t*t));
      const y=h*(.58-.22*t+.34*t*t+noise*(.012+.16*t*t)+Math.sin(t*9+i%7)*.009);
      bg.fillStyle=light?'#57548b':i%11===0?'#c4af91':'#98a2ee';
      bg.globalAlpha=(.1+rand()*.56)*(.45+.55*Math.cos(t*3)**2);
      bg.fillRect(x,y,.5+rand()*1.2,.6+rand()*.6);
    }
    paint();
  }
  function paint(){
    const c=ctx!;c.clearRect(0,0,w,h);c.drawImage(field,0,0,w,h);
    for(let j=0;j<180;j++){
      const t=((j*.618034+time*.036)%1)*2-1;
      const spread=Math.sin(j*27.3)*(.004+.06*t*t);
      c.fillStyle=light?'#545477':'#a5a9ed';
      c.globalAlpha=.23+.19*Math.sin(j+time);
      c.fillRect(w*(.79+.94*t),h*(.58-.22*t+.34*t*t+spread),1.4,1);
    }
    c.globalAlpha = 1;
  }

  function animate(now: number) {
    time += Math.min(.05, (now - previous) / 1000);
    previous = now;
    paint();
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = performance.now();
    paint();
    if (visible && !document.hidden && !still.matches) frame = requestAnimationFrame(animate);
  }

  const resizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  resizeObserver.observe(canvas);
  visibilityObserver.observe(canvas);
  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  resize();
  sync();
  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    still.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
  };
}