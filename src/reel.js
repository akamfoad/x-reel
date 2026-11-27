/*
 * X Reel content script.
 * Applies the reel layout on the x.com Home and Lists feeds.
 * The CSS file holds the layout. This file handles state, keys, and media.
 */

(() => {
  'use strict';

  const KEY = 'enabled';
  const FEED_PATHS = [/^\/home(?:\/|$)/, /^\/i\/lists\//];
  const CARD_SELECTOR = 'article[data-testid="tweet"], article[role="article"]';
  const api = globalThis.browser ?? globalThis.chrome;

  let enabled = true;
  let active = false;
  let strip = 53;
  let lastHref = '';
  let scrollFrame = 0;
  let mutationTimer = 0;
  let helpOpen = false;

  let hud = null;
  let count = null;
  let help = null;
  let navZone = null;
  let domObserver = null;
  let videoObserver = null;
  let scrollBound = false;
  let resizeBound = false;

  /* State ----------------------------------------------------------- */

  function isFeed() {
    return FEED_PATHS.some((pattern) => pattern.test(location.pathname));
  }

  function getEnabled() {
    return new Promise((resolve) => {
      const done = (result) => resolve(result && typeof result[KEY] === 'boolean' ? result[KEY] : true);
      try {
        const maybe = api.storage.sync.get([KEY], done);
        if (maybe && typeof maybe.then === 'function') maybe.then(done);
      } catch (error) {
        resolve(true);
      }
    });
  }

  function setEnabled(value) {
    try {
      const maybe = api.storage.sync.set({ [KEY]: value });
      if (maybe && typeof maybe.catch === 'function') maybe.catch(() => {});
    } catch (error) {
      /* Storage is unavailable. The toggle still works for this page. */
    }
  }

  function apply() {
    if (enabled && isFeed()) activate();
    else deactivate();
  }

  /* Theme ----------------------------------------------------------- */

  function applyTheme() {
    if (!document.body) return;
    const value = getComputedStyle(document.body).backgroundColor;
    const parts = value.match(/[\d.]+/g);
    let light = false;
    if (parts && parts.length >= 3) {
      const red = Number(parts[0]);
      const green = Number(parts[1]);
      const blue = Number(parts[2]);
      const alpha = parts.length > 3 ? Number(parts[3]) : 1;
      light = alpha > 0 && (red + green + blue) / 3 > 128;
    } else {
      light = !matchMedia('(prefers-color-scheme: dark)').matches;
    }
    document.documentElement.dataset.xReelTheme = light ? 'light' : 'dark';
  }

  /* Chrome of the reel ---------------------------------------------- */

  function ensureNavZone() {
    if (navZone || !document.body) return;
    navZone = document.createElement('div');
    navZone.id = 'x-reel-nav-zone';
    document.body.appendChild(navZone);
  }

  function ensureHud() {
    if (hud || !document.body) return;
    hud = document.createElement('div');
    hud.id = 'x-reel-hud';
    count = document.createElement('span');
    hud.appendChild(count);
    document.body.appendChild(hud);

    help = document.createElement('div');
    help.id = 'x-reel-help';
    help.innerHTML = [
      '<dl>',
      '<dt>&#8595; / j</dt><dd>Next post</dd>',
      '<dt>&#8593; / k</dt><dd>Previous post</dd>',
      '<dt>?</dt><dd>Toggle this panel</dd>',
      '<dt>Alt + R</dt><dd>Reel mode on or off</dd>',
      '</dl>',
    ].join('');
    document.body.appendChild(help);
  }

  function removeHud() {
    if (hud) {
      hud.remove();
      hud = null;
      count = null;
    }
    if (help) {
      help.remove();
      help = null;
    }
    helpOpen = false;
  }

  function setStrip(value) {
    strip = Math.round(value);
    document.documentElement.style.setProperty('--x-reel-strip', `${strip}px`);
  }

  function measureStrip() {
    const tablist = document.querySelector('[role="tablist"]');
    let node = tablist;
    while (node && node !== document.body) {
      const rect = node.getBoundingClientRect();
      if (rect.top <= 1 && rect.height >= 24 && rect.height <= 200 && rect.width > 300) {
        setStrip(rect.height);
        return;
      }
      node = node.parentElement;
    }

    const column = document.querySelector('[data-testid="primaryColumn"]');
    if (column) {
      for (const candidate of column.querySelectorAll('div')) {
        const rect = candidate.getBoundingClientRect();
        if (rect.top > 1 || rect.height < 24 || rect.height > 200 || rect.width < 300) continue;
        if (getComputedStyle(candidate).position === 'sticky') {
          setStrip(rect.height);
          return;
        }
      }
    }

    setStrip(53);
  }

  /* Cards ----------------------------------------------------------- */

  function cards() {
    const list = document.querySelectorAll(CARD_SELECTOR);
    const visible = [];
    for (const card of list) {
      if (card.getBoundingClientRect().height > 0) visible.push(card);
    }
    return visible;
  }

  function currentCard(list) {
    const items = list || cards();
    if (!items.length) return null;
    let best = items[0];
    let bestDistance = Infinity;
    for (const card of items) {
      const distance = Math.abs(card.getBoundingClientRect().top - strip);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = card;
      }
    }
    return best;
  }

  function updateCount() {
    if (!count) return;
    const list = cards();
    if (!list.length) {
      count.textContent = '';
      return;
    }
    const current = currentCard(list);
    const index = list.indexOf(current);
    count.textContent = `${index + 1} / ${list.length}`;
  }

  function reveal(card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!card.hasAttribute('tabindex')) card.setAttribute('tabindex', '-1');
    card.focus({ preventScroll: true });
  }

  function move(direction) {
    const list = cards();
    if (!list.length) return;
    const current = currentCard(list);
    const index = current ? list.indexOf(current) : -1;

    if (direction > 0) {
      const rest = current ? current.scrollHeight - current.clientHeight - current.scrollTop : 0;
      if (current && rest > 8) {
        current.scrollBy({
          top: Math.min(rest, Math.max(120, current.clientHeight * 0.85)),
          behavior: 'smooth',
        });
        return;
      }
      const next = list[index + 1];
      if (next) reveal(next);
      return;
    }

    if (current && current.scrollTop > 8) {
      current.scrollBy({
        top: -Math.max(120, current.clientHeight * 0.85),
        behavior: 'smooth',
      });
      return;
    }
    const previous = list[index - 1];
    if (previous) reveal(previous);
  }

  /* Keys ------------------------------------------------------------ */

  function isEditable(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.isContentEditable) return true;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName)) return true;
    return Boolean(node.closest('[contenteditable="true"], [role="textbox"]'));
  }

  function swallow(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function toggleHelp() {
    if (!help) return;
    helpOpen = !helpOpen;
    help.dataset.open = helpOpen ? '1' : '0';
  }

  function onKeyDown(event) {
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      if (event.key === 'r' || event.key === 'R') {
        swallow(event);
        enabled = !enabled;
        setEnabled(enabled);
        apply();
        return;
      }
    }

    if (!active) return;
    if (event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (isEditable(event.target)) return;

    if (event.key === '?') {
      swallow(event);
      toggleHelp();
      return;
    }

    if (event.key === 'Escape' && helpOpen) {
      swallow(event);
      toggleHelp();
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'j' || event.key === 'J') {
      swallow(event);
      move(1);
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'k' || event.key === 'K') {
      swallow(event);
      move(-1);
    }
  }

  /* Media ----------------------------------------------------------- */

  function ensureVideoObserver() {
    if (videoObserver) return;
    videoObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting) {
          if (video.dataset.xReelPaused === '1') {
            delete video.dataset.xReelPaused;
            const played = video.play();
            if (played && typeof played.catch === 'function') played.catch(() => {});
          }
        } else if (!video.paused) {
          video.dataset.xReelPaused = '1';
          video.pause();
        }
      }
    }, { threshold: 0.5 });
  }

  function observeVideos() {
    if (!videoObserver) return;
    for (const video of document.querySelectorAll('video')) {
      if (video.dataset.xReelSeen === '1') continue;
      video.dataset.xReelSeen = '1';
      videoObserver.observe(video);
    }
  }

  /* Observers ------------------------------------------------------- */

  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      updateCount();
    });
  }

  function onMutation() {
    if (mutationTimer) return;
    mutationTimer = setTimeout(() => {
      mutationTimer = 0;
      if (!active) return;
      measureStrip();
      observeVideos();
      updateCount();
    }, 120);
  }

  function onResize() {
    if (!active) return;
    measureStrip();
    updateCount();
  }

  function startObservers() {
    if (!domObserver && document.body) {
      domObserver = new MutationObserver(onMutation);
      domObserver.observe(document.body, { childList: true, subtree: true });
    }
    if (!scrollBound) {
      window.addEventListener('scroll', onScroll, { passive: true });
      scrollBound = true;
    }
    if (!resizeBound) {
      window.addEventListener('resize', onResize, { passive: true });
      resizeBound = true;
    }
  }

  function stopObservers() {
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
    if (videoObserver) {
      videoObserver.disconnect();
      videoObserver = null;
    }
    if (scrollBound) {
      window.removeEventListener('scroll', onScroll);
      scrollBound = false;
    }
    if (resizeBound) {
      window.removeEventListener('resize', onResize);
      resizeBound = false;
    }
    if (mutationTimer) {
      clearTimeout(mutationTimer);
      mutationTimer = 0;
    }
  }

  /* Lifecycle ------------------------------------------------------- */

  function activate() {
    if (active) return;
    active = true;
    document.documentElement.dataset.xReel = 'on';
    applyTheme();
    ensureVideoObserver();
    if (document.body) {
      ensureNavZone();
      ensureHud();
      measureStrip();
      observeVideos();
      startObservers();
      updateCount();
    }
  }

  function deactivate() {
    if (!active) return;
    active = false;
    document.documentElement.removeAttribute('data-x-reel');
    document.documentElement.style.removeProperty('--x-reel-strip');
    stopObservers();
    if (navZone) {
      navZone.remove();
      navZone = null;
    }
    removeHud();
  }

  function whenBody(callback) {
    if (document.body) {
      callback();
      return;
    }
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      callback();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  function watchNavigation() {
    lastHref = location.href;
    setInterval(() => {
      if (location.href === lastHref) return;
      lastHref = location.href;
      apply();
    }, 400);
  }

  function start() {
    apply();
    getEnabled().then((value) => {
      enabled = value;
      apply();
    });

    api.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync' || !changes[KEY]) return;
      enabled = changes[KEY].newValue !== false;
      apply();
    });

    window.addEventListener('keydown', onKeyDown, true);
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (active) applyTheme();
    });

    whenBody(() => {
      if (!active) return;
      ensureNavZone();
      ensureHud();
      measureStrip();
      observeVideos();
      startObservers();
      updateCount();
    });

    watchNavigation();
  }

  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
