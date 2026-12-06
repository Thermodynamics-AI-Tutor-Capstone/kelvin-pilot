// Reading and navigation work without JavaScript; copying is progressively enhanced.
export async function copyAddress(input, button, status, clipboard = globalThis.navigator?.clipboard) {
  button.disabled = true;
  try {
    if (!clipboard?.writeText) throw new Error('Clipboard unavailable');
    await clipboard.writeText(input.value);
    button.textContent = 'Copied';
    status.textContent = 'Address copied. Paste it into your AI app’s connection settings.';
  } catch {
    input.focus();
    input.select();
    button.textContent = 'Try copying again';
    status.textContent = 'Automatic copy was unavailable. The address is selected; copy it using your device’s copy command.';
  } finally {
    button.disabled = false;
  }
}

export function setupScrollReveals({ document: page = globalThis.document, window: view = globalThis.window } = {}) {
  if (!page || !view || !('IntersectionObserver' in view)) return;
  const preference = view.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches) return;

  const selector = [
    '.section-heading', '.system-node', '.kelvin-system figcaption',
    '.teaching-root', '.teaching-route', '.teaching-examples > p', '.teaching-examples > h2',
    '.teaching-situations > details', '.teaching-feedback',
    '.teaching-foundation', '.decision-assessment > article', '.decision-method-note', '.connect-intro', '.endpoint-card', '.client-guide',
    '.account-connection', '.pilot-note', '.capstone-teaser > div',
    '.research-stage', '.research-takeaway', '.deliverable-row', '.usage-layout > *',
    '.practice-guide', '.prototype-card', '.creator-card', '.usage-cloud-heading', '.usage-cloud-words', '.usage-theme-detail'
  ].join(', ');
  const hashTarget = () => {
    try { return page.getElementById(decodeURIComponent(view.location.hash.slice(1))); }
    catch { return null; }
  };
  const containsAnchor = (element, anchor) => {
    if (!anchor) return false;
    if (element.contains(anchor)) return true;
    if (!anchor.contains(element)) return false;
    // A section link should show its landing area immediately, not pre-reveal
    // every card in a long section before the reader has scrolled to it.
    const bounds = element.getBoundingClientRect();
    const start = anchor.getBoundingClientRect().top;
    return bounds.top < start + view.innerHeight && bounds.bottom > start;
  };
  const pending = new Set();
  const registered = new WeakSet();

  const observer = new view.IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) reveal(entry.target);
    });
  }, {
    // The zero threshold also reveals blocks taller than the viewport.
    threshold: [0, 0.08],
    rootMargin: '0px 0px -32px 0px'
  });

  function reveal(element, immediate = false) {
    if (!pending.delete(element)) return;
    if (immediate) {
      element.style.setProperty('--reveal-delay', '0ms');
      element.style.transition = 'none';
    }
    element.dataset.revealState = 'visible';
    observer.unobserve(element);
  }

  function revealFocus(event) {
    pending.forEach(element => {
      if (element.contains(event.target)) reveal(element, true);
    });
  }

  function revealAnchor() {
    const target = hashTarget();
    pending.forEach(element => {
      if (containsAnchor(element, target)) reveal(element, true);
    });
  }

  function revealReducedMotion(event) {
    if (event.matches) pending.forEach(element => reveal(element, true));
  }

  function revealRestoredViewport() {
    // Back/forward restoration may change the scroll position after module
    // initialization. Keep that viewport readable without replaying completed
    // reveals or leaving already-visible content waiting for an observer tick.
    registerCandidates();
    revealAnchor();
    pending.forEach(element => {
      const bounds = element.getBoundingClientRect();
      if (bounds.top < view.innerHeight && bounds.bottom > 0) reveal(element, true);
    });
  }

  function registerCandidates() {
    // Hidden preview panes can initially have a zero-sized viewport. Wait for
    // their real layout rather than permanently deciding there is no content.
    if (preference.matches || view.innerHeight <= 0 || view.innerWidth <= 0) return;
    const anchor = hashTarget();
    const siblingCounts = new Map();
    const candidates = [...page.querySelectorAll(selector)].filter(element => !element.parentElement?.closest(selector));
    candidates.forEach(element => {
      if (registered.has(element)) return;
      const bounds = element.getBoundingClientRect();
      if (bounds.height <= 0) return;
      registered.add(element);
      if (bounds.top < view.innerHeight || element.contains(page.activeElement) || containsAnchor(element, anchor)) return;
      const index = siblingCounts.get(element.parentElement) || 0;
      siblingCounts.set(element.parentElement, index + 1);
      element.style.setProperty('--reveal-delay', [0, 70, 120, 160][Math.min(index, 3)] + 'ms');
      element.dataset.revealState = 'pending';
      pending.add(element);
      observer.observe(element);
    });
  }

  let refreshQueued = false;
  const refresh = () => {
    if (refreshQueued) return;
    refreshQueued = true;
    view.requestAnimationFrame(() => {
      refreshQueued = false;
      revealRestoredViewport();
    });
  };

  page.addEventListener('focusin', revealFocus);
  view.addEventListener('hashchange', revealAnchor);
  view.addEventListener('pageshow', revealRestoredViewport);
  view.addEventListener('resize', refresh);
  preference.addEventListener('change', revealReducedMotion);
  if ('MutationObserver' in view) {
    const root = page.querySelector('main');
    if (root) new view.MutationObserver(records => {
      // Capstone guides are rendered by a separate module. Register them if
      // that module finishes later, without observing our own style changes.
      if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1
        && (node.matches(selector) || node.querySelector(selector))))) refresh();
    }).observe(root, { childList: true, subtree: true });
  }
  registerCandidates();
}

if (typeof document !== 'undefined') {
  // Preserve bookmarks to the teaching content after its move to a dedicated page.
  const redirectTeachingBookmark = () => {
    const teachingHash = window.location.hash;
    if (document.body.classList.contains('home-page')
      && ['#teaching-logic', '#teaching-examples', '#teaching-title'].includes(teachingHash)) {
      window.location.replace('/teaching' + teachingHash);
    }
  };
  redirectTeachingBookmark();
  window.addEventListener('hashchange', redirectTeachingBookmark);

  setupScrollReveals();
  document.querySelectorAll('[data-copy]').forEach(button => {
    const input = document.getElementById(button.dataset.copy);
    const status = document.getElementById(input?.getAttribute('aria-describedby'));
    if (!input || !status) return;
    button.hidden = false;
    button.addEventListener('click', () => copyAddress(input, button, status));
  });

  const hero = document.querySelector('.hero-stage');
  if (hero) {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    const syncMotion = () => {
      hero.dataset.motionPaused = String(!visible || document.hidden || preference.matches);
    };
    preference.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncMotion);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncMotion(); }).observe(hero);
    }
    syncMotion();
  }
}

// Keep the static diagram connectors attached to their HTML cards as text and layout resize.
function setupSystemWires() {
  const namespace = 'http://www.w3.org/2000/svg';
  const names = ['question', 'course', 'ai', 'mcp', 'help', 'professor', 'learning'];
  document.querySelectorAll('.kelvin-system').forEach((figure, index) => {
    const svg = figure.querySelector('.system-wires');
    const nodes = Object.fromEntries(names.map(name => [name, figure.querySelector('[data-flow-node="' + name + '"]')]));
    if (!svg || names.some(name => !nodes[name])) return;

    let framePending = false;
    const draw = () => {
      framePending = false;
      const bounds = svg.getBoundingClientRect();
      if (window.matchMedia('(max-width: 700px)').matches || !bounds.width || !bounds.height) {
        svg.replaceChildren();
        return;
      }
      const boxes = Object.fromEntries(names.map(name => {
        const rect = nodes[name].getBoundingClientRect();
        return [name, {
          left: rect.left - bounds.left, right: rect.right - bounds.left,
          top: rect.top - bounds.top, bottom: rect.bottom - bounds.top,
          width: rect.width, height: rect.height,
          x: rect.left - bounds.left + rect.width / 2,
          y: rect.top - bounds.top + rect.height / 2
        }];
      }));
      if (names.some(name => !boxes[name].width || !boxes[name].height)) {
        svg.replaceChildren();
        return;
      }

      svg.setAttribute('viewBox', '0 0 ' + bounds.width + ' ' + bounds.height);
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const fragment = document.createDocumentFragment();
      const add = (tag, attributes, parent = fragment) => {
        const element = document.createElementNS(namespace, tag);
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
        parent.appendChild(element);
        return element;
      };
      const defs = add('defs', {});
      const arrowId = 'kelvin-system-arrow-' + index;
      const returnId = 'kelvin-system-return-' + index;
      [[arrowId, '#829eb8'], [returnId, '#dfaa71']].forEach(([id, color]) => {
        const marker = add('marker', {
          id, viewBox: '0 0 9 9', markerWidth: 9, markerHeight: 9,
          refX: 8, refY: 4.5, orient: 'auto', markerUnits: 'userSpaceOnUse'
        }, defs);
        add('polygon', { points: '1,1 8,4.5 1,8', fill: color }, marker);
      });
      const wire = (d, arrow = true, returning = false) => {
        const attributes = {
          d, class: returning ? 'system-wire-return' : 'system-wire',
          'stroke-linejoin': 'round', 'stroke-linecap': 'round',
          'vector-effect': 'non-scaling-stroke'
        };
        if (arrow) attributes['marker-end'] = 'url(#' + (returning ? returnId : arrowId) + ')';
        add('path', attributes);
      };
      const label = (copy, x, y, returning = false) => {
        const attributes = {
          x, y, class: returning ? 'system-wire-return-label' : 'system-wire-label',
          'text-anchor': 'middle'
        };
        if (returning) attributes.transform = 'rotate(-90 ' + x + ' ' + y + ')';
        const text = add('text', attributes);
        text.textContent = copy;
      };
      const vertical = (from, to) => {
        const middle = (from.bottom + to.top) / 2;
        wire('M ' + from.x + ' ' + from.bottom + ' V ' + middle + ' H ' + to.x + ' V ' + to.top);
      };
      const { question, course, ai, mcp, help, professor, learning } = boxes;
      vertical(question, ai);
      vertical(course, mcp);
      vertical(ai, help);
      vertical(mcp, professor);

      const middleX = (ai.right + mcp.left) / 2;
      const requestY = ai.top + ai.height * 0.4;
      const receiveY = mcp.top + mcp.height * 0.4;
      const contextY = mcp.top + mcp.height * 0.72;
      const responseY = ai.top + ai.height * 0.72;
      wire('M ' + ai.right + ' ' + requestY + ' H ' + middleX + ' V ' + receiveY + ' H ' + mcp.left);
      wire('M ' + mcp.left + ' ' + contextY + ' H ' + middleX + ' V ' + responseY + ' H ' + ai.right);
      label('MCP request', middleX, (requestY + receiveY) / 2 - 10);
      label('Course context', middleX, (contextY + responseY) / 2 - 10);

      const rem = Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
      const joinY = learning.top - 1.7 * rem;
      [help, professor].forEach(node => {
        wire('M ' + node.x + ' ' + node.bottom + ' V ' + joinY + ' H ' + learning.x, false);
      });
      wire('M ' + learning.x + ' ' + joinY + ' V ' + learning.top);

      const returnX = bounds.width - 24;
      wire('M ' + professor.right + ' ' + professor.y + ' H ' + returnX + ' V ' + course.y + ' H ' + course.right, true, true);
      label('Updated course material', returnX + 13, (professor.y + course.y) / 2, true);
      svg.replaceChildren(fragment);
    };
    const schedule = () => {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(draw);
    };

    if ('ResizeObserver' in window) {
      const observer = new window.ResizeObserver(schedule);
      observer.observe(figure);
      names.forEach(name => observer.observe(nodes[name]));
    } else {
      window.addEventListener('resize', schedule);
    }
    document.fonts?.ready.then(schedule);
    schedule();
  });
}

if (typeof document !== 'undefined') setupSystemWires();
