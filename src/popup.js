/* X Reel popup. Reads and writes the one stored setting. */

(() => {
  'use strict';

  const KEY = 'enabled';
  const api = globalThis.browser ?? globalThis.chrome;
  const toggle = document.getElementById('toggle');
  const note = document.getElementById('note');

  function render(value) {
    toggle.checked = value;
    note.textContent = value ? 'Active on Home and Lists.' : 'Reel mode is off.';
  }

  function load() {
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

  load().then(render);

  toggle.addEventListener('change', () => {
    const value = toggle.checked;
    render(value);
    try {
      const maybe = api.storage.sync.set({ [KEY]: value });
      if (maybe && typeof maybe.catch === 'function') maybe.catch(() => {});
    } catch (error) {
      note.textContent = 'Could not save the setting.';
    }
  });
})();
