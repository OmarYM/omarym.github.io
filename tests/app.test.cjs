const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const root = join(__dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const app = readFileSync(join(root, 'app.js'), 'utf8');

function loadApp(options = {}) {
  function element(attributes = {}, textContent = '') {
    return {
      attributes,
      textContent,
      disabled: false,
      listeners: {},
      getAttribute(name) { return this.attributes[name] ?? null; },
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, callback) { this.listeners[name] = callback; },
    };
  }

  const documentRoot = element({ 'data-theme': 'dark' });
  const label = element();
  const toggle = element();
  toggle.querySelector = () => label;
  const copy = element({ 'data-email': 'omar.yaxya@gmail.com' }, 'Copy email');
  const status = element();
  const elements = { 'theme-toggle': toggle, 'copy-email': copy, 'copy-status': status };
  const timers = [];
  const copied = [];
  const warnings = [];
  const errors = [];
  const storage = new Map(options.savedTheme ? [['om-theme', options.savedTheme]] : []);
  const context = vm.createContext({
    document: {
      documentElement: documentRoot,
      getElementById: id => elements[id] ?? null,
    },
    navigator: {
      clipboard: options.clipboard === undefined
        ? { async writeText(value) { copied.push(value); } }
        : options.clipboard,
    },
    localStorage: {
      getItem(key) {
        if (options.blockStorage) throw new Error('Storage access denied');
        return storage.get(key) ?? null;
      },
      setItem(key, value) {
        if (options.blockStorage) throw new Error('Storage access denied');
        storage.set(key, value);
      },
    },
    console: {
      warn: (...args) => warnings.push(args),
      error: (...args) => errors.push(args),
    },
    setTimeout: callback => timers.push(callback),
  });
  vm.runInContext(bootstrap, context);
  vm.runInContext(app, context);
  return { documentRoot, toggle, label, copy, status, storage, timers, copied, warnings, errors };
}

test('a saved theme initializes the control and toggles persist the next choice', () => {
  const app = loadApp({ savedTheme: 'light' });
  assert.equal(app.documentRoot.getAttribute('data-theme'), 'light');
  assert.equal(app.toggle.getAttribute('aria-label'), 'Switch to dark mode');
  app.toggle.listeners.click();
  assert.equal(app.documentRoot.getAttribute('data-theme'), 'dark');
  assert.equal(app.label.textContent, 'Light');
  assert.equal(app.storage.get('om-theme'), 'dark');
});

test('blocked theme storage does not break the theme control or email copying', async () => {
  const app = loadApp({ blockStorage: true });
  app.toggle.listeners.click();
  assert.equal(app.documentRoot.getAttribute('data-theme'), 'light');
  assert.equal(app.toggle.getAttribute('aria-label'), 'Switch to dark mode');
  assert.equal(app.warnings.length, 2);
  await app.copy.listeners.click();
  assert.deepEqual(app.copied, ['omar.yaxya@gmail.com']);
  assert.equal(app.status.textContent, 'Email address copied.');
});

test('copying announces success, prevents overlapping requests, and restores the control', async () => {
  let resolveCopy;
  let calls = 0;
  const app = loadApp({
    clipboard: {
      writeText() {
        calls++;
        return new Promise(resolve => { resolveCopy = resolve; });
      },
    },
  });
  const pending = app.copy.listeners.click();
  assert.equal(app.copy.disabled, true);
  assert.equal(app.copy.textContent, 'Copying...');
  await app.copy.listeners.click();
  assert.equal(calls, 1);
  resolveCopy();
  await pending;
  assert.equal(app.status.textContent, 'Email address copied.');
  assert.equal(app.copy.textContent, 'Copied');
  app.timers[0]();
  assert.equal(app.copy.disabled, false);
  assert.equal(app.copy.textContent, 'Copy email');
});

test('clipboard rejection is reported without a false success or disabled control', async () => {
  const app = loadApp({ clipboard: { async writeText() { throw new Error('Permission denied'); } } });
  await app.copy.listeners.click();
  assert.match(app.status.textContent, /Could not copy.*email link/);
  assert.equal(app.copy.textContent, 'Copy email');
  assert.equal(app.copy.disabled, false);
  assert.equal(app.errors.length, 1);
  assert.equal(app.timers.length, 0);
});

test('browsers without clipboard support show an actionable message', async () => {
  const app = loadApp({ clipboard: null });
  await app.copy.listeners.click();
  assert.match(app.status.textContent, /unavailable.*email link/);
  assert.equal(app.copy.disabled, false);
  assert.equal(app.timers.length, 0);
});
