import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Service } from '../../types';
import { useT } from '../../i18n';
import { trailOrder, trailPath } from '../../lib/trail';
import { getSeenUnlocks, markUnlocksSeen, newUnlocks } from '../../lib/unlocks';
import { Island } from './Island';
import { Pin } from './Pin';
import { mapHeight } from './shapes';

interface RegionMapProps {
  categoryId: string;
  regionTitle: string;
  services: Service[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Draws one region: the sea, the island, the trail and a pin per service.
 * Keyboard: Tab enters the map once, then the arrow keys walk along the trail
 * (a "roving tabindex": only one pin is in the Tab order at a time).
 */
export function RegionMap({
  categoryId,
  regionTitle,
  services,
  selectedId,
  onSelect,
}: RegionMapProps) {
  const t = useT();
  const ordered = useMemo(() => trailOrder(services), [services]);
  const trail = useMemo(() => trailPath(ordered.map((s) => s.mapPosition)), [ordered]);

  // Which published pins should play the one-time unlock animation.
  const [fresh] = useState(() =>
    newUnlocks(
      services.filter((s) => s.status === 'published').map((s) => s.id),
      getSeenUnlocks(),
    ),
  );
  useEffect(() => {
    if (fresh.length) markUnlocksSeen(fresh);
  }, [fresh]);

  const [focusIndex, setFocusIndex] = useState(() => {
    const i = ordered.findIndex((s) => s.status === 'published');
    return i === -1 ? 0 : i;
  });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const rtl = document.documentElement.dir === 'rtl';
    const next: Record<string, number> = {
      ArrowRight: rtl ? i - 1 : i + 1,
      ArrowDown: i + 1,
      ArrowLeft: rtl ? i + 1 : i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: ordered.length - 1,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    const target = (next[e.key] + ordered.length) % ordered.length;
    setFocusIndex(target);
    refs.current[target]?.focus();
  }

  return (
    <div
      role="group"
      aria-label={t.mapLabel(regionTitle)}
      className="sea relative min-w-0 overflow-hidden rounded-3xl border border-[#D3E6F3]"
      style={{ height: mapHeight(services.length) }}
    >
      <Island categoryId={categoryId} trail={trail} />
      {ordered.map((s, i) => (
        <Pin
          key={s.id}
          service={s}
          selected={selectedId === s.id}
          justUnlocked={fresh.includes(s.id)}
          tabIndex={i === focusIndex ? 0 : -1}
          onOpen={onSelect}
          onFocus={() => setFocusIndex(i)}
          onKeyDown={(e) => onKeyDown(e, i)}
          buttonRef={(el) => {
            refs.current[i] = el;
          }}
        />
      ))}
    </div>
  );
}
