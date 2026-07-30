import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'schemas');
const files = readdirSync(root).filter((name) => name.endsWith('.json'));

if (files.length === 0) {
  console.error('No schemas found');
  process.exit(1);
}

for (const file of files) {
  const raw = readFileSync(join(root, file), 'utf8');
  const parsed = JSON.parse(raw);
  if (parsed.$schema == null || parsed.$id == null || parsed.title == null) {
    console.error(`Schema ${file} missing required meta fields`);
    process.exit(1);
  }
  console.log(`ok ${file}`);
}
