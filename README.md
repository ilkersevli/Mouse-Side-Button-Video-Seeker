# Mouse Side-Button Video Seeker

A lightweight Tampermonkey/Violentmonkey user script that uses mouse back/forward buttons (`button 3` / `button 4`) to seek HTML5 videos while preventing accidental browser history navigation in video contexts and fullscreen mode.

## Key Features

- **Context-Aware Navigation Blocking:** Intercepts side-button browser navigation on pages with videos or in fullscreen mode, while keeping normal history navigation accessible with `Shift` (outside fullscreen).
- **Adjustable Seek Steps:** Supports standard seeking (`10s`) and extended seeking with `Ctrl` (`30s`).
- **Smart Video Selection:** Prioritizes actively playing, visible videos above minimum size/duration thresholds and falls back cleanly to the last interacted video.
- **Rapid Seek Stability:** Tracks `pendingTarget` across rapid consecutive clicks so seeking remains responsive before the player updates `currentTime`.
- **Non-Intrusive Visual Feedback:** Displays a brief floating indicator (`-10s` / `+10s`) without blocking playback controls.

## Installation

1. Install a user script manager such as **Tampermonkey** or **Violentmonkey**.
2. Open `mouse-video-seeker.user.js` in this repository and click **Raw** (or copy its contents into a new user script).
3. Save and enable the script.

## Controls & Configuration

| Action / Modifier | Behavior |
| :--- | :--- |
| **Mouse Back (`button 3`)** | Seek backward (`10s` default) |
| **Mouse Forward (`button 4`)** | Seek forward (`10s` default) |
| **`Ctrl` + Side Button** | Larger seek step (`30s` default) |
| **`Shift` + Side Button** | Allow normal browser back/forward navigation (outside fullscreen) |

You can customize durations, size/duration filters, sticky duration (`stickyMs`), and fullscreen behavior directly inside the `CONFIG` object at the top of `mouse-video-seeker.user.js`.

## Technical Notes

- Runs at `document-start` in the capture phase (`capture: true, passive: false`) so `preventDefault()` and `stopImmediatePropagation()` execute before page or default navigation handlers.
- Deduplicates paired `pointerdown` / `mousedown` events from a single physical click to avoid double-seeking.
- Uses `@grant none` with zero external network requests or storage dependencies.

## License

This project is licensed under the [MIT License](LICENSE).
