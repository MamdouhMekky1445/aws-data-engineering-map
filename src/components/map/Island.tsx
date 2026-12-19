import { islandPath, islets } from './shapes';

/** The island itself: a darker copy shifted down (the "cliff"), the land on top, and the trail. */
export function Island({ categoryId, trail }: { categoryId: string; trail: string }) {
  const d = islandPath(categoryId);
  const land = 'color-mix(in srgb, var(--region) 24%, white)';
  const cliff = 'color-mix(in srgb, var(--region) 48%, white)';
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full rtl:-scale-x-100"
    >
      <path d={d} style={{ fill: cliff }} transform="translate(0,2.2)" />
      <path d={d} style={{ fill: land }} />
      {(islets[categoryId] ?? []).map((i, k) => (
        <ellipse key={k} {...i} style={{ fill: land }} />
      ))}
      <path
        d="M82,18 q3,-2 6,0 q3,2 6,0 M4,90 q3,-2 6,0 q3,2 6,0"
        fill="none"
        stroke="#B5D5EA"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={trail}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.4}
        strokeDasharray="2 5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        opacity={0.95}
      />
    </svg>
  );
}
