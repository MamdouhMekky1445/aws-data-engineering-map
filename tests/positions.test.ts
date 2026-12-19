import { describe, expect, it } from 'vitest';
import servicesJson from '../data/services.json';

// A cheap guard against two pins being dropped on the same spot by mistake.
describe('map positions', () => {
  it('keeps pins in the same region at least 8% apart', () => {
    const byRegion = new Map<string, { id: string; x: number; y: number }[]>();
    for (const s of servicesJson) {
      const list = byRegion.get(s.category) ?? [];
      list.push({ id: s.id, ...s.mapPosition });
      byRegion.set(s.category, list);
    }
    const tooClose: string[] = [];
    for (const list of byRegion.values())
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++)
          if (Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y) < 8)
            tooClose.push(`${list[i].id} / ${list[j].id}`);
    expect(tooClose).toEqual([]);
  });
});
