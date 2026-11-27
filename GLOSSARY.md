# X Reel

A browser extension that changes how an x.com feed looks. This context covers
the feed display only. It does not cover posting, messaging, or account data.

## Language

**Feed page**:
An x.com page that lists posts in a ranked or chronological order. In scope:
Home and Lists.
_Avoid_: timeline, stream, wall

**Reel mode**:
The display mode where one post fills the screen and the viewer moves between
posts one at a time.
_Avoid_: focus mode, cinema mode, carousel

**Card**:
The on-screen frame that holds exactly one post in reel mode.
_Avoid_: slide, tile, cell, item

**Snapport**:
The part of the viewport that a card aligns to. It is the viewport minus the
strip.
_Avoid_: snap area, viewport

**Strip**:
The thin top area that stays visible for the feed tabs.
_Avoid_: header, top bar

**Module**:
A block in a feed that holds no post, such as a suggestion or a trend list.
Modules are hidden in reel mode.
_Avoid_: widget, card, section

**HUD**:
The small overlay in reel mode. It shows the position of the current card and
the key list.
_Avoid_: overlay, status bar

**Toggle**:
The on/off control for reel mode. It lives in the popup and on `Alt` + `R`.
_Avoid_: switch, enable switch
