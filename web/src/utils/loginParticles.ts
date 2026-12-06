import { adjustBrightness, getLuminance, hexToRgb } from './color';

export interface LoginParticlesOptions {
  isDark: boolean;
  baseColor: string;
  accentColor: string;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface Point {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  bright: boolean;
}

function toRgbObj(hex: string): RgbColor {
  const [r, g, b] = hexToRgb(hex);
  return { r, g, b };
}

function rgba(c: RgbColor, a: number): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${a})`;
}

function lighten(c: RgbColor, k: number): RgbColor {
  return {
    r: c.r + (255 - c.r) * k,
    g: c.g + (255 - c.g) * k,
    b: c.b + (255 - c.b) * k,
  };
}

function darken(c: RgbColor, k: number): RgbColor {
  return {
    r: c.r * (1 - k),
    g: c.g * (1 - k),
    b: c.b * (1 - k),
  };
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * Initializes an interactive Canvas 2D Particle Mesh background adapted to
 * the active Config Studio theme palette, respecting prefers-reduced-motion
 * and page visibility. Returns a cleanup function.
 */
export function initLoginParticles(
  canvas: HTMLCanvasElement,
  options: LoginParticlesOptions
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const { isDark, baseColor, accentColor } = options;
  const accentRgb = toRgbObj(accentColor || '#00d2b4');
  const hoverRgb = isDark ? lighten(accentRgb, 0.22) : darken(accentRgb, 0.16);
  const safeBase = baseColor || (isDark ? '#161b22' : '#f8fafc');
  const isBaseLight = getLuminance(safeBase) > 0.55;
  const lightBase = isBaseLight ? safeBase : '#f8fafc';

  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  const prefersReducedMotion = Boolean(reducedMotionQuery?.matches);

  let rafId = 0;
  let running = true;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let points: Point[] = [];
  const mouse = { x: null as number | null, y: null as number | null };

  function initPoints() {
    const particleCount = Math.max(48, Math.min(135, Math.floor((w * h) / 14500)));
    points = [];
    for (let i = 0; i < particleCount; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(0.18, 0.45);
      points.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: rand(1.15, 2.2),
        bright: Math.random() > 0.86,
      });
    }
  }

  function resize() {
    w = Math.max(window.innerWidth || 0, document.documentElement?.clientWidth || 0);
    h = Math.max(window.innerHeight || 0, document.documentElement?.clientHeight || 0);
    dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    initPoints();
  }

  function baseBackground() {
    const g = ctx!.createLinearGradient(0, 0, w, h);
    if (isDark) {
      g.addColorStop(0, adjustBrightness(safeBase, -10));
      g.addColorStop(0.45, safeBase);
      g.addColorStop(1, adjustBrightness(safeBase, -14));
    } else {
      g.addColorStop(0, lightBase);
      g.addColorStop(0.5, adjustBrightness(lightBase, -4));
      g.addColorStop(1, lightBase);
    }
    ctx!.fillStyle = g;
    ctx!.fillRect(0, 0, w, h);

    const glow = ctx!.createRadialGradient(
      w * 0.5,
      h * 0.45,
      0,
      w * 0.5,
      h * 0.45,
      Math.max(w, h) * 0.72
    );
    if (isDark) {
      glow.addColorStop(0, rgba(accentRgb, 0.16));
      glow.addColorStop(0.45, rgba(accentRgb, 0.05));
    } else {
      glow.addColorStop(0, rgba(accentRgb, 0.1));
      glow.addColorStop(0.45, rgba(accentRgb, 0.03));
    }
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx!.fillStyle = glow;
    ctx!.fillRect(0, 0, w, h);
  }

  function updateWrap() {
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -30) p.x = w + 30;
      if (p.x > w + 30) p.x = -30;
      if (p.y < -30) p.y = h + 30;
      if (p.y > h + 30) p.y = -30;
    }
  }

  function drawDots() {
    const baseOpacity = isDark ? 0.85 : 0.55;
    const brightOpacity = isDark ? 0.98 : 0.75;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const color = isDark
        ? p.bright
          ? lighten(accentRgb, 0.48)
          : lighten(accentRgb, 0.24)
        : p.bright
        ? darken(accentRgb, 0.22)
        : darken(accentRgb, 0.08);

      ctx!.beginPath();
      ctx!.arc(p.x, p.y, p.r + (p.bright ? 0.7 : 0), 0, Math.PI * 2);
      ctx!.fillStyle = rgba(color, p.bright ? brightOpacity : baseOpacity);
      ctx!.fill();

      if (p.bright) {
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2);
        ctx!.fillStyle = rgba(accentRgb, isDark ? 0.1 : 0.06);
        ctx!.fill();
      }
    }
  }

  function drawNetwork(animate: boolean) {
    if (animate) {
      updateWrap();
    }

    const maxDist = 135;
    const lineOpacity = isDark ? 0.4 : 0.24;
    const cursorOpacity = isDark ? 0.55 : 0.35;

    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      for (let j = i + 1; j < points.length; j++) {
        const p2 = points[j];
        const dx = p1.x - p2.x;
        const dy = p1.y - p2.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < maxDist) {
          const op = (1 - d / maxDist) * lineOpacity;
          ctx!.beginPath();
          ctx!.moveTo(p1.x, p1.y);
          ctx!.lineTo(p2.x, p2.y);
          ctx!.strokeStyle = rgba(accentRgb, op);
          ctx!.lineWidth = 1;
          ctx!.stroke();
        }
      }

      if (mouse.x !== null && mouse.y !== null) {
        const mdx = p1.x - mouse.x;
        const mdy = p1.y - mouse.y;
        const md = Math.sqrt(mdx * mdx + mdy * mdy);

        if (md < 180) {
          ctx!.beginPath();
          ctx!.moveTo(p1.x, p1.y);
          ctx!.lineTo(mouse.x, mouse.y);
          ctx!.strokeStyle = rgba(hoverRgb, (1 - md / 180) * cursorOpacity);
          ctx!.lineWidth = 1;
          ctx!.stroke();
        }
      }
    }

    drawDots();
  }

  function renderStaticFrame() {
    if (!ctx) return;
    baseBackground();
    drawNetwork(false);
  }

  function draw() {
    if (!running || !ctx) return;
    if (document.visibilityState === 'hidden') {
      rafId = 0;
      return;
    }
    baseBackground();
    drawNetwork(true);
    rafId = requestAnimationFrame(draw);
  }

  const onMouseMove = (e: MouseEvent) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  };
  const onMouseOut = () => {
    mouse.x = null;
    mouse.y = null;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (e.touches && e.touches.length > 0) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
    }
  };
  const onTouchEnd = () => {
    mouse.x = null;
    mouse.y = null;
  };
  const onResize = () => {
    resize();
    if (prefersReducedMotion) {
      renderStaticFrame();
    }
  };
  const onVisibilityChange = () => {
    if (!running || prefersReducedMotion) return;
    if (document.visibilityState === 'hidden') {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!rafId) {
      rafId = requestAnimationFrame(draw);
    }
  };

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!prefersReducedMotion) {
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mouseout', onMouseOut, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
  }

  resize();
  if (prefersReducedMotion) {
    renderStaticFrame();
  } else {
    rafId = requestAnimationFrame(draw);
  }

  return () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (!prefersReducedMotion) {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseout', onMouseOut);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    }
  };
}
