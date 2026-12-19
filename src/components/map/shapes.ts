// One hand-drawn island outline per region, in a 100×100 coordinate space.
// The SVG is stretched to the map box (preserveAspectRatio="none"), so these
// numbers are percentages, the same scale as each service's mapPosition.

const shapes: Record<string, string> = {
  storage:
    'M11,33 C13,14 31,8 43,14 C55,7 70,15 70,34 C77,48 68,62 70,76 C66,92 46,96 34,90 C21,96 5,86 9,68 C3,56 7,44 11,33 Z',
  database:
    'M6,40 C8,16 30,10 46,18 C60,8 84,12 92,30 C98,46 90,60 94,74 C88,92 64,94 50,86 C34,94 10,90 8,72 C2,62 4,50 6,40 Z',
};

const fallback =
  'M7,38 C9,16 32,9 50,16 C68,9 90,16 93,36 C97,52 91,64 93,76 C87,93 63,95 50,88 C35,95 10,91 7,72 C3,60 4,49 7,38 Z';

export function islandPath(categoryId: string): string {
  return shapes[categoryId] ?? fallback;
}

/** Small decorative islets that sit in the sea, so the region feels like a map. */
export const islets: Record<string, { cx: number; cy: number; rx: number; ry: number }[]> = {
  storage: [{ cx: 86, cy: 56, rx: 6, ry: 5 }],
};
