'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('each workspace panel has an accessible heading relationship', () => {
  for (const [panel, heading] of [
    ['html-panel', 'html-heading'],
    ['css-panel', 'css-heading'],
    ['js-panel', 'js-heading'],
    ['output-panel', 'output-heading']
  ]) {
    assert.match(html, new RegExp(`id="${panel}"[^>]*aria-labelledby="${heading}"`));
    assert.match(html, new RegExp(`<h2 id="${heading}"`));
  }
});

test('editor controls have visible labels and descriptions', () => {
  for (const id of ['html', 'css', 'js']) {
    assert.match(html, new RegExp(`<label for="${id}"`));
    assert.match(html, new RegExp(`<textarea id="${id}"[^>]*aria-describedby="keys"`));
  }
});

test('status messages are announced politely', () => {
  assert.match(html, /id="state"[^>]*role="status"[^>]*aria-live="polite"/);
  assert.match(html, /id="local"[^>]*role="status"[^>]*aria-live="polite"/);
});

test('preview has a descriptive title and restricted sandbox', () => {
  assert.match(html, /<iframe id="preview" title="Playground output" sandbox="allow-scripts"/);
});
