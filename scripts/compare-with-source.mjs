import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const source = path.resolve(process.argv[2] ?? '../myca-lms/frontend');
const manifest = JSON.parse(readFileSync('migration/manifest.json', 'utf8'));

if (!existsSync(source)) {
  console.error(`Source frontend not found: ${source}`);
  process.exit(1);
}

const normalise = (file) => {
  const bytes = readFileSync(file);
  return bytes.includes(0) ? bytes.toString('base64') : bytes.toString('utf8').replaceAll('\r\n', '\n');
};

const statusOf = (file) => {
  if (!existsSync(file)) return 'missing here';
  if (!existsSync(path.join(source, file))) return 'missing in source';
  return normalise(file) === normalise(path.join(source, file)) ? 'identical' : 'different';
};

const drift = manifest.identical.map((file) => [statusOf(file), file]).filter(([status]) => status !== 'identical');

for (const [status, file] of drift) console.log(`${status}: ${file}`);
console.log(`${manifest.identical.length - drift.length}/${manifest.identical.length} files identical to ${source}`);
process.exit(drift.length === 0 ? 0 : 1);
