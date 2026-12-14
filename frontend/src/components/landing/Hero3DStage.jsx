import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../context/ThemeContext";

/**
 * Interactive 3D projected workforce-signal constellation on HTML Canvas.
 * Projects a Fibonacci lattice sphere in 3D space with pointer parallax
 * and automatic static fallback when motion is paused or reduced.
 */
export function SignalConstellation3D({ paused = false }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ rx: 0.22, ry: 0.15 });
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reduceMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    const nodeCount = 46;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const points = Array.from({ length: nodeCount }, (_, i) => {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      return {
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        highlight: i % 7 === 0,
      };
    });

    let rafId = 0;
    let angleY = 0;

    function resize() {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.round(rect?.width || 560));
      const h = Math.max(260, Math.round(rect?.height || 420));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame() {
      const width = canvas.clientWidth || 560;
      const height = canvas.clientHeight || 420;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const radius = Math.min(width, height) * 0.36;
      const cosY = Math.cos(angleY + pointerRef.current.ry);
      const sinY = Math.sin(angleY + pointerRef.current.ry);
      const cosX = Math.cos(pointerRef.current.rx);
      const sinX = Math.sin(pointerRef.current.rx);

      const projected = points.map((pt) => {
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;
        const depth = (z2 + 1.5) / 2.5;
        return {
          sx: cx + x1 * radius * (0.85 + depth * 0.25),
          sy: cy + y2 * radius * (0.85 + depth * 0.25),
          depth,
          highlight: pt.highlight,
        };
      });

      const isDark = resolvedTheme === "dark";
      const lineRgb = isDark ? "96, 165, 250" : "37, 99, 235";
      const accentRgb = isDark ? "147, 197, 253" : "29, 78, 216";

      for (let i = 0; i < projected.length; i += 1) {
        for (let j = i + 1; j < projected.length; j += 1) {
          const a = projected[i];
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < radius * 0.62) {
            const alpha = (1 - dist / (radius * 0.62)) * Math.min(a.depth, b.depth) * (isDark ? 0.32 : 0.24);
            ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      projected
        .sort((a, b) => a.depth - b.depth)
        .forEach((p) => {
          const dotRadius = p.highlight ? 3.6 * p.depth : 2.1 * p.depth;
          const alpha = 0.25 + p.depth * 0.7;
          ctx.fillStyle = p.highlight
            ? `rgba(${accentRgb}, ${Math.min(1, alpha + 0.15).toFixed(2)})`
            : `rgba(${lineRgb}, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, Math.max(1.2, dotRadius), 0, Math.PI * 2);
          ctx.fill();
        });
    }

    function loop() {
      if (!paused && !reduceMotion) {
        angleY += 0.0038;
      }
      drawFrame();
      if (!paused && !reduceMotion) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerRef.current.ry = nx * 0.65;
      pointerRef.current.rx = 0.22 - ny * 0.45;
      if (paused || reduceMotion) drawFrame();
    }

    resize();
    drawFrame();
    if (!paused && !reduceMotion) {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointerMove);
    };
  }, [paused, resolvedTheme]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D workforce signal constellation"
      className="w-full h-full block pointer-events-auto cursor-grab active:cursor-grabbing"
    />
  );
}

/**
 * 3D perspective tilt glassmorphic container staying strictly on GPU transform.
 */
export function Tilt3DGlassStage({ children, className = "" }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  function handleMove(e) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Number((-py * 5.5).toFixed(2)),
      ry: Number((px * 6.5).toFixed(2)),
    });
  }

  return (
    <div
      className={`sahay-3d-stage ${className}`}
      onPointerMove={handleMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      <div
        className="sahay-3d-layer"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
