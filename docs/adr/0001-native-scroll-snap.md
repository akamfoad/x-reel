# Native scroll snap, not a transform carousel

The reel needs one post per screen, key navigation, and free scrolling. We
snap the document scroller with `scroll-snap-type: y mandatory` and give each
card `scroll-snap-align: start` and `scroll-snap-stop: always`. A
transform-based carousel would need custom wheel, touch, and inertia handling,
and it would hide the real scroll position from x.com's virtualized feed. Snap
keeps trackpad and touch behaviour, keyboard scrolling, and browser scroll
anchoring. The cost is that each card must be exactly one snapport tall, so
the extension flattens x.com's virtualized cells and must re-check them when
the markup changes.

**Considered options**: a transform carousel with custom gestures; plain
`scrollIntoView` on each key press with no snap.

**Consequences**: `scroll-snap-stop` applies only to relative scrolls, so a
programmatic jump can pass several cards. Card height drives everything; a
height change means a layout change.
