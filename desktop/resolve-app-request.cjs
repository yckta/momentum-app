'use strict';

// Pure helper to keep Electron's custom protocol restricted to the bundled
// public app files. It is also independently testable without Electron.
const path = require('node:path');

function resolveAppRequest(urlString, method, root) {
  if (method !== 'GET' && method !== 'HEAD') return null;
  // WHATWG URL normalizes percent-encoded dot segments before pathname is read.
  // Reject these inputs explicitly rather than treating a traversal attempt as
  // a harmless normalized route inside our own bundle.
  if (/%2e/i.test(urlString) || /\/\.\.(?:\/|\?|#|$)/.test(urlString)) return null;

  let url;
  try { url = new URL(urlString); }
  catch { return null; }
  if (url.protocol !== 'momentum:' || url.hostname !== 'app' || url.port || url.username || url.password) return null;

  let relative;
  try { relative = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; }
  catch { return null; }
  if (relative.includes('\0')) return null;

  const fullRoot = path.resolve(root);
  const target = path.resolve(fullRoot, relative);
  const inside = path.relative(fullRoot, target);
  if (!inside || inside === '..' || inside.startsWith('..' + path.sep) || path.isAbsolute(inside)) return null;

  return target;
}
module.exports = { resolveAppRequest };
