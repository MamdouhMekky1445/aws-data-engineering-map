import { describe, expect, it } from 'vitest';
import { pick, pickList } from '../src/i18n';
import { getSeenUnlocks, markUnlocksSeen, newUnlocks } from '../src/lib/unlocks';
import { readJSON } from '../src/lib/safeStorage';
import { trailOrder, trailPath } from '../src/lib/trail';

describe('language fallback', () => {
  it('uses the requested language when present', () => {
    expect(pick({ en: 'Storage', es: 'Almacenamiento', ar: 'التخزين' }, 'ar')).toBe('التخزين');
  });
  it('falls back to English when a translation is missing or blank', () => {
    expect(pick({ en: 'Storage' }, 'es')).toBe('Storage');
    expect(pick({ en: 'Storage', ar: '  ' }, 'ar')).toBe('Storage');
    expect(pickList({ en: ['a', 'b'], es: [] }, 'es')).toEqual(['a', 'b']);
  });
});

describe('unlock tracking', () => {
  it('reports only services this browser has not seen', () => {
    expect(newUnlocks(['s3', 'ebs'], ['s3'])).toEqual(['ebs']);
  });
  it('remembers seen unlocks in localStorage', () => {
    markUnlocksSeen(['s3']);
    markUnlocksSeen(['s3', 'ebs']);
    expect(getSeenUnlocks()).toEqual(['s3', 'ebs']);
  });
  it('survives broken storage', () => {
    localStorage.setItem('broken', '{not json');
    expect(readJSON('broken', 'fallback')).toBe('fallback');
  });
});

describe('trail', () => {
  it('walks to the nearest unvisited pin each step', () => {
    const p = (id: string, x: number, y: number) => ({ id, mapPosition: { x, y } });
    const order = trailOrder([p('a', 0, 0), p('far', 90, 90), p('near', 10, 0)]).map((i) => i.id);
    expect(order).toEqual(['a', 'near', 'far']);
  });
  it('draws nothing for a single point', () => {
    expect(trailPath([{ x: 1, y: 1 }])).toBe('');
  });
});
