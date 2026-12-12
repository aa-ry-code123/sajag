// Turns the built web app plus the API into Vercel's Build Output (apps/web/.vercel/output): the site is served as
// static files and every /api/* request goes to one Node function. Run after `npm run build -w @sajag/web`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const out = path.join(root, 'apps/web/.vercel/output');
const migDir = path.join(root, 'apps/server/migrations');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'apps/web/dist'), path.join(out, 'static'), { recursive: true });

const fn = path.join(out, 'functions/api.func');
const migrations = fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort().map((name) => ({ name, sql: fs.readFileSync(path.join(migDir, name), 'utf8') }));
await build({
  entryPoints: [path.join(root, 'apps/server/src/vercel.ts')],
  outfile: path.join(fn, 'index.mjs'),
  bundle: true, platform: 'node', target: 'node22', format: 'esm',
  define: { MIGRATIONS: JSON.stringify(migrations) },
  // CommonJS dependencies inside an ES module bundle need require().
  banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" },
  external: ['pg-native'],
  logLevel: 'warning',
});
fs.writeFileSync(path.join(fn, '.vc-config.json'), JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 30 }));
fs.writeFileSync(path.join(out, 'config.json'), JSON.stringify({
  version: 3,
  routes: [
    { src: '^/assets/(.*)$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
    { src: '^/api(/.*)?$', dest: '/api' },
    { handle: 'filesystem' },
  ],
}, null, 2));
console.log('Vercel output ready:', path.relative(root, out));
