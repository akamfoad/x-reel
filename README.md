# X Reel

A browser extension for x.com. It turns the Home feed and Lists feeds into a
one-post-per-screen layout, like Instagram Reels or TikTok.

- One post fills the screen.
- `ArrowUp` / `ArrowDown` or `j` / `k` moves between posts.
- Native scrolling stays. CSS scroll snap aligns each post to the screen.
- `Alt` + `R` turns reel mode on or off.
- The popup has the same switch.

The extension does not read, store, or send post content. The only stored value
is the on/off switch.

## Install

Build first:

```sh
./build.sh
```

This writes `dist/chrome`, `dist/firefox`, and a zip for each browser.

### Chrome or Edge

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick `dist/chrome`.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on**.
3. Pick `dist/firefox/manifest.json`.

Firefox removes temporary add-ons when the browser closes. For a permanent
install, sign `dist/x-reel-firefox.zip` on addons.mozilla.org.

## Use

Reel mode is on by default on these pages:

- `x.com/home`
- `x.com/i/lists/*`

| Key | Action |
| --- | --- |
| `ArrowDown`, `j` | Next post. Scrolls inside a long post first. |
| `ArrowUp`, `k` | Previous post. |
| `?` | Show or hide the key list. |
| `Alt` + `R` | Reel mode on or off. |

The left navigation appears when the pointer touches the left edge. The right
column, the composer, and every non-post module are hidden.

## Layout

```
src/            extension source, shared by both browsers
  manifest.chrome.json
  manifest.firefox.json
  reel.css      reel layout, scoped to html[data-x-reel="on"]
  reel.js       state, keys, media, observers
  popup.*       the on/off switch
  icons/        generated PNG icons
build.sh        copies src to dist, writes each manifest, zips both
tools/          icon generator
docs/adr/       decisions
```

## Notes

- The layout depends on x.com's DOM. A large markup change can break it. The
  selectors use `data-testid` and `role` attributes, which change less often
  than class names.
- x.com virtualizes the feed. The extension turns the virtualized cells back
  into normal flow, so the snap points stay stable.
- Reel mode is active only on the two page types above. Profile, search, and
  post detail pages keep the normal layout.

## License

MIT
