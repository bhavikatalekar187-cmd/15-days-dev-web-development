'use strict';

const storageKey = 'codearena.playground.v1';

function validatePlayground(data) {
  const keys = ['title', 'html', 'css', 'js'];
  if (!data || typeof data !== 'object' ||
      !keys.every(key => typeof data[key] === 'string') ||
      !data.title.trim() || data.title.length > 64) {
    throw new Error('Invalid playground format');
  }
  return {
    title: data.title.trim(),
    html: data.html,
    css: data.css,
    js: data.js
  };
}

function parsePlayground(raw) {
  return validatePlayground(JSON.parse(raw));
}

function restorePlayground() {
  const raw = localStorage.getItem(storageKey);
  return raw === null ? null : parsePlayground(raw);
}

function savePlayground(data) {
  localStorage.setItem(storageKey, JSON.stringify(validatePlayground(data)));
}
