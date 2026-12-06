import type { Play, Point } from "./playbook";

export const basket: Point = [50, 13];
export type Path = { from: Point; to: Point; via?: Point };
export type Route = Path & { kind: "pass" | "move" | "dribble" | "shot" };
export interface Diagram {
  players: (Path & { id: number })[];
  routes: Route[];
  ball: Path & { kind: "hold" | "pass" | "dribble" | "shot" };
}
export const playerLabel = (id: number) => (id > 0 ? String(id) : "×" + -id);
const withBall = ([x, y]: Point): Point => [x + (x > 89 ? -2.9 : 2.9), y + 1.3];

export function diagramsFor(play: Play): Diagram[] {
  const positions = new Map<number, Point>();
  play.attack.forEach((p, i) => positions.set(i + 1, p));
  play.defense?.forEach((p, i) => positions.set(-i - 1, p));
  let holder = 1;
  return play.steps.map((step) => {
    const before = new Map(positions);
    const paths = new Map<number, Path>();
    const routes: Route[] = [];
    for (const action of step.actions) {
      if (action.kind !== "move") continue;
      const path = {
        from: before.get(action.player)!,
        to: action.to,
        via: action.via,
      };
      paths.set(action.player, path);
      positions.set(action.player, action.to);
      const passing = step.actions.some((a) => a.kind === "pass");
      routes.push({
        ...path,
        kind: action.player === holder && !passing ? "dribble" : "move",
      });
    }
    const start = before.get(holder)!,
      end = positions.get(holder)!;
    const ballPath = paths.get(holder);
    let ball: Diagram["ball"] = {
      from: withBall(start),
      to: withBall(end),
      via: ballPath?.via && withBall(ballPath.via),
      kind: ballPath ? "dribble" : "hold",
    };
    for (const action of step.actions) {
      if (action.kind === "pass") {
        const dest = positions.get(action.to)!;
        ball = { from: withBall(start), to: withBall(dest), kind: "pass" };
        routes.push({ from: start, to: dest, kind: "pass" });
        holder = action.to;
      } else if (action.kind === "shot") {
        ball = { from: withBall(end), to: basket, kind: "shot" };
        routes.push({ from: end, to: basket, kind: "shot" });
      }
    }
    return {
      ball,
      routes,
      players: [...before].map(([id, from]) => ({
        id,
        from,
        to: positions.get(id)!,
        via: paths.get(id)?.via,
      })),
    };
  });
}

const length = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export function pointOn(path: Path, progress: number): Point {
  let { from, to } = path;
  if (path.via) {
    const a = length(from, path.via),
      b = length(path.via, to);
    const ratio = a / (a + b);
    if (progress < ratio && a > 0) {
      to = path.via;
      progress /= ratio;
    } else if (b > 0) {
      from = path.via;
      progress = (progress - ratio) / (1 - ratio);
    }
  }
  return [
    from[0] + (to[0] - from[0]) * progress,
    from[1] + (to[1] - from[1]) * progress,
  ];
}

export const diagramDuration = 1000;
export function diagramProgress(elapsed: number) {
  const t = Math.min(1, Math.max(0, elapsed / diagramDuration));
  return t * t * (3 - 2 * t);
}

// Both views use the same paths, colours and board coordinates.
export function drawRoutes(ctx: CanvasRenderingContext2D, routes: Route[]) {
  for (const r of routes) {
    const start = r.from,
      end = r.to;
    const first = r.via ?? end,
      last = r.via ?? start;
    const a = Math.atan2(first[1] - start[1], first[0] - start[0]);
    const b = Math.atan2(end[1] - last[1], end[0] - last[0]);
    const padding = Math.min(3.6, length(start, end) * 0.17);
    const tx = end[0] - Math.cos(b) * padding,
      ty = end[1] - Math.sin(b) * padding;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ctx.fillStyle =
      r.kind === "pass" || r.kind === "shot" ? "#63330e" : "#1f3830";
    ctx.lineWidth = 0.68;
    if (r.kind === "pass" || r.kind === "shot") ctx.setLineDash([1.45, 1.35]);
    const sx = start[0] + Math.cos(a) * padding,
      sy = start[1] + Math.sin(a) * padding;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    if (r.kind === "dribble") {
      const route = {
        from: [sx, sy] as Point,
        to: [tx, ty] as Point,
        via: r.via,
      };
      const distance = r.via
        ? length(route.from, r.via) + length(r.via, route.to)
        : length(route.from, route.to);
      const waves = Math.max(2, Math.round(distance / 4));
      for (let i = 1; i <= waves * 8; i++) {
        const t = i / (waves * 8),
          p = pointOn(route, t),
          prev = pointOn(route, Math.max(0, t - 0.01));
        const angle = Math.atan2(p[1] - prev[1], p[0] - prev[0]);
        const offset = Math.sin(t * waves * Math.PI * 2) * 0.58;
        ctx.lineTo(
          p[0] - Math.sin(angle) * offset,
          p[1] + Math.cos(angle) * offset,
        );
      }
    } else {
      if (r.via) ctx.lineTo(r.via[0], r.via[1]);
      ctx.lineTo(tx, ty);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 2.3 * Math.cos(b - 0.48), ty - 2.3 * Math.sin(b - 0.48));
    ctx.lineTo(tx - 2.3 * Math.cos(b + 0.48), ty - 2.3 * Math.sin(b + 0.48));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
