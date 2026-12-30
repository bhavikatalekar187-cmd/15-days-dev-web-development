'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');
const values = new Map();
const localStorage = {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) { values.set(key, String(value)); }
};
const storage = vm.runInNewContext(
  source + '\n({ validatePlayground, parsePlayground, restorePlayground, savePlayground })',
  { localStorage }
);

const sample = {
  title: '  Demo playground  ',
  html: '<h1>Hello</h1>',
  css: 'h1 { color: teal; }',
  js: "console.log('ready');"
};

test('validates and trims the title without changing source text', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(storage.validatePlayground(sample))),
    { ...sample, title: 'Demo playground' }
  );
});

test('accepts empty editor contents', () => {
  const empty = { title: 'Empty', html: '', css: '', js: '' };
  assert.equal(storage.validatePlayground(empty).js, '');
});

test('rejects missing fields and non-string editor values', () => {
  assert.throws(() => storage.validatePlayground({ title: 'Demo', html: '', css: '' }), /Invalid/);
  assert.throws(() => storage.validatePlayground({ ...sample, js: 42 }), /Invalid/);
});

test('rejects blank and overlong titles', () => {
  assert.throws(() => storage.validatePlayground({ ...sample, title: '   ' }), /Invalid/);
  assert.throws(() => storage.validatePlayground({ ...sample, title: 'x'.repeat(65) }), /Invalid/);
});

test('parses valid JSON and rejects malformed JSON', () => {
  assert.equal(storage.parsePlayground(JSON.stringify(sample)).title, 'Demo playground');
  assert.throws(() => storage.parsePlayground('{not json'), /JSON|Unexpected|property/i);
});

test('restores a saved snapshot from local storage', () => {
  values.set('codearena.playground.v1', JSON.stringify(sample));
  assert.equal(storage.restorePlayground().html, sample.html);
});

test('returns null when no saved snapshot exists', () => {
  values.delete('codearena.playground.v1');
  assert.equal(storage.restorePlayground(), null);
});

test('saves only validated playground snapshots', () => {
  storage.savePlayground(sample);
  const saved = JSON.parse(values.get('codearena.playground.v1'));
  assert.equal(saved.title, 'Demo playground');
  assert.equal(saved.js, sample.js);
  assert.throws(() => storage.savePlayground({ ...sample, css: null }), /Invalid/);
});
