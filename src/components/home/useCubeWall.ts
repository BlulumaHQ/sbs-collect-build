import { useMemo, type RefObject } from "react";

/**
 * The SBS cube wall: the hero area tiled with isometric cubes (three rhombi each, like the logo).
 * close() snaps the tiles in from the middle outwards, open() lets them drop away again.
 * Geometry and colours match the static CSS wall in styles.css (.sbs-hero-wall), which the server
 * sends so the wall is there before any script runs.
 */
const COLORS = ["#b01c36", "#2a2a2d", "#161618"]; // top, left, right
const side = () => (window.innerWidth < 1024 ? 44 : 72);

interface Tile {
  cx: number;
  cy: number;
  pts: [number, number][];
  c: number;
  d: number;
}

const back = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export function useCubeWall(ref: RefObject<HTMLCanvasElement | null>) {
  return useMemo(() => {
    let raf = 0;
    const setup = () => {
      const cv = ref.current;
      const ctx = cv?.getContext("2d");
      if (!cv || !ctx) return null;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = side();
      const hw = (Math.sqrt(3) / 2) * s;
      const far = Math.hypot(w / 2, h / 2) || 1;
      const tiles: Tile[] = [];
      for (let r = 0; r * 1.5 * s - s < h; r++)
        for (let x = r % 2 ? hw : 0; x - hw < w; x += 2 * hw) {
          const y = r * 1.5 * s;
          const faces: [number, number][][] = [
            [[x, y], [x - hw, y - s / 2], [x, y - s], [x + hw, y - s / 2]],
            [[x, y], [x, y + s], [x - hw, y + s / 2], [x - hw, y - s / 2]],
            [[x, y], [x + hw, y - s / 2], [x + hw, y + s / 2], [x, y + s]],
          ]; // prettier-ignore
          faces.forEach((pts, c) => {
            const cx = pts.reduce((a, p) => a + p[0], 0) / 4;
            const cy = pts.reduce((a, p) => a + p[1], 0) / 4;
            tiles.push({ cx, cy, pts, c, d: Math.hypot(cx - w / 2, cy - h / 2) / far + c * 0.05 });
          });
        }
      return { ctx, w, h, tiles };
    };
    const paint = (g: NonNullable<ReturnType<typeof setup>>, scale: (t: Tile) => number) => {
      g.ctx.clearRect(0, 0, g.w, g.h);
      for (const t of g.tiles) {
        const k = scale(t);
        if (k <= 0.01) continue;
        const z = k * 1.015; // hides hairlines between neighbours
        g.ctx.fillStyle = COLORS[t.c] ?? "#111";
        g.ctx.beginPath();
        t.pts.forEach(([x, y], i) => {
          const X = t.cx + (x - t.cx) * z;
          const Y = t.cy + (y - t.cy) * z;
          if (i) g.ctx.lineTo(X, Y);
          else g.ctx.moveTo(X, Y);
        });
        g.ctx.fill();
      }
    };
    const run = (dur: number, delay: number, closing: boolean) =>
      new Promise<void>((done) => {
        cancelAnimationFrame(raf);
        const g = setup();
        if (!g) return done();
        const start = performance.now() + delay * 1000;
        const each = 0.45;
        const frame = (now: number) => {
          const p = Math.min(1, Math.max(0, (now - start) / (dur * 1000)));
          paint(g, (t) => {
            const k = Math.min(1, Math.max(0, (p - (t.d / 1.1) * (1 - each)) / each));
            return closing ? (k ? back(k) : 0) : 1 - k * k;
          });
          if (p < 1) raf = requestAnimationFrame(frame);
          else {
            if (!closing) g.ctx.clearRect(0, 0, g.w, g.h);
            done();
          }
        };
        if (!closing) paint(g, () => 1);
        raf = requestAnimationFrame(frame);
        // a background tab gets no frames: never leave the wall closed
        setTimeout(done, (dur + delay) * 1000 + 1500);
      });
    return {
      fill: () => {
        const g = setup();
        if (g) paint(g, () => 1);
      },
      close: (dur: number) => run(dur, 0, true),
      open: (dur: number, delay = 0) => run(dur, delay, false),
    };
  }, [ref]);
}
