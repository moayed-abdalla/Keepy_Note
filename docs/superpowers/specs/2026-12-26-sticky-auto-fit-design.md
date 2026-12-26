# Sticky list vertical auto-fit

## Intent

Pinned list windows should grow and shrink vertically so the window hugs the items. Width stays as it is today. If the user drags the window to a new height, that list keeps the chosen height.

## Goals

- Auto-fit the sticky window height to its content: toolbar, items, color picker when open, and the add-item row.
- Leave horizontal width unchanged except when the user resizes width themselves.
- Stop auto-fitting a list after the user manually changes that window's height.
- Cap height at the current screen work area; if content is taller, keep the cap and let the checklist scroll.
- Keep the existing minimum height of 160.

## Non-goals

- Changing the main Keepy Note hub window.
- Auto-fitting width.
- A control to turn auto-fit back on after a manual height resize.

## Constraints

- Sticky windows are frameless Tauri webviews with custom resize handles.
- Item titles wrap, so height comes from measured content, not item count.
- Existing saved notes have no auto-fit flag; they should start auto-fitting until the user resizes height.

## Approach

Measure the sticky content in the frontend and call the window `setSize` API with the current width and the fitted height. Persist `auto_height` on each sticky. A user resize that changes height sets `auto_height` to false. Programmatic auto-fit resizes do not count as a manual size.

Width-only resizes keep auto-fit on, then remeasure because wrapping can change item height.

## Defaults

- New and existing lists start with auto-fit on.
- Manual height lock lasts for that list until the note is unpinned.
- Add-item row height is included in the fit so hovering does not clip or jump the window.
