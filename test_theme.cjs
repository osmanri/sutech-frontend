const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(`${__dirname}/js/theme.js`, 'utf8');

function setup({dark = false, host, legacyMedia = false, storage = new Map(), blockedStorage = false} = {}) {
  const events = {}, mediaEvents = {};
  const root = {dataset: {}, style: {}};
  const meta = {setAttribute(name, value) { this[name] = value; }};
  const media = {matches: dark};
  media[legacyMedia ? 'addListener' : 'addEventListener'] = legacyMedia
    ? fn => mediaEvents.change = fn : (name, fn) => mediaEvents[name] = fn;
  const window = {matchMedia: () => media, addEventListener: (name, fn) => events[name] = fn};
  window.localStorage = {
    getItem(key) { if(blockedStorage) throw Error('blocked'); return storage.get(key) || null; },
    setItem(key,value) { if(blockedStorage) throw Error('blocked'); storage.set(key,value); },
    removeItem(key) { if(blockedStorage) throw Error('blocked'); storage.delete(key); },
  };
  if (host) window.Telegram = {WebApp: host};
  vm.runInNewContext(source, {window, document: {documentElement: root, querySelector: () => meta, addEventListener() {}}});
  return {window, root, meta, events, change(dark) { media.matches = dark; mediaEvents.change?.(); }};
}
function telegram(version = 8) {
  const calls = [], listeners = [];
  const host = {initData: 'theme-test', colorScheme: 'dark', calls, listeners,
    isVersionAtLeast: value => Number(value) <= version,
    onEvent: (name, fn) => listeners.push({name, fn}),
    setHeaderColor: value => calls.push(['header', value]),
    setBackgroundColor: value => calls.push(['background', value]),
    setBottomBarColor: value => calls.push(['bottom', value])};
  return host;
}
test('the light theme applies before paint and ignores device theme changes', () => {
  for (const dark of [false, true]) {
    const app = setup({dark});
    assert.equal(app.root.dataset.theme, 'light');
    app.change(!dark);
    assert.equal(app.root.dataset.theme, 'light');
    assert.equal(app.root.style.colorScheme, app.root.dataset.theme);
    assert.equal(app.meta.content, '#ffffff');
  }
});
test('outside Telegram the SDK does not change browser chrome', () => {
  const host = telegram(); host.initData = ''; host.colorScheme = 'light';
  const app = setup({dark: true, host});
  assert.equal(app.root.dataset.theme, 'light');
  assert.equal(host.calls.length, 0);
});
test('Telegram gets light chrome even when its own theme is dark', () => {
  const host = telegram(), app = setup({host});
  assert.equal(app.root.dataset.theme, 'light');
  assert.deepEqual(host.calls, [['header','#ffffff'],['background','#ffffff'],['bottom','#ffffff']]);
  app.change(false);
  assert.equal(app.root.dataset.theme, 'light');
  host.colorScheme = 'light'; host.listeners[0].fn();
  assert.equal(app.root.dataset.theme, 'light');
  assert.deepEqual(host.calls.slice(-3), [['header','#ffffff'],['background','#ffffff'],['bottom','#ffffff']]);
});
test('late Telegram SDK connects and repeated connection registers one listener', () => {
  const app = setup(), host = telegram();
  app.window.Telegram = {WebApp: host}; app.events['telegram-ready']();
  app.window.SuTheme.connectTelegram(host);
  assert.equal(app.root.dataset.theme, 'light');
  assert.equal(host.listeners.length, 1);
});
test('older clients only receive calls for custom colors they support', () => {
  const old = telegram(6.5); setup({host: old});
  assert.deepEqual(old.calls, [['background','#ffffff']]);
  const oldest = telegram(6); setup({host: oldest});
  assert.equal(oldest.calls.length, 0);
});
test('one unsupported chrome setter cannot break page theme or remaining setters', () => {
  const host = telegram(); host.setHeaderColor = () => {throw new Error('unsupported');};
  const app = setup({host});
  assert.equal(app.root.dataset.theme, 'light');
  assert.deepEqual(host.calls, [['background','#ffffff'],['bottom','#ffffff']]);
});
test('unknown Telegram scheme still gets the light theme', () => {
  const host = telegram(); host.colorScheme = 'unknown';
  const app = setup({legacyMedia: true, host}); app.change(true);
  assert.equal(app.root.dataset.theme, 'light');
});
test('there is no manual override: a choice saved by an older version is ignored and removed', () => {
  const storage = new Map([['sutech:theme:v1','dark']]), app = setup({dark:true,storage});
  assert.equal(app.root.dataset.theme, 'light');
  assert.equal(storage.size, 0);
  assert.equal(app.window.SuTheme.setPreference, undefined);
  app.change(false);
  assert.equal(app.root.dataset.theme, 'light');
});
test('blocked storage does not break the light theme', () => {
  const blocked = setup({dark:true,blockedStorage:true});
  assert.equal(blocked.root.dataset.theme, 'light');
});
test('all pages declare a single light color scheme before any script runs', () => {
  for (const page of ['index', 'about', 'demo', 'results', 'privacy']) {
    const html = fs.readFileSync(`${__dirname}/${page}.html`, 'utf8');
    assert.match(html, /<meta name="color-scheme" content="light"/);
    assert.doesNotMatch(html, /themeToggle|data-theme-choice|theme-picker/);
  }
});
