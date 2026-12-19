// Checks every file in /data against its JSON Schema, plus a few rules a schema
// can't express (unique ids, every service points to a real category).
// Run with `npm run validate:data`; CI runs it on every push.
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const ajv = new Ajv({ allErrors: true });
ajv.addSchema(read('schemas/defs.schema.json'));

const errors = [];
for (const name of ['categories', 'services']) {
  const validate = ajv.compile(read(`schemas/${name}.schema.json`));
  if (!validate(read(`data/${name}.json`))) {
    for (const e of validate.errors) errors.push(`${name}.json ${e.instancePath} ${e.message}`);
  }
}

const categories = read('data/categories.json');
const services = read('data/services.json');
const catIds = new Set(categories.map((c) => c.id));
const seen = new Set();
for (const s of services) {
  if (seen.has(s.id)) errors.push(`services.json: duplicate id "${s.id}"`);
  seen.add(s.id);
  if (!catIds.has(s.category))
    errors.push(`services.json: "${s.id}" has unknown category "${s.category}"`);
}

if (errors.length) {
  console.error(`Data validation failed:\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`Data OK: ${categories.length} categories, ${services.length} services.`);
