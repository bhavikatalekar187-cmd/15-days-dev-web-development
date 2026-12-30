'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

async function main() {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        response.writeHead(404).end('Not found');
        return;
      }
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(data);
    });
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => { throw error; });
    const url = 'http://127.0.0.1:' + server.address().port + '/index.html';

    for (const viewport of [
      { name: 'small mobile', width: 360, height: 640 },
      { name: 'mobile', width: 390, height: 844 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1365, height: 900 }
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(url);
      await page.locator('#html').waitFor();
      const layout = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        nav: getComputedStyle(document.querySelector('nav')).display,
        panels: ['html-panel', 'css-panel', 'js-panel', 'output-panel']
          .map(id => getComputedStyle(document.getElementById(id)).display),
        buttonHeights: [...document.querySelectorAll('.actions button')]
          .map(button => Math.round(button.getBoundingClientRect().height))
      }));
      assert.ok(layout.document <= layout.viewport,
        viewport.name + ': horizontal page overflow (' + layout.document + ' > ' + layout.viewport + ')');

      if (viewport.width <= 1024) {
        assert.notEqual(layout.nav, 'none', viewport.name + ': panel navigation should be visible');
        assert.equal(layout.panels.filter(value => value !== 'none').length, 1,
          viewport.name + ': exactly one workspace panel should be visible');
        assert.ok(layout.buttonHeights.every(height => height >= 44),
          viewport.name + ': toolbar touch targets should be at least 44px high');

        await page.getByRole('button', { name: 'CSS', exact: true }).click();
        assert.equal(await page.locator('#css-panel').isVisible(), true,
          viewport.name + ': CSS tab should show its editor');
        assert.equal(await page.locator('#html-panel').isVisible(), false,
          viewport.name + ': switching tabs should hide the previous editor');

        await page.locator('#run').click();
        assert.equal(await page.locator('#output-panel').isVisible(), true,
          viewport.name + ': Run should switch to Output');
      } else {
        assert.equal(layout.nav, 'none', 'desktop: compact panel navigation should be hidden');
        assert.equal(layout.panels.filter(value => value !== 'none').length, 4,
          'desktop: all workspace panels should be visible');
      }
      process.stdout.write('PASS ' + viewport.name + ' (' + viewport.width + 'x' + viewport.height + ')\\n');
    }
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  process.stderr.write(String(error.stack || error) + '\\n');
  process.exitCode = 1;
});
