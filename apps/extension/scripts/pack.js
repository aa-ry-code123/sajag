// Zips the extension into dist/sajag-extension.zip using the `zip` CLI if present.
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
try { execSync('zip -v', { stdio: 'ignore' }); } catch { console.log('`zip` not found; skipping pack. Load the folder unpacked instead.'); process.exit(0); }
mkdirSync(join(root, 'dist'), { recursive: true });
const out = join(root, 'dist', 'sajag-extension.zip');
if (existsSync(out)) rmSync(out);
execSync(`zip -r -q ${JSON.stringify(out)} manifest.json background.js content.js popup.html popup.css popup.js lib icons`, { cwd: root, stdio: 'inherit' });
console.log('wrote', out);
