import { useEffect, useRef, type RefObject } from "react";

interface FieldDot {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
}

export function PointerField({
  zoneRef,
}: {
  zoneRef: RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    let animId = 0;
    let dots: FieldDot[] = [];

    const pointer = {
      targetX: -9999,
      targetY: -9999,
      x: -9999,
      y: -9999,
      intensity: 0,
      targetIntensity: 0,
      insideZone: false,
    };

    // Multi-tone professional palette (teal, plum, warm amber, slate, subtle cobalt)
    const colors = [
      "15, 118, 110",   // Deep Teal
      "109, 40, 217",   // Muted Plum
      "217, 119, 6",    // Warm Amber
      "39, 39, 42",     // Charcoal
      "29, 78, 216",    // Restrained Cobalt
    ];

    // Wider gap (spacing = 29) + deterministic 80% density reduction
    const initGrid = (width: number, height: number) => {
      const spacing = 30;
      const next: FieldDot[] = [];
      let idx = 0;
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) {
          idx += 1;
          // Keep ~80% of dots for cleaner, wider breathing room
          if (idx % 5 === 0) continue;

          const jx = (Math.random() - 0.5) * 10;
          const jy = (Math.random() - 0.5) * 10;
          next.push({
            baseX: x + jx,
            baseY: y + jy,
            x: x + jx,
            y: y + jy,
            vx: 0,
            vy: 0,
            size: 1.55 + Math.random() * 1.25,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
      }
      dots = next;
    };

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initGrid(rect.width, rect.height);
    };

    resize();
    window.addEventListener("resize", resize);

    let idleTimer: number | null = null;

    const onWindowMouseMove = (e: MouseEvent) => {
      const zoneEl = zoneRef.current ?? parent;
      const zoneRect = zoneEl.getBoundingClientRect();
      const canvasRect = parent.getBoundingClientRect();

      const isInside =
        e.clientX >= zoneRect.left &&
        e.clientX <= zoneRect.right &&
        e.clientY >= zoneRect.top &&
        e.clientY <= zoneRect.bottom;

      if (isInside) {
        const nx = e.clientX - canvasRect.left;
        const ny = e.clientY - canvasRect.top;
        if (pointer.intensity < 0.05) {
          pointer.x = nx;
          pointer.y = ny;
        }
        pointer.targetX = nx;
        pointer.targetY = ny;
        pointer.targetIntensity = 1;
        pointer.insideZone = true;

        if (idleTimer !== null) window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          if (pointer.insideZone) {
            pointer.targetIntensity = 0.35;
          }
        }, 900);
      } else if (pointer.insideZone) {
        // Crossed outside quote area: freeze position and fade out slowly
        pointer.insideZone = false;
        pointer.targetIntensity = 0;
        if (idleTimer !== null) {
          window.clearTimeout(idleTimer);
          idleTimer = null;
        }
      }
    };

    const onDocumentMouseLeave = () => {
      pointer.insideZone = false;
      pointer.targetIntensity = 0;
    };

    window.addEventListener("mousemove", onWindowMouseMove, { passive: true });
    document.addEventListener("mouseleave", onDocumentMouseLeave);

    // Wider circular projection radius around pointer
    const CIRCLE_RADIUS = 205;

    const render = () => {
      const rect = parent.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      pointer.x += (pointer.targetX - pointer.x) * 0.2;
      pointer.y += (pointer.targetY - pointer.y) * 0.2;

      const fadeRate = pointer.targetIntensity > pointer.intensity ? 0.12 : 0.022;
      pointer.intensity += (pointer.targetIntensity - pointer.intensity) * fadeRate;

      if (pointer.intensity > 0.008) {
        const halo = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          12,
          pointer.x,
          pointer.y,
          CIRCLE_RADIUS
        );
        halo.addColorStop(0, `rgba(15, 118, 110, ${0.1 * pointer.intensity})`);
        halo.addColorStop(0.55, `rgba(109, 40, 217, ${0.06 * pointer.intensity})`);
        halo.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, CIRCLE_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          const dx = d.baseX - pointer.x;
          const dy = d.baseY - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < CIRCLE_RADIUS) {
            const falloff = Math.pow(1 - dist / CIRCLE_RADIUS, 1.3);
            const push = (1 - dist / CIRCLE_RADIUS) * 16;
            const targetX = d.baseX + (dx / (dist || 1)) * push;
            const targetY = d.baseY + (dy / (dist || 1)) * push;

            d.vx += (targetX - d.x) * 0.14;
            d.vy += (targetY - d.y) * 0.14;
            d.vx *= 0.78;
            d.vy *= 0.78;
            d.x += d.vx;
            d.y += d.vy;

            const angleToCursor = Math.atan2(dy, dx);
            const alpha = Math.min(0.82, falloff * 0.82 * pointer.intensity);

            ctx.save();
            ctx.translate(d.x, d.y);
            ctx.rotate(angleToCursor);
            ctx.fillStyle = `rgba(${d.color}, ${alpha})`;
            ctx.beginPath();
            ctx.roundRect(-d.size * 1.6, -d.size * 0.5, d.size * 3.2, d.size * 1.0, d.size);
            ctx.fill();
            ctx.restore();
          } else if (Math.abs(d.x - d.baseX) > 0.2 || Math.abs(d.y - d.baseY) > 0.2) {
            d.x += (d.baseX - d.x) * 0.12;
            d.y += (d.baseY - d.y) * 0.12;
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onWindowMouseMove);
      document.removeEventListener("mouseleave", onDocumentMouseLeave);
    };
  }, [zoneRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
