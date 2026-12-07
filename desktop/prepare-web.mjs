import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '..');
const out = path.join(here, 'web');
const assets = path.join(out, 'assets');

// Copy the actual source from the repository into the Electron package.
// Do not copy users' localStorage, data backups, .git, or private credentials.
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(source, 'assets'), assets, { recursive: true });
for (const filename of ['index.html', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']) {
  const from = path.join(source, filename);
  if (!existsSync(from)) throw new Error(`Missing Momentum asset: ${filename}`);
  copyFileSync(from, path.join(out, filename));
}

// The normal WEBSITE has remote Google Fonts imports. Only in the desktop
// COPY, replace them with a locally bundled, open-licensed Persian web font.
const fontRoot = path.join(here, 'node_modules', '@fontsource-variable', 'vazirmatn');
const cssPath = path.join(fontRoot, 'wght.css');
const fontFilesDir = path.join(fontRoot, 'files');
if (!existsSync(cssPath) || !existsSync(fontFilesDir)) {
  throw new Error('Vazirmatn package missing: run npm install inside desktop/');
}
const cssFile = path.join(assets, 'styles.css');
let originalCss = readFileSync(cssFile, 'utf8');
originalCss = originalCss.replace(/^\s*@import[^\r\n]*(?:\r?\n|$)/gm, '');
if (/^\s*@import\b/m.test(originalCss)) throw new Error('Unexpected online CSS import remains');

let fontCss = readFileSync(cssPath, 'utf8');
const names = [...new Set([...fontCss.matchAll(/\.\/files\/([a-zA-Z0-9._-]+\.woff2)/g)].map(x => x[1]))];
if (names.length < 2) throw new Error('Vazirmatn CSS references no local WOFF2 assets');
const bundledFontDir = path.join(assets, 'fonts');
mkdirSync(bundledFontDir, { recursive: true });
for (const name of names) copyFileSync(path.join(fontFilesDir, name), path.join(bundledFontDir, name));
fontCss = fontCss.replaceAll('Vazirmatn Variable', 'Vazirmatn').replaceAll('./files/', './fonts/');
writeFileSync(cssFile, fontCss + '\n' + originalCss, 'utf8');
for (const licenseName of ['OFL.txt', 'LICENSE']) {
  if (existsSync(path.join(fontRoot, licenseName))) {
    copyFileSync(path.join(fontRoot, licenseName), path.join(out, 'FONT-LICENSE.txt'));
    break;
  }
}

// Custom desktop protocol is locally served and doesn't need a service worker.
// Keep the WEBSITE source intact; disable SW only in the packaged copy.
const appPath = path.join(assets, 'app.js');
const appJs = readFileSync(appPath, 'utf8');
const registrationCondition = "location.protocol !== 'file:'";
if (!appJs.includes(registrationCondition)) {
  throw new Error('Service worker check changed in assets/app.js; review offline packaging');
}
writeFileSync(appPath, appJs.replace(registrationCondition, "location.protocol === 'https:'"), 'utf8');

console.log(`Bundled web assets from source; ${names.length} local font subsets. Web sources unchanged.`);
