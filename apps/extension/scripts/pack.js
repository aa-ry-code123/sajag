// Zips the extension into a folder named sajag-companion/ inside the zip, using the `zip` CLI.
// Usage: node scripts/pack.js [output.zip]   (default: dist/sajag-extension.zip)
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync, rmSync, cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
try { execSync('zip -v', { stdio: 'ignore' }); } catch { console.log('`zip` not found; skipping pack. Load the folder unpacked instead.'); process.exit(0); }
const out = resolve(process.argv[2] ?? join(root, 'dist', 'sajag-extension.zip'));
mkdirSync(dirname(out), { recursive: true });
if (existsSync(out)) rmSync(out);
const tmp = mkdtempSync(join(tmpdir(), 'sajag-pack-'));
const dir = join(tmp, 'sajag-companion');
mkdirSync(dir);
for (const f of ['manifest.json', 'background.js', 'content.js', 'popup.html', 'popup.css', 'popup.js', 'lib', 'icons']) cpSync(join(root, f), join(dir, f), { recursive: true });
execSync(`zip -r -q -X ${JSON.stringify(out)} sajag-companion`, { cwd: tmp, stdio: 'inherit' });
rmSync(tmp, { recursive: true, force: true });
console.log('wrote', out);
