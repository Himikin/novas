import { useEffect, useRef } from 'react';

interface BurstStar {
  el: HTMLDivElement;
  x: number;
  y: number;
  born: number;
  vx: number;
  vy: number;
  spin: number;
}

export default function StarField() {
  const layerRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstStar[]>([]);
  const rafRef = useRef(0);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    // Ambient shooting stars
    const spawn = () => {
      if (!layerRef.current) return;
      const star = document.createElement('div');
      const dur = 2.2 + Math.random() * 2.5;
      star.style.cssText = `
        position:absolute;
        left:${Math.random() * 90}%; top:${Math.random() * 40}%;
        width:${60 + Math.random() * 90}px; height:1.5px;
        background:linear-gradient(90deg, rgba(255,255,255,0), rgba(0,229,255,0.9), rgba(255,255,255,0));
        border-radius:9999px; transform:rotate(24deg);
        animation:shoot ${dur}s linear forwards; opacity:0;`;
      layerRef.current.appendChild(star);
      window.setTimeout(() => star.remove(), dur * 1000);
      timer = window.setTimeout(spawn, 1800 + Math.random() * 3500);
    };
    let timer = window.setTimeout(spawn, 1200);

    // Click bursts
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, input, a, textarea, canvas, [data-no-burst]')) return;
      const host = document.createElement('div');
      host.style.cssText = 'position:absolute; pointer-events:none;';
      host.style.left = `${e.clientX}px`;
      host.style.top = `${e.clientY}px`;
      host.style.position = 'fixed';
      document.body.appendChild(host);

      const stars: BurstStar[] = [];
      for (let i = 0; i < 7; i++) {
        const el = document.createElement('div');
        const size = 6 + Math.random() * 8;
        el.textContent = '✦';
        el.style.cssText = `position:absolute; color:hsl(${185 + Math.random() * 60} 95% 70%); font-size:${size}px; text-shadow:0 0 8px rgba(0,229,255,0.8); transform:translate(-50%,-50%);`;
        host.appendChild(el);
        const angle = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
        stars.push({
          el,
          x: 0, y: 0,
          vx: Math.cos(angle) * (1.4 + Math.random() * 1.6),
          vy: Math.sin(angle) * (1.4 + Math.random() * 1.6) - 1.2,
          spin: Math.random() * 0.3 - 0.15,
          born: performance.now(),
        });
      }

      const record: BurstStar[] = stars.map((s) => ({ ...s, el: s.el, x: s.x, y: s.y, born: s.born, vx: s.vx, vy: s.vy, spin: s.spin }));
      burstsRef.current.push(...record.map((s, i) => ({ ...s, el: stars[i].el })));
      window.setTimeout(() => {
        host.remove();
        burstsRef.current = burstsRef.current.filter((s) => !stars.some((st) => st.el === s.el));
      }, 1600);
    };
    window.addEventListener('pointerdown', onDown);

    // Physics loop for burst stars
    const tick = () => {
      const now = performance.now();
      burstsRef.current.forEach((s) => {
        const age = (now - s.born) / 1000;
        if (age > 1.6) return;
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.05;
        s.el.style.transform = `translate(calc(-50% + ${s.x}px), calc(-50% + ${s.y}px)) rotate(${age * s.spin * 360}deg) scale(${Math.max(0, 1 - age / 1.6)})`;
        s.el.style.opacity = String(Math.max(0, 1 - age / 1.6));
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onDown);
      cancelAnimationFrame(rafRef.current);
      layer.querySelectorAll('div').forEach((d) => d.remove());
    };
  }, []);

  return <div ref={layerRef} className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden />;
}
