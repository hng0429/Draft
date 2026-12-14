---
name: apple-hig-web
description: Apply Apple's Human Interface Guidelines (iOS look, feel and UX) to a web page or PWA so it feels native on iPhone/iPad and still works on Android and desktop. Use when building or restyling mobile web UI "like an iPhone app", "Apple style", "HIG", or when reviewing such UI for iOS conventions (navigation bar, tab bar, inset grouped lists, sheets, action sheets, menus, segmented controls, Dynamic Type, dark mode, safe areas).
---

# Apple HIG for the web

Make a web UI behave like a well-made iOS app: clear hierarchy, content first, familiar controls, and system-consistent colour, type and motion. This skill is this project's applied summary, translated into CSS/HTML/JS. The reference implementation is `docs/` in this repository (`docs/style.css` holds the tokens).

**Use together with the two installed skills — they take precedence where they go deeper:**
- `apple-design-skill` (screen rules: review lenses, severity scale, tokens with contrast, Liquid Glass checklist, web build track). Run its review process for any audit.
- `apple-design` (motion rules: response, interruptibility, springs, velocity handoff, momentum projection, rubber-banding, materials, reduced motion).
- Liquid Glass on the web: read `references/liquid-glass-js.md` before reaching for a WebGL glass library.

## 0. Ground rules
- **Content first.** Chrome (bars, controls) is translucent and recedes; the content scrolls underneath it.
- **One tint colour** for everything interactive (buttons, links, selected tabs, toggles). Do not colour non-interactive text with it.
- **Familiar over novel.** Use the standard pattern (tab bar, nav bar, list, sheet) before inventing one. No floating action buttons, no toasts at the bottom, no emoji as icons.
- **Do not copy Apple assets.** SF Pro and SF Symbols are licensed for Apple platforms only: use the system font stack (`-apple-system, system-ui`) and draw your own simple line icons in the same spirit (24×24, round caps, ~1.8 stroke, filled variant for selected tab items).
- **Every platform.** The same page must still work on Android Chrome and desktop: feature-detect (`backdrop-filter`, `-apple-system-body`), never UA-gate core features.

## 1. Tokens

### Colour (light / dark)
| Token | Light | Dark | Use |
|---|---|---|---|
| accent (systemBlue) | `#007AFF` | `#0A84FF` | icons, focus ring, progress (not text) |
| tint = accent-text | `#0062CE` | `#3F9EFF` | blue **text** (links, bar buttons, tinted buttons): ≥4.5:1 |
| accent-fill | `#0071EC` | `#0974DF` | fill **under white text** (filled button, selected chip/day): ≥4.5:1 (`#007AFF` gives 4.02) |
| red | `#FF3B30` | `#FF453A` | destructive icons, "today" |
| red-text | `#D70015` | `#FF6961` | destructive **text** (`#FF3B30` gives 3.55 on white) |
| green | `#34C759` | `#30D158` | success, completed |
| orange | `#FF9500` | `#FF9F0A` | warnings |
| groupedBackground | `#F2F2F7` | `#000000` | page behind inset lists |
| secondaryGroupedBackground (cell) | `#FFFFFF` | `#1C1C1E` | list cells |
| elevated cell (in sheets) | `#FFFFFF` | `#2C2C2E` | cells on a sheet |
| label | `#000000` | `#FFFFFF` | primary text |
| secondaryLabel | `rgba(60,60,67,.73)` | `rgba(235,235,245,.6)` | subtitles (light .6 fails: 3.29 on grouped bg) |
| tertiaryLabel | `rgba(60,60,67,.3)` | `rgba(235,235,245,.3)` | chevrons, grabber (decorative only) |
| placeholder | `rgba(60,60,67,.76)` | `rgba(235,235,245,.6)` | field hints (≥4.5:1) |
| separator | `rgba(60,60,67,.29)` | `rgba(84,84,88,.65)` | 0.5px hairlines |
| tertiaryFill | `rgba(118,118,128,.12)` | `rgba(118,118,128,.24)` | search fields, segmented track, pill inputs |
| Liquid Glass (regular) | `rgba(255,255,255,.66)` + gradient tint + `blur(28px) saturate(150%)` | `rgba(30,30,32,.66)` + same | functional layer only (see §2a) |

Category/accent colours for glyph circles (Maps-like): orange `#FF9500`, brown `#A2845E`, pink `#FF2D55`, indigo `#5856D6`, cyan `#32ADE6`, purple `#AF52DE`, mint `#00C7BE`, green `#34C759`. Always white glyph on top.

### Type (iOS default Dynamic Type sizes, base 17pt)
Large Title 34 bold · Title1 28 bold · Title2 22 bold · Title3 20 semibold · Headline 17 semibold · Body 17 · Callout 16 · Subheadline 15 · Footnote 13 · Caption1 12 · Caption2 11.
- Express sizes in `rem` with `html { font-size: 106.25% }` (17px) and `@supports (font: -apple-system-body) { html { font: -apple-system-body } }` so iOS **Dynamic Type** scales the whole UI.
- Font stack: `-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", system-ui, "Noto Sans KR", Roboto, sans-serif`.
- Use `font-variant-numeric: tabular-nums` for times and distances.

### Metrics
- Minimum hit target **44×44 px**. Rows ≥ 44px tall, 16px side padding.
- Inset grouped list: 16px margin from screen edges, corner radius 10–12px, 0.5px separators **inset** to the text start (not full width).
- Nav bar 44px + `env(safe-area-inset-top)`; floating capsule tab bar 58px, `max(safe-area-inset-bottom, 8px)` from the bottom. Use `viewport-fit=cover` and safe-area insets everywhere something touches an edge.
- Large buttons 50px tall, radius 12px. Segmented control 32px, radius 9px (thumb 7px).

### Motion (see the `apple-design` skill)
- Feedback on press, not release: `:active { transform: scale(.95–.97) }` with `100ms ease-out`; add a passive `touchstart` listener so iOS Safari paints `:active` immediately.
- Anything the finger drives (sheets) runs on a **spring** (`spring()` in `docs/app.js`, Apple's damping ratio + response): starts from the on-screen value, inherits release velocity, decides dismiss vs. return from the **projected** endpoint, rubber-bands past the rest position, and can be grabbed again mid-flight. Defaults: damping 1.0 / response .4; bounce (damping .8, response .3) only after a flick.
- Non-gesture transitions: `cubic-bezier(.32,.72,0,1)`, .32–.5s; enter and exit along the same path; menus scale from their trigger (`transform-origin`).
- Selection indicators (tab lens, segmented thumb) are one element that slides between options.
- `prefers-reduced-motion: reduce` → short opacity cross-fades instead of slides/springs, not "no feedback".

## 2. Structure & navigation
- **Tab bar**: floating Liquid Glass capsule (2–5 items) for top-level sections. Icon + short label (≥11px). Selected = tint + filled icon + a sliding inner lens; others = label colour. Content (incl. the map) extends beneath it. Tabs never disappear.
- **Navigation bar** per screen: no background of its own. Inline title centred (17 semibold); bar buttons grouped in one glass capsule on the right. At the top of a scroll view use a **Large Title** (34 bold, negative tracking) in the content; when it scrolls away fade the inline title in and show the **scroll edge effect** (a blurred band fading out below the bar) instead of a hairline or a solid fill.

### 2a. Liquid Glass rules (from `apple-design-skill` › `references/hig/liquid-glass.md`)
- Only on the floating functional layer: tab bar, bar-button group, menus, action sheets, HUD, map controls. Never on lists, cards or rows.
- Recipe: translucent fill 60–80% + top→bottom gradient tint + `blur(20–40px) saturate(1.2–1.5)` + inset top rim light + inset bottom edge light + 0.5px line + soft shadow. Text-heavy glass (menus) gets a thicker fill.
- Big surfaces that animate (sheets) stay opaque: `backdrop-filter` on a large moving layer is expensive.
- `prefers-reduced-transparency` → opaque `--glass-solid`; `prefers-contrast: more` → near-solid fill, darker labels and a visible outline.
- A **title menu** (large title + small chevron) may switch context (e.g. which trip). Keep the chevron tint-coloured and small.
- Primary "add" action lives in the nav bar (`+`, like Calendar) and/or as the last row of a list in tint ("+ New item", like Reminders). Not a FAB.
- A horizontal **date strip** (weekday letter, day number in a circle, dot when there is content) is the Calendar idiom for choosing a day. Selected = filled tint circle; today = red number.

## 3. Components
- **Inset grouped list**: the default container for content and forms. Section header above (Footnote secondary, or a prominent Title3 header), optional footer explanation below (Footnote secondary).
- **Row**: leading glyph (optional) → title (Body) + subtitle (Subheadline secondary) → trailing value/accessory. Use a chevron (`tertiaryLabel`) only when the row navigates to detail.
- **Detail sheet** (Maps place card / Calendar event style): big title, secondary metadata line, a row of equal **action tiles** (icon over caption; the main action filled with tint), then info rows (key in Footnote secondary, value in Body), and a destructive row ("Delete …", red, centred) in its own group at the bottom.
- **Forms**: grouped rows with placeholders instead of labels for text fields; key/value rows for pickers with the value in a gray pill (compact date/time picker style). Sheet nav bar = `Cancel` (left) · title · `Done/Add` (right, semibold, disabled until valid).
- **Sheets**: spring up from the bottom, grabber (36×5), 22px top corners, backdrop dim tracks the sheet position, drag the header to dismiss (1:1, velocity-aware). Large detent for forms, content-height for details. Background = grouped bg (opaque); cells = elevated cell colour.
- **Action sheet** for choices and for confirming destructive actions (never `window.confirm`): grouped buttons (20px text, 57px tall), destructive in red, separate bold **Cancel** group.
- **Pull-down menu** from `…` (ellipsis.circle) or a title chevron: material popover, 44px rows, label left + icon right, thick separators between groups, checkmark on the leading side for the current choice, destructive items red and last.
- **Segmented control** for 2–5 mutually exclusive options that filter the current view; apply immediately (no "Search" button).
- **Capsule chips** with coloured glyph circles for categories (Maps style). Selected = accent-fill background.
- **Search field**: tertiary fill, radius 10, magnifier glyph, placeholder in tertiary label, return key = search.
- **Buttons**: filled (accent-fill bg, white), tinted (tint 14% bg, tint text), plain (tint text). One — at most two — prominent buttons per view.
- **Empty state** (ContentUnavailableView): large gray glyph, Title2 headline, secondary description, then one filled button and optional plain buttons.
- **Progress**: spoked activity indicator for unknown duration; thin 4px progress bar for known progress.
- **Feedback**: brief HUD capsule sliding from the top with a glyph ("Copied", "Added"). Errors that block the user go in the content (empty state) or an alert, not in a HUD only.
- **Maps**: full-bleed, controls as floating material buttons (location, fit) top-right; no zoom buttons on touch; tapping a pin opens the place card sheet; dark mode darkens the tiles.

## 4. UX rules
- Ask for permissions (location) **in context**, right after the user taps something that needs it, and explain the result when denied.
- Make changes immediate and reversible where possible; confirm only destructive actions, with an action sheet naming the object ("Delete Event").
- Keep the user's place: preserve scroll and selection when coming back; reflect state in the UI (selected day, selected filter).
- Write UI text in sentence case, short and specific; verbs on buttons ("Add", "Get Directions"); no exclamation marks or emoji in controls.
- Dark mode, landscape, large text and reduced motion must all work. Check contrast ≥ 4.5:1 for text.
- Provide `aria-label` on icon-only buttons, `role="tablist"/"tab"`, `role="radiogroup"/"radio"` with `aria-checked` on segmented controls and chips, and visible `:focus-visible` rings for keyboard users.

## 5. Review checklist (quick; for a full audit run `apple-design-skill`'s five lenses)
1. Tab bar + nav bar with large title; translucent materials; safe areas respected?
2. Inset grouped lists with inset hairlines, 44px rows, correct secondary colours?
3. Exactly one tint colour for interactive things; red only for destructive?
4. Sheets/action sheets/menus instead of custom popups, `confirm()` or bottom toasts?
5. Type scale in rem with Dynamic Type support; tabular numbers for times?
6. Dark mode tokens, reduced motion, focus rings, aria labels?
7. Works identically on Android Chrome and desktop?
8. Glass only on the functional layer, with reduced-transparency / increased-contrast fallbacks?
9. Gesture-driven motion interruptible and velocity-aware; reduced motion = cross-fades?
