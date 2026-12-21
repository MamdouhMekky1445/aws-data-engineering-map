import { describe, expect, it } from 'vitest';
import Ajv from 'ajv';
import defs from '../schemas/defs.schema.json';
import servicesSchema from '../schemas/services.schema.json';
import categoriesSchema from '../schemas/categories.schema.json';
import servicesJson from '../data/services.json';
import categoriesJson from '../data/categories.json';
import fixtures from '../data/dev-fixtures.json';
import { applyFixtures, progress, servicesIn } from '../src/lib/data';
import type { Service } from '../src/types';

const ajv = new Ajv({ allErrors: true });
ajv.addSchema(defs);
const base = servicesJson as unknown as Service[];

describe('data files', () => {
  it('match their JSON Schemas', () => {
    expect(ajv.validate(categoriesSchema, categoriesJson), ajv.errorsText()).toBe(true);
    expect(ajv.validate(servicesSchema, servicesJson), ajv.errorsText()).toBe(true);
  });

  // No test assumes what is published: the real data changes with every post.
  it('has 12 regions and 86 services', () => {
    expect(categoriesJson).toHaveLength(12);
    expect(base).toHaveLength(86);
  });

  it('gives every service a unique id and a real category', () => {
    const ids = base.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const cats = new Set(categoriesJson.map((c) => c.id));
    expect(base.filter((s) => !cats.has(s.category))).toEqual([]);
  });

  it('rejects a published service without a LinkedIn URL', () => {
    const bad = [{ ...base[0], status: 'published' }];
    expect(ajv.validate(servicesSchema, bad)).toBe(false);
  });

  it('dev fixtures produce valid published services', () => {
    const merged = applyFixtures(base, fixtures.services as Record<string, Partial<Service>>);
    expect(ajv.validate(servicesSchema, merged), ajv.errorsText()).toBe(true);
    const fixtureIds = Object.keys(fixtures.services);
    const expected = servicesIn('storage', base).filter(
      (s) => s.status === 'published' || fixtureIds.includes(s.id),
    ).length;
    expect(progress(servicesIn('storage', merged))).toEqual({ published: expected, total: 6 });
  });
});

describe('data file format', () => {
  // The admin page saves with JSON.stringify(data, null, 2). Keeping every file in that
  // exact shape means an admin save only shows the lines that really changed.
  const files = import.meta.glob('../data/*.json', {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  it.each(Object.entries(files))('%s is in the canonical format', (_name, text) => {
    const raw = text as string;
    expect(raw).toBe(JSON.stringify(JSON.parse(raw), null, 2) + '\n');
  });
});
