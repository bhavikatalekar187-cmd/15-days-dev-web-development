'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'preview.js'), 'utf8');
let sandbox = 'allow-scripts';
let assigned = '';
const dialogs = [];
const frame = {
  getAttribute(name) { return name === 'sandbox' ? sandbox : null; },
  set srcdoc(value) { assigned = value; }
};
const context = { byId: () => frame, showDialog: (...args) => dialogs.push(args) };
const preview = vm.runInNewContext(
  source + '\n({ previewDocument, renderPreview })',
  context
);

test('places the restrictive preview policy before user markup', () => {
  const document = preview.previewDocument({ html: '<h1>Hi</h1>', css: '', js: '' });
  const policy = document.indexOf('Content-Security-Policy');
  const markup = document.indexOf('<h1>Hi</h1>');
  assert.ok(policy >= 0 && markup > policy);
  assert.match(document, /default-src 'none'/);
  assert.match(document, /connect-src 'none'/);
});

test('escapes literal closing-script text in supplied CSS and JavaScript', () => {
  const document = preview.previewDocument({
    html: '<p>Safe</p>',
    css: '/* </style> */',
    js: "const sample = '</script><script>alert(1)</script>';"
  });
  assert.doesNotMatch(document, /const sample = '<\/script>/);
  assert.match(document, /\\u003c\/script>/);
});

test('renders into the sandboxed preview frame', () => {
  preview.renderPreview({ html: '<p>Preview</p>', css: '', js: '' });
  assert.match(assigned, /<p>Preview<\/p>/);
  assert.equal(dialogs.length, 0);
});

test('blocks rendering if the iframe sandbox is changed', () => {
  sandbox = 'allow-scripts allow-same-origin';
  assigned = '';
  preview.renderPreview({ html: '<p>Unsafe</p>', css: '', js: '' });
  assert.equal(assigned, '');
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0][0], 'Preview blocked');
});
