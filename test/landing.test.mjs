import test from 'node:test';
import assert from 'node:assert/strict';
import { copyAddress, setupScrollReveals } from '../landing/app.js';
import { filterEvidenceRows } from '../landing/capstone.js';
import { evidence } from '../landing/evidence.js';

const makeControls = () => {
  const input = { value: 'https://kelvin.me.psu.edu/mcp', focused: false, selected: false,
    focus() { this.focused = true; }, select() { this.selected = true; } };
  return { input, button: { disabled: false, textContent: 'Copy address' }, status: { textContent: '' } };
};

test('MCP copy confirms only a successful clipboard write and re-enables the button', async () => {
  const { input, button, status } = makeControls();
  let copied;
  await copyAddress(input, button, status, { async writeText(value) {
    assert.equal(button.disabled, true);
    copied = value;
  } });
  assert.equal(copied, 'https://kelvin.me.psu.edu/mcp');
  assert.equal(button.disabled, false);
  assert.equal(button.textContent, 'Copied');
  assert.match(status.textContent, /Address copied/);
  assert.equal(input.selected, false);
});

test('denied or unavailable clipboard leaves the address selected for manual copying', async () => {
  for (const clipboard of [null, { writeText: async () => { throw new Error('Permission denied'); } }]) {
    const { input, button, status } = makeControls();
    await copyAddress(input, button, status, clipboard);
    assert.equal(input.focused, true);
    assert.equal(input.selected, true);
    assert.equal(button.disabled, false);
    assert.match(status.textContent, /Automatic copy was unavailable/);
    assert.doesNotMatch(status.textContent, /Address copied/);
  }
});

test('evidence filters preserve denominators and distinguish empty search results', () => {
  assert.equal(filterEvidenceRows('options', ' ').length, evidence.options.length);
  const diagramRows = filterEvidenceRows('options', '  DIAGRAM  ');
  assert.ok(diagramRows.length > 0);
  assert.ok(diagramRows.every(row => evidence.options.includes(row)));
  assert.deepEqual(filterEvidenceRows('options', 'no-matching-research-phrase'), []);
  const adjusted = filterEvidenceRows('tests', '', true);
  assert.ok(adjusted.length > 0);
  assert.ok(adjusted.every(row => row[6] < .05));
  assert.ok(adjusted.length < evidence.tests.length);
  // A hidden statistical filter must not remove response options after changing table.
  assert.deepEqual(filterEvidenceRows('options', '', true), evidence.options);
  assert.equal(filterEvidenceRows('tests', 'pressure and temperature fall between table entries').length, 1);
});

test('the learning-resources table preserves the single instructor, TA, or tutor choice', () => {
  const rows = filterEvidenceRows('options', 'Which resources have helped you learn the most');
  const staffHelp = rows.filter(([label]) => /instructor|TAs|tutors/.test(label));
  assert.deepEqual(staffHelp.map(row => row.slice(0, 3)), [['Help from the instructor, TAs, or tutors', 2, 68]]);
});

// Small DOM/event doubles exercise the reveal lifecycle without relying on
// timer delays. Browser checks cover the actual layout and CSS transitions.
function revealFixture({ hash = '', reduced = false } = {}) {
  const events = () => {
    const listeners = new Map();
    return {
      addEventListener(type, listener) { listeners.set(type, listener); },
      removeEventListener(type, listener) { if (listeners.get(type) === listener) listeners.delete(type); },
      dispatch(type, event = {}) { listeners.get(type)?.(event); }
    };
  };
  const node = (top, height = 160, parentElement = null) => ({
    top, height, parentElement, dataset: {}, nodeType: 1, matches: () => true,
    style: { setProperty(name, value) { this[name] = value; } },
    getBoundingClientRect() { return { top: this.top, bottom: this.top + this.height, height: this.height }; },
    contains(target) { return target === this || Boolean(target && this.contains(target.parentElement)); },
    closest() { return null; }
  });
  const section = node(1000, 1400);
  const first = node(1100, 160, section), later = node(2000, 160, section), next = node(3000);
  const preference = { ...events(), matches: reduced };
  const observers = [], mutations = [], candidates = [first, later, next];
  const view = {
    ...events(), innerHeight: 800, innerWidth: 1280, location: { hash }, matchMedia: () => preference,
    requestAnimationFrame: callback => callback(),
    MutationObserver: class {
      constructor(callback) { this.callback = callback; mutations.push(this); }
      observe() {}
    },
    IntersectionObserver: class {
      constructor(callback) { this.callback = callback; this.observed = new Set(); observers.push(this); }
      observe(element) { this.observed.add(element); }
      unobserve(element) { this.observed.delete(element); }
      disconnect() { this.observed.clear(); }
      enter(element) { this.callback([{ target: element, isIntersecting: true }]); }
    }
  };
  const page = { ...events(), activeElement: null,
    querySelector: () => ({}), querySelectorAll: () => candidates,
    getElementById: id => id === 'section' ? section : id === 'later' ? later : null };
  return { page, view, preference, observers, mutations, candidates, node, section, first, later, next };
}

test('opening a section anchor keeps later content available for scroll reveals', () => {
  const f = revealFixture({ hash: '#section' });
  setupScrollReveals({ document: f.page, window: f.view });
  assert.equal(f.first.dataset.revealState, undefined, 'the anchor landing area is immediately readable');
  assert.equal(f.later.dataset.revealState, 'pending', 'a long section must not pre-reveal every later card');
  assert.equal(f.next.dataset.revealState, 'pending');
  f.observers[0].enter(f.later);
  assert.equal(f.later.dataset.revealState, 'visible');
  assert.equal(f.observers[0].observed.has(f.later), false, 'completed reveals are observed only once');
  assert.equal(f.next.dataset.revealState, 'pending');
});

test('same-page anchors reveal the destination without revealing the entire section', () => {
  const f = revealFixture();
  setupScrollReveals({ document: f.page, window: f.view });
  f.view.location.hash = '#section';
  f.view.dispatch('hashchange');
  assert.equal(f.first.dataset.revealState, 'visible');
  assert.equal(f.first.style.transition, 'none');
  assert.equal(f.later.dataset.revealState, 'pending');
  f.view.location.hash = '#later';
  f.view.dispatch('hashchange');
  assert.equal(f.later.dataset.revealState, 'visible');
  assert.equal(f.next.dataset.revealState, 'pending');
});

test('restored viewports and keyboard focus are readable immediately while later cards still reveal', () => {
  const f = revealFixture();
  setupScrollReveals({ document: f.page, window: f.view });
  f.first.top = 100;
  f.view.dispatch('pageshow', { persisted: true });
  assert.equal(f.first.dataset.revealState, 'visible');
  assert.equal(f.first.style.transition, 'none');
  assert.equal(f.later.dataset.revealState, 'pending');
  f.page.dispatch('focusin', { target: { parentElement: f.later } });
  assert.equal(f.later.dataset.revealState, 'visible');
  assert.equal(f.later.style.transition, 'none');
  assert.equal(f.next.dataset.revealState, 'pending');
});

test('reduced-motion preferences never leave pending content hidden', () => {
  const initial = revealFixture({ reduced: true });
  setupScrollReveals({ document: initial.page, window: initial.view });
  assert.equal(initial.observers.length, 0);
  assert.equal(initial.first.dataset.revealState, undefined);
  const changed = revealFixture();
  setupScrollReveals({ document: changed.page, window: changed.view });
  changed.preference.dispatch('change', { matches: true });
  for (const element of [changed.first, changed.later, changed.next]) {
    assert.equal(element.dataset.revealState, 'visible');
    assert.equal(element.style.transition, 'none');
  }
  assert.equal(changed.observers[0].observed.size, 0);
});

test('opening a hidden preview registers scroll reveals once its viewport exists', () => {
  const f = revealFixture();
  f.view.innerHeight = 0;
  f.view.innerWidth = 0;
  setupScrollReveals({ document: f.page, window: f.view });
  assert.equal(f.first.dataset.revealState, undefined);
  f.view.innerHeight = 800;
  f.view.innerWidth = 1280;
  f.view.dispatch('resize');
  assert.equal(f.first.dataset.revealState, 'pending');
  f.observers[0].enter(f.first);
  f.view.dispatch('resize');
  assert.equal(f.first.dataset.revealState, 'visible', 'resizing must not re-hide a completed reveal');
});

test('late-rendered content receives scroll reveals without rearming existing blocks', () => {
  const f = revealFixture();
  setupScrollReveals({ document: f.page, window: f.view });
  f.observers[0].enter(f.first);
  const guide = f.node(3500);
  f.candidates.push(guide);
  f.mutations[0].callback([{ addedNodes: [guide] }]);
  assert.equal(guide.dataset.revealState, 'pending');
  assert.equal(f.observers[0].observed.has(guide), true);
  assert.equal(f.first.dataset.revealState, 'visible');
});
