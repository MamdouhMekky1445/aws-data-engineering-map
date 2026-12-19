type Point = { x: number; y: number };

/**
 * Orders points so the trail between them looks like a walk, not a scribble:
 * start at the first point, then always step to the nearest point not yet visited.
 * (A "nearest neighbour" walk: simple, predictable, good enough for 6–13 pins.)
 */
export function trailOrder<T extends { mapPosition: Point }>(items: T[]): T[] {
  if (items.length === 0) return [];
  const left = items.slice(1);
  const out = [items[0]];
  while (left.length) {
    const cur = out[out.length - 1].mapPosition;
    let best = 0;
    let bestD = Infinity;
    left.forEach((it, i) => {
      const d = Math.hypot(it.mapPosition.x - cur.x, it.mapPosition.y - cur.y);
      if (d < bestD) [best, bestD] = [i, d];
    });
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

/** An SVG path through the points with soft curves, in the 0–100 map coordinate space. */
export function trailPath(points: Point[]): string {
  if (points.length < 2) return '';
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    // Control point: the midpoint pushed sideways a little, so each leg bends.
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.18;
    const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.18;
    d += ` Q${mx.toFixed(1)},${my.toFixed(1)} ${b.x},${b.y}`;
  }
  return d;
}
