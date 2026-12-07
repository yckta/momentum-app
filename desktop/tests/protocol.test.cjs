'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { resolveAppRequest } = require('../resolve-app-request.cjs');

const ROOT = path.resolve(__dirname, '..', 'web');

test('loads the packaged entry point and JavaScript from a stable origin', () => {
  assert.equal(resolveAppRequest('momentum://app/', 'GET', ROOT), path.join(ROOT, 'index.html'));
  assert.equal(resolveAppRequest('momentum://app/index.html', 'GET', ROOT), path.join(ROOT, 'index.html'));
  assert.equal(resolveAppRequest('momentum://app/assets/core.js', 'GET', ROOT), path.join(ROOT, 'assets', 'core.js'));
  assert.equal(resolveAppRequest('momentum://app/assets/styles.css?cache=1', 'HEAD', ROOT), path.join(ROOT, 'assets', 'styles.css'));
});

test('rejects external schemes and hosts, and non-read methods', () => {
  for (const url of ['https://yckta.github.io/momentum-app/', 'momentum://other/index.html', 'file:///etc/passwd', 'momentum://app:8888/index.html']) {
    assert.equal(resolveAppRequest(url, 'GET', ROOT), null);
  }
  assert.equal(resolveAppRequest('momentum://app/assets/app.js', 'POST', ROOT), null);
});

test('rejects path traversal and malformed requests', () => {
  for (const url of ['momentum://app/%2e%2e/%2e%2e/private.json', 'momentum://app/assets/%2e%2e/%2e%2e/private.json', 'momentum://app/%00abc', 'momentum://app/%ZZ']) {
    assert.equal(resolveAppRequest(url, 'GET', ROOT), null);
  }
});
