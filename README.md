# Dream Recorder

Dream Recorder is a static, dependency-free browser app for recording, saving, searching, and revisiting dreams. It runs as a single page with plain HTML, CSS, and JavaScript — no build step, packages, backend, or account required. Entries are kept privately in your browser's `localStorage`.

## Features

### Capturing dreams
- **Title and description form** with a 120-character title limit and a 5,000-character description limit (`maxlength`), required-field validation, inline `aria-live`/`role="alert"` error messages, a gentle shake on invalid fields, and a live character counter for the description.
- **Quick save shortcut:** press `Ctrl + Enter` (or `Cmd + Enter` on macOS) while focused in the description field to submit the form.
- **Newest first:** saved dreams appear at the top of the journal with a localized date, calendar icon, and line-break-preserving description, plus a confirmation toast.

### Finding and reviewing
- **Live search** across both dream titles and descriptions (case-insensitive substring matching), with matching text highlighted in `<mark>` elements in titles and descriptions.
- **Search status and clearing:** a status line reports the number of matching dreams; use the clear-search button or press `Escape` in the search field to reset. Saving a dream also clears an active search.
- **Count badge and empty states:** shows the total number of saved dreams, a "Your dream journal is waiting" state when empty, and a "No matching dreams found" state when a search returns nothing.

### Deleting and recovering
- **Per-entry Delete button** removes a dream (with a brief fade-out animation when motion is allowed) and shows a toast with an **Undo** button for 5.5 seconds (`5500 ms`).
- **Undo** restores the most recently deleted dream at its original position and saves it again. Regular notifications (such as save confirmations) auto-dismiss after 3.8 seconds (`3800 ms`).

### Appearance, accessibility, and privacy
- **Dark, starry Galactic Blue theme** with a fixed gradient backdrop, drifting nebula glows, and a generated starfield of 46 twinkling stars; layout adjusts for narrow screens.
- **Reduced-motion support:** honors `prefers-reduced-motion` by disabling animations/transitions in CSS and skipping the delete fade animation in JavaScript.
- **Accessibility:** semantic landmarks, `aria-live` status regions, visually hidden search label, descriptive delete button labels, and visible focus indicators.
- **Privacy:** stored privately in your browser's `localStorage` — no server, network requests, or encryption. If storage is full or disabled, the app shows a warning toast instead of crashing.

## How to run

No installation or build tooling is needed:

1. Open `index.html` directly in a modern browser. `style.css` and `script.js` are loaded as relative files from the same folder, and the favicon is an inline SVG data URI.
2. Optional: serve the folder with any local static HTTP server (for example, run `python -m http.server` in this directory and open the localhost address it prints).

> Note: `localStorage` is scoped per browser and origin, so opening the page as a `file://` URL and via `http://localhost` use separate storage. Your dreams stay in whichever browser/origin you used.

## How to test

There is no automated test suite; verification is manual:

1. **Empty state:** open `index.html` with no saved entries (or delete the `dream_recorder_entries_v1` key in browser DevTools → Application → Local Storage). Confirm `"0 dreams"` and the "Your dream journal is waiting" message.
2. **Validation:** submit an empty form and confirm both inline error messages appear and focus moves to the title. Fill only the title (or only the description) and confirm the remaining field's error.
3. **Length limits:** type past 120 characters in the title and 5,000 in the description; confirm the inputs stop at those limits and the character counter updates as you type.
4. **Save:** enter a title and multi-line description, click **Save Dream**, and confirm the card appears at the top with a formatted date, preserved line breaks, an incremented count, a toast, and a cleared form.
5. **Shortcut:** focus the description field and press `Ctrl + Enter` (`Cmd + Enter` on macOS); confirm it saves like the button.
6. **Persistence:** reload the page and confirm your entries are still present.
7. **Search and highlighting:** type a word from a title or description; confirm live filtering, highlighted matches, the status line, and the clear-search button. Press `Escape` in the search field to clear it.
8. **Delete and undo:** click **Delete** on a card, then click **Undo** in the toast within 5.5 seconds; confirm the dream returns to its original position. Delete another card and let the toast expire; reload and confirm that deletion persisted.
9. **Reduced motion:** enable "Reduce motion" in your OS/browser settings and confirm animations are suppressed while saving, searching, deleting, and undoing still work.
10. **Storage failure:** block or disable storage (or corrupt the `dream_recorder_entries_v1` value), then save a dream; confirm the app does not crash and shows the localStorage warning toast when writing fails.

## Storage and data format

- **Key:** `dream_recorder_entries_v1` in `localStorage`.
- **Value:** a JSON array of entry objects, each with `id` (string), `title` (string), `description` (string), and `createdAt` (ISO timestamp string). IDs come from `crypto.randomUUID()` with a timestamp/random fallback.
- **Loading:** missing, invalid JSON, or non-array values are treated as an empty journal; items missing string `id`, `title`, or `description` are filtered out.
- **Writing:** if `localStorage.setItem` throws (e.g. storage full or disabled), a warning toast is displayed rather than an unhandled error.

## Files

- `index.html` — page structure, form, journal section, search controls, empty state, footer, and toast markup.
- `style.css` — dark, starry Galactic Blue theme, animations, responsive rules, and `prefers-reduced-motion` handling.
- `script.js` — persistence, validation, rendering, search highlighting, delete/undo toast behavior, and starfield generation.
- `README.md` — this documentation.
