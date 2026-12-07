import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '..');
const root = path.join(here, 'web');
const required = [
  'index.html', 'assets/core.js', 'assets/ui.js', 'assets/sync.js',
  'assets/device.js', 'assets/calendar.js', 'assets/signature.js',
  'assets/app.js', 'assets/styles.css', 'icon.svg', 'icon-512.png',
  'manifest.webmanifest'
];
for (const name of required) {
  assert.ok(existsSync(path.join(root, name)), `Offline bundle missing: ${name}`);
}
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const css = readFileSync(path.join(root, 'assets/styles.css'), 'utf8');
const app = readFileSync(path.join(root, 'assets/app.js'), 'utf8');
const onlineApp = readFileSync(path.join(source, 'assets/app.js'), 'utf8');
const fontFiles = readdirSync(path.join(root, 'assets', 'fonts')).filter(f => f.endsWith('.woff2'));
assert.ok(fontFiles.length >= 2, 'No bundled local Vazirmatn fonts');
assert.doesNotMatch(css, /^\s*@import\b/m, 'Remote fonts must not be loaded');
assert.match(css, /\.\/fonts\/.*\.woff2/, 'Local fonts not referenced');
assert.doesNotMatch(app, /location\.protocol !== 'file:'/);
assert.match(app, /location\.protocol === 'https:'/);
assert.match(onlineApp, /location\.protocol !== 'file:'/);
assert.match(html, /\.\/assets\/signature\.js/);
for (const name of required.filter(f => f.startsWith('assets/') && f.endsWith('.js') && f !== 'assets/app.js')) {
  assert.equal(readFileSync(path.join(root, name), 'utf8'), readFileSync(path.join(source, name), 'utf8'),
    `Unexpected modification of ${name}`);
}
console.log(`Offline bundle verified: ${required.length} core assets, ${fontFiles.length} WOFF2 files`);
