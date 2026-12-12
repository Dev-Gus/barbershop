// Optional browser verifier. Uses an externally supplied Puppeteer module;
// no project dependency, real captcha, or provider submission is needed.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

const { default: puppeteer } = await import(process.env.PUPPETEER_MODULE || 'puppeteer-core');
const origin = 'http://127.0.0.1:4187';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    const preview = url.pathname.startsWith('/preview/');
    const root = resolve(preview ? '.netlify-preview' : 'src');
    const path = preview ? url.pathname.slice('/preview'.length) : url.pathname;
    const file = resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + (process.platform === 'win32' ? '\\' : '/'))) throw Error('Invalid path');
    const headers = { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (preview) {
      const config = await readFile('.netlify-preview/_headers', 'utf8');
      headers['Content-Security-Policy'] = config.match(/Content-Security-Policy: (.+)/)[1].trim();
    }
    let body = await readFile(file);
    if (extname(file) === '.html' && url.searchParams.has('configured')) {
      body = Buffer.from(body.toString().replace('REPLACE_WITH_WEB3FORMS_KEY', '11111111-1111-1111-1111-111111111111')
        .replace('REPLACE_WITH_HCAPTCHA_SITE_KEY', '22222222-2222-2222-2222-222222222222'));
    }
    res.writeHead(200, headers).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(4187, '127.0.0.1', done));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const checks = [];
const mockCaptcha = `window.captchaMocks ||= {resets:0,renders:0};
window.hcaptcha={render:(el,options)=>{window.captchaMocks.options=options;
 window.captchaMocks.renders++;
 const button=document.createElement('button');button.type='button';button.id='mock-solve';button.textContent='Verificación simulada';
 button.onclick=()=>options.callback('mock-token');el.replaceChildren(button);return 0;},
 reset:()=>{window.captchaMocks.resets++;}};window.bookingCaptchaReady();`;
let page, posts, captchaLoads, responseMode, release, consoleErrors, pageErrors;
async function open(path = '/', configured = true, options = {}) {
  if (page) await page.close();
  page = await browser.newPage();
  posts = []; captchaLoads = 0; responseMode = 'success'; release = undefined; consoleErrors = []; pageErrors = [];
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  await page.setRequestInterception(true);
  page.on('request', async request => {
    const url = request.url();
    if (url.startsWith('https://js.hcaptcha.com/')) {
      captchaLoads++;
      if (options.captchaFails && captchaLoads === 1) return request.abort();
      return request.respond({ status: 200, contentType: 'application/javascript', body: mockCaptcha });
    }
    if (url === 'https://api.web3forms.com/submit') {
      posts.push(request.postData());
      if (responseMode === 'pending' || responseMode === 'timeout') {
        await new Promise(done => { release = done; });
      }
      if (responseMode === 'network') return request.abort();
      return request.respond({ status: responseMode === 'http' ? 500 : 200,
        headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json',
        body: responseMode === 'json' ? '{broken' : JSON.stringify({ success: responseMode !== 'rejected' && responseMode !== 'http' }) }).catch(() => {});
    }
    // Nothing reaches an external provider, including the existing map.
    if (!url.startsWith(origin)) return request.respond({ status: 200, contentType: 'text/html', body: '' });
    return request.continue();
  });
  if (options.fastTimeout) await page.evaluateOnNewDocument(() => {
    const original = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => original(fn, ms === 20000 ? 100 : ms, ...args);
  });
  if (options.captchaTimeout) await page.evaluateOnNewDocument(() => {
    const original = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => {
      if (ms === 15000) { window.expireCaptchaLoad = fn; return original(() => {}, 60000); }
      return original(fn, ms, ...args);
    };
  });
  if (options.clock) await page.evaluateOnNewDocument(() => {
    const OriginalDate = Date;
    window.bookingTestNow = '2026-12-12T02:59:00Z';
    window.Date = class extends OriginalDate {
      constructor(...args) { super(...(args.length ? args : [window.bookingTestNow])); }
      static now() { return new OriginalDate(window.bookingTestNow).getTime(); }
    };
  });
  await page.goto(origin + path + (configured ? '?configured=1' : ''), { waitUntil: 'networkidle0' });
  assert.equal(captchaLoads, 0, 'captcha must not load before interaction');
  assert.equal(posts.length, 0);
}
async function fill() {
  await page.evaluate(() => {
    const values = { name: 'Prueba Álvarez', phone: '+598 99 000 000', service: 'Combo corte + barba — $550', day: '2099-12-15', time: 'Tarde', message: 'Prueba & consulta\nSin envío real.' };
    for (const [name, value] of Object.entries(values)) document.querySelector('#booking-form').elements.namedItem(name).value = value;
  });
}
async function submit() {
  await page.evaluate(() => document.querySelector('#booking-form').requestSubmit());
}
async function solve() {
  await page.focus('#booking-name');
  await page.waitForSelector('#mock-solve');
  await page.$eval('#mock-solve', el => el.click());
}
async function waitIdle() {
  await page.waitForFunction(() => !document.querySelector('#booking-form').hasAttribute('aria-busy'));
}
try {
  await open('/', false);
  await submit();
  assert.equal(await page.$eval('[aria-invalid="true"]', el => el.id), 'booking-name');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'booking-name');
  await fill(); await submit();
  assert.equal(posts.length, 0); assert.equal(captchaLoads, 0);
  assert.equal(await page.$eval('#booking-success', el => el.hidden), true);
  checks.push('validation and missing placeholders: no provider traffic or false success');

  for (const missing of ['access_key', 'sitekey']) {
    await open(); await fill();
    await page.evaluate(missing => {
      if (missing === 'access_key') document.querySelector('[name="access_key"]').value = '';
      else document.querySelector('#booking-captcha').dataset.sitekey = '';
    }, missing);
    await submit(); assert.equal(posts.length, 0); assert.equal(captchaLoads, 0);
  }
  checks.push('each missing credential independently blocks submission');

  await open('/', true, { clock: true }); await fill();
  assert.equal(await page.$eval('#booking-day', el => el.min), '2026-12-11');
  await page.$eval('#booking-day', el => { el.value = '2026-12-10'; });
  await submit(); assert.equal(await page.$eval('#booking-day', el => el.getAttribute('aria-invalid')), 'true');
  await page.evaluate(() => { window.bookingTestNow = '2026-12-12T03:01:00Z'; document.querySelector('#booking-day').value = '2026-12-11'; });
  await submit(); assert.equal(await page.$eval('#booking-day', el => el.min), '2026-12-12');
  assert.equal(await page.$eval('#booking-day', el => el.getAttribute('aria-invalid')), 'true');
  await page.$eval('#booking-day', el => { el.value = '2028-02-29'; });
  await submit(); assert.equal(await page.$eval('#booking-day', el => el.hasAttribute('aria-invalid')), false);
  await page.$eval('#booking-day', el => { el.value = '2027-02-29'; });
  await submit(); assert.equal(await page.$eval('#booking-day', el => el.getAttribute('aria-invalid')), 'true');
  assert.equal(posts.length, 0);
  checks.push('Uruguay midnight, past date, valid leap day, impossible date, missing captcha');

  await open(); await fill();
  for (const phone of ['abc1234567', '123', '1234567890123456']) {
    await page.$eval('#booking-phone', (el, value) => { el.value = value; }, phone); await submit();
    assert.equal(await page.$eval('#booking-phone', el => el.getAttribute('aria-invalid')), 'true');
  }
  await fill(); await page.$eval('#booking-name', el => { el.value = '   '; }); await submit();
  assert.equal(await page.$eval('#booking-name', el => el.getAttribute('aria-invalid')), 'true');
  await fill(); await page.$eval('#booking-message', el => { el.value = 'x'.repeat(1001); }); await submit();
  assert.equal(await page.$eval('#booking-message', el => el.getAttribute('aria-invalid')), 'true');
  await fill(); await page.$eval('[name="botcheck"]', el => { el.checked = true; }); await submit();
  assert.equal(posts.length, 0);
  checks.push('phone, whitespace name, length validation and honeypot');

  await open('/', true, { captchaFails: true }); await fill(); await page.focus('#booking-name');
  await page.waitForSelector('#booking-captcha-retry:not([hidden])');
  await page.$eval('#booking-captcha-retry', el => el.click()); await page.waitForSelector('#mock-solve');
  assert.equal(captchaLoads, 2); await solve();
  await page.evaluate(() => window.captchaMocks.options['expired-callback']()); await submit(); assert.equal(posts.length, 0);
  await solve(); await page.evaluate(() => window.captchaMocks.options['error-callback']()); await submit(); assert.equal(posts.length, 0);
  checks.push('captcha lazy loading, load retry, expiration and verification error');

  await open('/', true, { captchaTimeout: true }); await fill();
  // Capture the first script callback, then time it out before it completes.
  await page.evaluate(() => {
    document.querySelector('#booking-form').dispatchEvent(new Event('focusin'));
    window.lateCaptchaReady = window.bookingCaptchaReady;
    window.staleCaptchaScript = document.querySelector('script[src*="js.hcaptcha.com"]');
    window.expireCaptchaLoad();
    document.querySelector('#booking-captcha-retry').click();
    window.staleCaptchaScript.dispatchEvent(new Event('error'));
  });
  await page.waitForSelector('#mock-solve');
  await page.evaluate(() => {
    window.lateCaptchaReady();
    window.bookingCaptchaReady();
    window.staleCaptchaScript.dispatchEvent(new Event('error'));
    window.expireCaptchaLoad();
    document.querySelector('#booking-form').dispatchEvent(new Event('pointerdown'));
  });
  assert.equal(await page.evaluate(() => window.captchaMocks.renders), 1, 'late completion after timeout/retry must not render a second widget');
  assert.equal(await page.$eval('#booking-captcha-retry', el => el.hidden), true);
  await solve(); responseMode = 'rejected'; await submit(); await waitIdle();
  await submit(); assert.equal(posts.length, 1, 'failed submit requires a fresh token');
  responseMode = 'success'; await solve(); await submit();
  await page.waitForSelector('#booking-success:not([hidden])');
  assert.equal(posts.length, 2);
  assert.equal(await page.evaluate(() => window.captchaMocks.renders), 1);
  assert.equal(await page.evaluate(() => window.captchaMocks.resets), 2);
  assert.deepEqual(pageErrors, []);
  checks.push('load timeout, retry, repeated late callbacks and stale errors: one widget survives failed-submit retry');

  for (const mode of ['http', 'rejected', 'json', 'network']) {
    await open(); await fill(); await solve(); responseMode = mode; await submit(); await waitIdle();
    assert.equal(posts.length, 1); assert.equal(await page.$eval('#booking-success', el => el.hidden), true);
    assert.equal(await page.$eval('#booking-fields', el => el.disabled), false);
    assert.equal(await page.$eval('#booking-name', el => el.value), 'Prueba Álvarez');
    await submit(); assert.equal(posts.length, 1, 'retry requires a fresh captcha');
    responseMode = 'success'; await solve(); await submit(); await page.waitForSelector('#booking-success:not([hidden])');
    assert.equal(posts.length, 2);
  }
  checks.push('HTTP, rejected result, malformed JSON, network errors; retry with new token');

  await open('/', true, { fastTimeout: true }); await fill(); await solve(); responseMode = 'timeout';
  await submit(); await waitIdle();
  assert.equal(await page.$eval('#booking-success', el => el.hidden), true); assert.equal(posts.length, 1);
  release?.(); checks.push('submission timeout restores controls without false success');

  for (const path of ['/', '/preview/']) {
    await open(path); await fill(); await solve(); responseMode = 'pending'; await submit();
    await page.waitForFunction(() => document.querySelector('#booking-fields').disabled);
    await submit(); await submit(); assert.equal(posts.length, 1);
    await page.$eval('#booking-name', el => { el.value = 'Changed during request'; });
    release(); await page.waitForSelector('#booking-success:not([hidden])');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H3');
    const url = new URL(await page.$eval('#booking-continue', el => el.href));
    assert.equal(url.origin + url.pathname, 'https://wa.me/598099508663');
    for (const value of ['Prueba Álvarez', '+598 99 000 000', 'Combo corte + barba — $550', '15/12/2099', 'Tarde', 'Prueba & consulta\nSin envío real.']) assert.ok(url.searchParams.get('text').includes(value));
    assert.ok(!url.searchParams.get('text').includes('Changed during request'));
    assert.ok(posts[0].includes('request_summary') && posts[0].includes('mock-token'));
    await submit(); assert.equal(posts.length, 1, 'completed form cannot resubmit');
    assert.deepEqual(pageErrors, []); assert.deepEqual(consoleErrors, []);
  }
  checks.push('production/preview mocked success, snapshot, multipart payload, WhatsApp encoding, duplicate prevention, focus, clean console');

  await open('/preview/');
  await page.evaluate(() => { window.policyViolations = []; document.addEventListener('securitypolicyviolation', event => window.policyViolations.push(event.blockedURI)); const s = document.createElement('script'); s.src = '/.netlify/scripts/cdp'; document.body.append(s); });
  await page.waitForFunction(() => window.policyViolations.length === 1);
  assert.ok((await page.evaluate(() => window.policyViolations[0])).includes('/.netlify/scripts/cdp'));
  checks.push('generated preview CSP permits mocked hCaptcha and still blocks review drawer');

  await open();
  assert.equal(await page.$eval('#location-map', el => el.hasAttribute('src')), false);
  await page.click('#menu-btn'); await page.keyboard.press('Tab'); await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#menu-btn', el => el.getAttribute('aria-expanded')), 'false');
  await page.focus('.galeria-item'); await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'lightboxClose');
  await page.keyboard.press('ArrowRight'); assert.equal(await page.$eval('#lightboxCounter', el => el.textContent), '2 / 8');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.matches('.galeria-item') && !document.querySelector('main').inert), true);
  await page.$eval('#ubicacion', el => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('#location-map').hasAttribute('src'));
  checks.push('optimization smoke: menu, gallery/focus restoration and deferred map preserved');
  const offerings = await page.$$eval('.service-card', cards => cards.map(card => `${card.querySelector('.service-card-title').textContent.trim()} — ${card.querySelector('.service-card-price').textContent.trim()}`));
  assert.deepEqual(await page.$$eval('#booking-service option', options => options.slice(1).map(el => el.value)), offerings);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewport({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    if (process.env.BOOKING_SCREENSHOTS) {
      await mkdir(process.env.BOOKING_SCREENSHOTS, { recursive: true });
      await (await page.$('#solicitud')).screenshot({ path: resolve(process.env.BOOKING_SCREENSHOTS, `booking-${width}.png`) });
    }
  }
  await page.setViewport({ width: 390, height: 844 });
  await page.focus('#booking-name'); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'booking-phone');
  await page.setJavaScriptEnabled(false); await page.reload({ waitUntil: 'networkidle0' });
  assert.equal(await page.$eval('#booking-fields', el => el.disabled), true);
  assert.ok(await page.$('a[href^="https://wa.me/"]'));
  checks.push('services/prices match page, four widths, keyboard order, safe no-JavaScript fallback');
  console.log(JSON.stringify({ passed: checks.length, checks }, null, 2));
} finally {
  release?.(); await browser.close(); await new Promise(done => server.close(done));
}
