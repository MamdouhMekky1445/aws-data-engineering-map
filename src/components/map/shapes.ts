// One hand-drawn island outline per region, in a 100×100 coordinate space.
// The SVG is stretched to the map box (preserveAspectRatio="none"), so these
// numbers are percentages, the same scale as each service's mapPosition.

const shapes: Record<string, string> = {
  storage:
    'M11,33 C13,14 31,8 43,14 C55,7 70,15 70,34 C77,48 68,62 70,76 C66,92 46,96 34,90 C21,96 5,86 9,68 C3,56 7,44 11,33 Z',
  database:
    'M6,40 C8,16 30,10 46,18 C60,8 84,12 92,30 C98,46 90,60 94,74 C88,92 64,94 50,86 C34,94 10,90 8,72 C2,62 4,50 6,40 Z',
  migration:
    'M5,30 C9,10 28,6 40,12 C54,4 74,6 86,14 C97,22 96,40 92,52 C98,66 94,84 80,88 C66,96 50,88 38,92 C22,98 6,88 6,72 C1,58 2,42 5,30 Z',
  compute:
    'M7,26 C12,10 30,8 44,14 C58,6 80,8 92,18 C98,30 94,46 96,58 C98,76 88,90 70,88 C56,94 40,96 28,88 C12,90 2,78 6,62 C2,50 3,36 7,26 Z',
  analytics:
    'M6,34 C8,12 30,6 46,14 C62,4 88,10 93,30 C99,46 91,60 94,76 C88,94 62,95 48,88 C32,96 8,92 6,72 C1,60 3,46 6,34 Z',
  integration:
    'M8,36 C8,18 24,10 38,16 C50,8 66,12 74,20 C88,14 98,28 94,44 C99,58 94,78 80,84 C68,94 50,88 40,90 C24,96 8,86 8,70 C3,58 4,46 8,36 Z',
  security:
    'M7,40 C6,20 22,10 36,14 C48,6 64,10 72,16 C86,12 96,24 94,40 C98,54 96,70 86,80 C76,92 58,90 46,88 C30,94 12,88 8,72 C3,62 5,50 7,40 Z',
  networking:
    'M8,34 C12,14 34,10 48,18 C62,8 84,12 90,28 C98,40 92,54 94,66 C92,84 72,90 58,86 C44,94 22,92 12,80 C2,70 4,48 8,34 Z',
  management:
    'M6,32 C10,14 26,8 40,14 C54,6 72,8 84,16 C96,26 96,42 92,54 C98,68 92,86 76,88 C62,96 44,90 32,92 C16,94 4,82 6,66 C2,54 2,42 6,32 Z',
  ml: 'M8,38 C8,20 24,10 40,16 C52,6 70,8 80,18 C94,20 98,36 94,48 C99,62 92,80 78,84 C66,94 48,90 36,90 C20,96 6,84 7,68 C2,58 4,46 8,38 Z',
  devtools:
    'M6,36 C8,16 28,8 42,14 C56,6 76,10 88,20 C98,32 94,46 94,58 C98,74 86,90 70,86 C56,94 38,92 26,86 C10,90 2,76 6,62 C2,52 3,44 6,36 Z',
  cost: 'M10,40 C12,18 30,12 46,20 C60,10 82,16 88,32 C96,46 92,62 86,74 C78,90 56,88 44,84 C28,92 12,84 10,68 C6,58 8,48 10,40 Z',
};

const fallback = shapes.analytics;

export function islandPath(categoryId: string): string {
  return shapes[categoryId] ?? fallback;
}

/** Small decorative islets that sit in the sea, so the region feels like a map. */
export const islets: Record<string, { cx: number; cy: number; rx: number; ry: number }[]> = {
  storage: [{ cx: 86, cy: 56, rx: 6, ry: 5 }],
  cost: [{ cx: 95, cy: 18, rx: 3, ry: 4 }],
};

/** Taller maps for regions with more services, so labels have room. */
export function mapHeight(serviceCount: number): number {
  if (serviceCount <= 3) return 340;
  if (serviceCount <= 10) return 520;
  return 560;
}
