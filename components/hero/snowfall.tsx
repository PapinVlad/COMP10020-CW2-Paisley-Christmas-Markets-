"use client";

import { useEffect, useRef } from "react";

/**
 * Falling snow over the hero sky: pixelfx's weather/snow (MIT), remixed to
 * flakes only (vendor/pixelfx/fx/weather/market-snow.js), drawn live on a
 * small canvas and scaled up by a whole number with pixelated rendering.
 *
 * Decorative (aria-hidden, no pointer events). It never starts under
 * prefers-reduced-motion, stops while animations are paused (the hero's Pause
 * button sets data-motion="paused" on <html>), while the hero is off screen
 * and while the tab is hidden. The effect code is loaded only when it runs.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let raf = 0;
    let visible = true;
    let stopLoop = () => {};

    void (async () => {
      const [{ createFrame, clearFrame, createFx, composite }, snow] = await Promise.all([
        import("@/vendor/pixelfx/core/fx.js"),
        import("@/vendor/pixelfx/fx/weather/market-snow.js"),
      ]);
      if (cancelled) return;

      const host = canvas.parentElement!;
      // whole-number scale: 3 on wide screens, 2 on phones
      const scale = host.clientWidth >= 768 ? 3 : 2;
      const w = Math.ceil(host.clientWidth / scale);
      const h = Math.ceil(host.clientHeight / scale);
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w * scale}px`;
      canvas.style.height = `${h * scale}px`;

      // the effect is 320 x 180: tile it across the canvas, each tile with its own seed
      const [TW, TH] = snow.meta.size as [number, number];
      const [OX, OY] = snow.meta.origin as [number, number];
      const fxs: ReturnType<typeof createFx>[] = [];
      for (let ty = 0; ty < Math.ceil(h / TH); ty++)
        for (let tx = 0; tx < Math.ceil(w / TW); tx++)
          fxs.push(createFx(snow, { x: tx * TW + OX, y: ty * TH + OY, seed: 6 + tx * 7 + ty * 13 }));
      const frame = createFrame(w, h);
      const image = ctx.createImageData(w, h);

      let last = performance.now();
      let acc = 0;
      const step = 1 / 30; // the effect's own frame rate
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        acc += Math.min(0.1, (now - last) / 1000);
        last = now;
        if (acc < step) return;
        const dt = acc;
        acc = 0;
        clearFrame(frame);
        for (const fx of fxs) {
          fx.update(dt);
          fx.draw(frame);
        }
        composite(frame, image.data, null);
        ctx.putImageData(image, 0, 0);
      };

      const running = () => visible && !document.hidden && document.documentElement.dataset.motion !== "paused";
      const sync = () => {
        cancelAnimationFrame(raf);
        if (running()) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      io.observe(host);
      const mo = new MutationObserver(sync);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
      document.addEventListener("visibilitychange", sync);
      stopLoop = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        mo.disconnect();
        document.removeEventListener("visibilitychange", sync);
      };
      sync();
    })();

    return () => {
      cancelled = true;
      stopLoop();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" data-testid="snowfall" className="snowfall pointer-events-none absolute top-0 left-0" />;
}
