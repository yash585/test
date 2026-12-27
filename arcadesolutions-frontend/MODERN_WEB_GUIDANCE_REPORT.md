# Modern Web Guidance report — ArcadeOT web app

Date: 2026-11-29 · Scope: `src/` and `index.html` (131 files scanned) · Tool: `modern-web-guidance` skill, CLI skill-version `2026_11_16-268fb9ea`

## Method and limits

1. `legacy-scan src --json`: 52 deterministic rules across 38 guides. This covers about 20% of the guide catalog.
2. Targeted pattern greps for platform features (dialog, popover, anchor positioning, `color-scheme`, reduced motion, `fetchpriority`, `inert`, `autocomplete`, viewport units, and others).
3. Topic searches, then retrieval of the `dialog`, `dark-mode`, `optimize-script-priority`, `viewport-aware-dropdowns`, `interest-triggered-tooltips`, `persistent-toast-notifications`, `accessibility` and `prevent-page-scroll-under-modal-dialog` guides. I compared the code against the dialog, dark-mode, and script-priority guides in detail. The dropdown, tooltip and toast guides were only skimmed, so those findings are lighter.
4. No browser-support policy is documented in `AGENTS.md`. I treated Baseline Widely available as safe and flagged anything newer as optional.

This is a static review. I did not run the app, and I did not edit any source.

## Summary

| # | Finding | Severity | Effort |
|---|---------|----------|--------|
| 1 | Overlays are hand-built `div role="dialog"` instead of `<dialog>` | Medium | Medium |
| 2 | System theme is frozen after first load; no `change` listener | Medium | Small |
| 3 | Lucide script in `<head>` blocks parsing and loads from a third-party CDN | Medium | Small–Medium |
| 4 | `color-scheme` is only declared for dark; no `<meta name="color-scheme">` | Low | Small |
| 5 | Select popover only flips horizontally | Low | Medium |
| 6 | Calendar title hardcodes `'en-US'` | Low | Small |
| 7 | Button glow uses permanent `will-change` and `translateZ(0)` layers | Low | n/a, likely intentional |
| 8 | `route-splash` uses `100vh`, while the rest of the app uses `svh` | Low | Trivial |
| – | `legacy-scan` hit in `Pagination.tsx:73` | Dismissed | – |

## Scan result (dismissed)

`legacy-scan` reported one finding: `ime-safe-enter-submit` at `src/design-system/components/navigation/Pagination.tsx:73`. The listener is on `<input type="number">`, which accepts only digits and has no IME composition. It does not meet the guide's `keepWhen` rubric (text input Enter-to-submit), so it is a false positive. No change is needed. If you want to be defensive, add `&& !e.nativeEvent.isComposing`.

## Findings

### 1. Overlays reimplement what `<dialog>` provides
Guide: `dialog`, `prevent-page-scroll-under-modal-dialog`

Four overlays are custom: `design-system/components/overlays/Modal.tsx`, `components/SetupFlow.tsx`, `components/Spotlight.tsx` and `components/NotificationDrawer.tsx`. Each uses `role="dialog" aria-modal="true"` on a `div` plus hand-written pieces:
- **Escape:** a `document` keydown listener (`Modal.tsx:41`, `SetupFlow.tsx:72`, `NotificationDrawer.tsx:39`).
- **Scroll lock:** `document.body.style.overflow = 'hidden'` (`Modal.tsx:44`, `SetupFlow.tsx:75`). The guide says not to lock scroll this way.
- **Inert page:** only `SetupFlow` sets `inert` on the app root (`SetupFlow.tsx:77`). `Modal` and `NotificationDrawer` do not. With `aria-modal="true"` but no inert background, Tab can reach the page behind them.
- **Focus return:** `setTimeout(..., 0)` focus calls (`Spotlight.tsx:41`, `NotificationDrawer.tsx:38`) and manual restore (`Modal.tsx`).

**Recommendation:** use `<dialog>` with `showModal()` for the modal cases (`Modal`, `SetupFlow`). Add `dialog:modal` and `::backdrop` rules with `overscroll-behavior: contain`. Drop the manual Escape, scroll-lock, and `inert` code, and drop `role`/`aria-modal`. Keep the existing enter/exit animation, but drive it with `@starting-style` and `allow-discrete` transitions instead of `usePresence`. `Spotlight` (a command palette) and `NotificationDrawer` (a side panel) are good candidates for a dialog too, though the drawer could instead be a non-modal panel.

Note: `Modal` has no page usage today. Only `ModalOption` is used (in `SettingsPage`). Fixing `Modal` is a design-system cleanup, while `SetupFlow`, `Spotlight` and the drawer are the overlays users actually see.

### 2. Theme follows the system only until the first load
Guide: `dark-mode`, `dark-mode-toggle`

The guide says any code that reads `matchMedia("(prefers-color-scheme: dark)")` must also handle its `change` event.
- `index.html:11` reads the system preference once.
- `src/theme.ts:18` runs `localStorage.setItem('arcade-theme', mode)` in an effect that fires on mount. So a user who never touched the toggle gets their system theme saved as an explicit choice on first load.
- Later OS light/dark changes are never applied, to the open tab or to future visits.

**Recommendation:** store a value only when the user picks one (a `system` default is optional). Add a `matchMedia(...).addEventListener('change', ...)` listener while no explicit choice is saved.

### 3. Third-party icon script blocks the parser
Guide: `optimize-script-priority`

`index.html:12` loads `https://unpkg.com/lucide@1.66.0/dist/umd/lucide.min.js` as a classic, parser-blocking script in `<head>`. It has no `defer`, no `integrity`, and depends on a CDN being up. `Icon.tsx:25` reads `window.lucide.icons` at render time, so `defer` or `async` alone would render empty icons if the module script ran first. `COMPONENT_LIBRARY.md` documents this CDN setup as intentional.

**Options:**
- **(a) Bundle `lucide`** via npm and import only the icons used. This removes the blocking request and the CDN dependency, and shrinks the payload. It needs a dependency decision under `AGENTS.md`, and the offline/sandbox constraint in `HANDOFF.md` means the install has to happen on the host.
- **(b) Keep the CDN** but make `Icon` tolerate late load, then add `defer`, `fetchpriority="high"` and an SRI hash.

Option (a) is the cleaner fix.

### 4. `color-scheme` is only set for dark
Guide: `dark-mode`

`color-scheme: dark` is emitted only under `[data-mode="dark"]` (`tokens.css:375`, generated by `scripts/build-tokens.mjs:105`). Light mode has no declaration, and there is no `<meta name="color-scheme">`.

**Recommendation:** emit `color-scheme: light` on `:root` and `color-scheme: dark` on `[data-mode="dark"]`. Add `<meta name="color-scheme" content="light dark">`. Edit the generator, not `tokens.css`, which is generated.

### 5. Select popover flips only horizontally
Guide: `viewport-aware-dropdowns`

`Select.tsx:60-64` measures `getBoundingClientRect()` once and sets `is-end` for right-edge overflow. A trigger near the bottom of a short viewport will still push its popover off-screen. Anchor positioning with `position-try-fallbacks` solves both axes but is newly available, so it would need a fallback. This is low priority unless users hit it on short viewports. I only inspected `Select`; `Menu` and `Dropdown` were not reviewed.

### 6. Hardcoded locale
`Calendar.tsx:64` uses `view.toLocaleString('en-US', ...)`. If the app ever needs more than English, pass the user's locale instead of hardcoding one. No other `Intl` or locale formatting exists yet, so keep this in mind when you wire real readings and timestamps from the backend.

### 7. Permanent compositing layers on every Button
`Button.css:36` sets `will-change: opacity; transform: translateZ(0)` on the hover glow, so every button holds permanent compositing layers. The comment in the file says this is deliberate, to avoid a text shift at hover start. It is probably fine at the current scale, but watch memory on pages with many buttons (long tables with row actions).

### 8. Viewport unit
`pages.css:358` `.route-splash { min-height: 100vh }`. The other full-height shells already use `100svh`. Change this one for consistency on mobile browser chrome.

## Already aligned with the guidance

- `prefers-reduced-motion` handled in 11 places, including a global rule in `pages.css:236`.
- 40 `:focus-visible` rules; focus rings are not removed without a replacement.
- `100svh` for the main shells, `rem`-based lengths, `lang="en"`, and a correct viewport meta.
- Live regions on toasts, the loading splash, and the number stepper. Tooltips use `role="tooltip"` and `aria-describedby`.
- `inputMode="numeric"` on OTP, and `autoComplete` set on form fields.
- Dark mode is applied before first paint by the inline script in `index.html`.
- `dangerouslySetInnerHTML` appears once (`EmptyState.tsx:27`). The source is static design-system SVG constants in `emptyIllustrations.ts`, not user input, so it is low risk.

## Suggested order

1. Theme change listener and stop persisting the system default (#2). Small and user-visible.
2. `color-scheme` for light, plus the meta tag (#4), via `build-tokens.mjs`.
3. Decide on bundling Lucide (#3).
4. Move `SetupFlow` and `Modal` to `<dialog>` (#1), then Spotlight and the drawer.
5. Small items: #6 and #8, then #5 if short-viewport clipping shows up.

Suggested `AGENTS.md` line, so later runs know your support target: `**Browser Support:** <fill in, for example "Baseline Widely available only" or "Allow Newly Available features with feature-detected fallbacks">`.

## Modern Web Guidance

- **`dialog`**: I checked the custom overlays against it and recommend `<dialog>` with `showModal()` and no `role`/`aria-modal`, manual `inert`, or Escape handler ("DON'T add `role=\"dialog\"`, `aria-modal`, a focus trap, `inert` toggling or an `Esc` handler").
- **`dark-mode`**: This led to findings #2 and #4, the missing `change` listener and light-mode `color-scheme` ("Any JS reading `matchMedia(\"(prefers-color-scheme: dark)\").matches` MUST also handle its `change` event").
- **`optimize-script-priority`**: This led to finding #3, the parser-blocking Lucide script ("Sequence parser-blocking scripts").
