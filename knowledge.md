# @presource/react Knowledge

All imports from `@presource/react` — React hooks, context stores, and builder utilities.

> **Last verified:** 2026-12-20
> **Package name:** `@presource/react`
> **Workspace dependencies:** `@presource/core` (used internally)
> **Workspace consumers:** `@reloaded/headless`, `@reloaded/material`, `@reloaded/design`, `@library/workflow`, `@presource/test`, `@reloaded/pages`

---

## How to Update This File

1. Read `index.ts` to find current exports
2. Check each sub-module for new hooks, stores, or components
3. Verify function signatures against source files
4. Update the "Last verified" date
5. Keep code examples short — focus on the most common usage pattern

---

## Index

### Builder
- [Prototype Component](#prototype-component)

### Base Components
- [Button](#button)
- [Flex Row / Flex Column](#flex-row--flex-column)

### Design System
- [Theme / useTheme](#theme--usetheme)
- [Form](#form)
- [Autosuggest](#autosuggest)
- [MentionInput](#mentioninput)
- [Overlay](#overlay)
- [Feedback](#feedback)
- [Navigation](#navigation)
- [Motion & tokens](#motion--tokens)

### Context
- [Global Context Store](#global-context-store)
- [Local Context Store](#local-context-store)

### Hooks
- [useStateHook](#usestatehook)
- [useReferenceHook](#usereferencehook)
- [useDelegateHook](#usedelegatehook)
- [useToggleHook](#usetogglehook)
- [useDelayHook](#usedelayhook)
- [useRepeatingHook](#userepeatinghook)
- [signalState](#signalstate)

---

## Builder

### Prototype Component
Wraps an existing component with preset default props for fast prototyping. Supports fixed props and hook-driven props (prefixed with `use`).

```tsx
import { prototypeComponent } from '@presource/react';
import { Button } from '@reloaded/material';

// Step 1: bind a component with prototype (default) props
const button = prototypeComponent(Button, {
    label: 'Click Me',
    useDisabled: (props) => props.label === '', // hook-driven: resolved at render time
});

// Step 2: create a variant by optionally overriding props
const PrimaryButton = button({ variant: 'contained' });

// Step 3: use it like a normal component — all props are optional
function App() {
    return <PrimaryButton />;            // uses all prototype defaults
    return <PrimaryButton label="Go" />; // overrides just the label
}
```

**Key concepts:**
- `prototypeComponent(Component, prototypeProps?)` — binds a component with default prototype props
- Calling the result `(overrideProps?)` — layers override props on top, returns a `React.FC` with all props optional
- **Hook-driven props** — any prop key prefixed with `use` (e.g. `useDisabled`) is treated as a callback `(resolvedProps) => value` and resolved during render, after all static props are merged
- `prototypeProps` and `overrideProps` are merged in order: prototype → override → component instance props

---

## Base Components

Unstyled components that replace `@reloaded/headless` inside this package. They import no emotion and
emit no CSS, no class string — every visual is supplied by the consumer through `className` / `style`
(or, for Button and the form trio, the `<Theme>` channel documented in the
[Design System](#design-system) section). State the component owns is published as `data-*`
attributes so consumers can target it without knowing the styling.

**Carve-out (Navigation):** `Tabs` and `Accordion` own STRUCTURAL layout defaults (tab strip
arrangement, button reset, stacked accordion, open/close + panel-enter animation via motion tokens)
so they look correct with zero theme — see [Navigation](#navigation) and
[Motion & tokens](#motion--tokens). Merge order everywhere: component structural default <
token-derived style < consumer `style` prop (consumer still wins).

### Button
A raw `<button>` whose content is `label` (children still render when no label is given).

```tsx
import { Button, button } from '@presource/react';

// Prototype-bound variant: label defaults to 'Button'
const DefaultButton = button();

function MyComponent() {
    return (
        <>
            <Button label="Go" className="primary" style={{ padding: 8 }} onClick={() => {}} />
            <DefaultButton />
        </>
    );
}
```

**Key concepts:**
- `ButtonProps` — `React.ComponentPropsWithoutRef<'button'>` plus optional `label`
- `button` — `prototypeComponent(Button, { label: 'Button' })` factory
- Themed padding is the MUI control pressure: `${padding/4} ${padding/2}` (8px 16px under a 1rem
  token) — see the derivation table

---

### Flex Row / Flex Column
Semantically named, unstyled `<div>` containers. The old `justify` / `align` / `wrap` / `spacing` /
`isGrid` props are gone with the styled map — pass the layout as `style` instead.

```tsx
import { FlexRow, FlexColumn } from '@presource/react';

function MyComponent() {
    return (
        <FlexRow className="row" style={{ display: 'flex', gap: '8px' }}>
            <FlexColumn style={{ display: 'flex', flexDirection: 'column' }}>
                <span>Stacked</span>
            </FlexColumn>
        </FlexRow>
    );
}
```

**Key concepts:**
- `FlexRowProps` / `FlexColumnProps` — `React.ComponentPropsWithoutRef<'div'>`; children are the content
- Each container publishes only its axis: `data-orientation="row"` / `data-orientation="column"`

---

### Design System

Themed, unstyled component families built by the design-system build. Same no-CSS contract as the
[Base Components](#base-components) section (minus the Navigation structural/motion carve-out),
plus three styling channels:

1. **Primitive theme tokens** — the nearest `<Theme>` ancestor carries base PRIMITIVES (background,
   color, borderColor, borderSize, borderRadius, padding, fontSize … — NO per-component keys);
   each component derives its visuals from them through `themeUtils.ts` and merges the derivation
   under its own `style` prop (consumer wins).
2. **`data-*` attributes** — every piece of component-owned state is published as `data-*` so
   consumers can style it with plain attribute selectors.
3. **Motion tokens** — the typed `motion`/`colors` theme families publish CSS custom properties on
   the `<Theme>` wrapper; component transitions/animations read them via `var(--token, fallback)`.
   See [Motion & tokens](#motion--tokens).

Everything below is reachable from the `@presource/react` barrel (`src/components/index.ts` wires all
family barrels; `form/index.ts` wires the whole form family).

### Theme / useTheme

`src/components/config/theme.tsx` — a `localContextStore`-backed config (same pattern as the Context
section) read by every themed component; `src/components/config/themeUtils.ts` — the derivation layer
that turns the primitives into per-component styles.

```tsx
import { Theme, useTheme, themeStore } from '@presource/react';

<Theme theme={{ background: '#ffffff', color: '#111827', padding: 1, fontSize: 1 }}>
    <App />
</Theme>;

const theme = useTheme();        // live config of the nearest <Theme> ancestor (zero-arg read)
themeStore().padding = 1.5;      // imperative write — re-renders subscribers
```

**The primitive contract (R1–R5):**

- **R1 — primitives only.** `ThemeConfig` carries base tokens; there is NO `button`/`input`/
  `dropdown`/… key. Every component computes its visuals from the tokens (slight per-component
  radius/padding/fontSize variation is COMPUTED, never a separate theme key). An open
  `[key: string]: any` index signature keeps consumer pass-through keys working.
- **R3 — plain numbers.** Sizes are numbers (`padding: 1`, not `'16px'`); colors are color strings.
- **R4 — rem.** Numeric tokens are rem: `padding: 1` renders as `'1rem'`. All derivation math
  happens in rem space BEFORE `themeUtils.rem()` converts at render time (React renders bare
  numbers as px, so every token-derived number passes through `rem()`).
- **R5 — no `border` shorthand in the contract.** Borders compose at render time from
  `borderColor` + `borderSize` (`${rem(borderSize)} solid ${borderColor}`); one-sided edges
  (borderTop/Right/Bottom/Left) compose the same way. Component-owned resets never carry a
  `border: 'none'` string — edges arrive only through the composition.

**ThemeConfig keys:**

| Group | Keys |
|---|---|
| colors (strings) | `background`, `color`, `borderColor`, `backdrop` (scrim tint), `accentColor` |
| sizes (plain numbers, rem — R3/R4) | `borderSize`, `borderRadius`, `padding`, `fontSize`, `shadow` (elevation) |
| motion | `motion: ThemeMotion` — `{ fast?, normal?, slow?, ease?, easeEmphasized? }` (ms family, NOT rem) |
| colors family | `colors: ThemeColors` — `{ primary?, info?, success?, warning?, error?, hover? }`; `primary` retints `--presource-accent`, the four semantic hues publish `--presource-info/-success/-warning/-error`, `hover` retints `--presource-hover` (the sheet's interaction tint — dark themes name a white tint) |
| open | `[key: string]: any` — consumer themejson pass-through |

The `<Theme>` wrapper div uses `display: contents` — it generates no layout box, so a `<Theme>`
inside a flex container does not introduce an extra block between the container and its children
(the MUI ThemeProvider contract); the motion/colors custom properties still inherit through it.

`accentColor`/`shadow`/`backdrop` are the minimal extras: accent tints the choice controls, the
active tab and the focused input border (falls back to `colors.primary`); `shadow` is an elevation
number from which elevated surfaces compose a soft two-layer MUI-style box-shadow
(umbra + penumbra, translucent black — no opaque edge color); `backdrop` is the overlay scrim
tint, which no opaque primitive can derive losslessly. The four semantic hues sit in the `colors`
family for the same reason: no opaque primitive derives a semantic HUE losslessly, so a theme that
wants tinted feedback states names them.

**Derivations (`themeUtils.ts`)** — `rem(n)` is the single conversion point; each builder returns
undefined-valued keys for absent tokens (React omits them => the unstyled contract holds). The
spacing rhythm is two named steps off the base padding: the INLINE step (`padding/2`, 8px under a
1rem token) and the BLOCK step (`padding/4`, 4px) — vertical rhythm is denser than horizontal, the
MUI control pressure.

| Component(s) | Builder / derivation |
|---|---|
| Button, Switch button row | `buttonStyle` — background/color, composed border, base radius/fontSize, padding `${padding/4} ${padding/2}` (the MUI 8px 16px cell) |
| Input, Dropdown, Textarea, suggest input, mention editor | `controlStyle` — colors + border, radius = `max(0, borderRadius - borderSize)`, `${padding/2} ${padding/2}`, base fontSize |
| Focused input/textarea | `controlFocusStyle(theme)` — the composed border RE-TINTS to the accent (accentColor ?? colors.primary) + `outline: none`; an untokened theme changes nothing visually |
| Input label | `staticLabel: true` — `fieldStyle`, flex column + gap padding/4 (the component keeps a structural 0.25rem floor for an untokened theme) · `staticLabel: false` (default) — `floatingLabelStyle(theme, state, focused)`: `resting` = base fontSize + base color + the control's inline padding (padding/2, so it sits on the value's line); `floated` = fontSize − 0.125 + `accentColor ?? colors.primary` while focused (base color otherwise) + `background` as the notch chip + padding/4 |
| RadioBox, Checkbox, Switch | `accentStyle` — `accentColor ?? colors.primary` |
| CheckboxGroup | `groupStyle` — flex strip, gap = padding/2 |
| FormField | `fieldStyle` — stacked column (structural), gap = padding/4 |
| suggestList, mentionList | `listStyle` — background + border + radius + `${padding/4} ${padding/2}` + composed soft shadow |
| suggestOption | `optionStyle` — `${padding/4} ${padding/2}` + base fontSize + inner radius (nests inside the popup's frame) |
| Modal, Popover, Toast | `surfaceStyle` — colors + border + radius + FULL padding + fontSize + composed soft shadow + `maxWidth: 90vw` / `maxHeight: 90vh` / `overflow: auto` (the MUI paper never exceeds the viewport; oversized content scrolls inside the rounded frame) |
| Message | `messageStyle(theme, variant)` — `surfaceStyle` PLUS the variant hue (`colors.info/success/warning/error`) as the text color and as a leading `borderLeft` composed at the base `borderSize`; `neutral` and an absent hue add nothing |
| Modal/Drawer layer | `overlayLayerStyle` (structural, not a derivation) — `position: fixed; inset: 0; z-index: 1000`, the viewport-covering layer that hosts scrim + centered panel |
| Modal/Drawer backdrop | `backdropStyle` — the `backdrop` primitive verbatim |
| Tooltip | `tooltipStyle` — colors + radius + padding/2 + fontSize − 0.125 (small-font step) + shadow |
| Drawer | `drawerStyle` — colors + INNER-side composed border (side-aware) + shadow |
| Badge | `badgeStyle(theme, tone?)` — `neutral`/no tone: base colors; a TONED badge fills with the tone's hue (ok→success, warn→warning, bad→error) and flips its text to a contrast-paired foreground (luminance-picked white/near-black when the theme's own `color` would wash out) + radius = padding (pill) + padding/4 + fontSize − 0.125 |
| Toast node | `toastSurface(theme, tone)` (in Toast.tsx) — `surfaceStyle` + the tone's hue as a leading `borderLeft` at 4× borderSize (the MUI Snackbar variant edge); `neutral`/absent hue keeps the plain surface |
| Spinner | `spinnerStyle` — base fontSize + the `presource-spin` animation on the token chain; an untokened theme yields `{}` entirely (the ring itself is structural — see Feedback) |
| Progress track | `progressStyle` — height = padding/2, radius = borderRadius, a translucent well (borderColor at 25% alpha via hex parsing, opaque fallback) |
| Progress fill | `progressFillStyle(theme, value?)` — accent band; `value` is the clamped 0..1 fraction translating to `width: N%` with a width transition on the motion tokens; omitted value leaves the width to the sheet's indeterminate animation |
| Tabs | strip: structural flex + composed borderBottom; button: base padding/color; active: `accentColor ?? var(--presource-accent, #2563eb)` color + accent-colored composed borderBottom; panel: padding/2 + enter animation |
| Accordion | container: structural stack + gap = padding/4; header: base padding; item: composed border + base radius |

**Contrast helpers:** `themeUtils` computes luminance (`isDark`) for hex fills and picks the legible
foreground for filled-accent surfaces (`onAccent` — the theme's `color` when it contrasts, else
white/near-black by luminance). Computed, never a theme key (R1).

**Sample themes:** `config/theme.samples.ts` exports `SampleThemes` and `overlay/overlay.samples.ts`
exports `OverlaySampleThemes` — 12 keys each: `none`, `light`, `dark`, `brand`, `highContrast`,
`pastel`, `minimal`, `retro`, `nature`, `neon`, `corporate`, `cozy`. Both maps are primitive-shaped
(a flat neutral base deep-merged with per-theme overrides via `objectMerge`); named themes keep
their color identities. Every themed story registers one of the maps as its
`theme` control (configureStoryControls) and defaults to the `light` key, so the default render is
styled instead of vanilla; `none` keeps the empty config, and the stories whose plays pin
the unstyled contract pass `args: { theme: 'none' }` explicitly. `SampleThemes` additionally carries a
per-theme `motion` block (speed/easing personality: minimal snappy, retro stepped, cozy slow),
`colors.primary` per theme, a soft `shadow` elevation on light/dark (the MUI 1dp float), and
`colors.hover` tints on the dark/toned palettes (a white/accent tint where the shipped
rgba(0,0,0,0.06) default would be invisible); hover/focus-visible interaction states come from the
opt-in stylesheet (see [Motion & tokens](#motion--tokens)), skinned per theme by
`--presource-accent`/`--presource-hover`.

### Motion & tokens

`src/styles/presource.css` — an OPTIONAL, source-shipped sheet (allowed under the repo's
source-only library rule; `files: ["src"]` ships it). Import once at the app root:

```tsx
import '@presource/react/src/styles/presource.css';
```

The package works WITHOUT the import: every component style that references a token carries an
inline fallback (`var(--presource-motion-normal, 200ms)`), so the sheet only overrides fallbacks
when loaded. Storybook's `.storybook/preview.ts` imports it so sample themes show interaction
states. The sheet has three jobs:

1. **`:root` token defaults:**

| Token | Default | Consumed by |
|---|---|---|
| `--presource-motion-fast` | `120ms` | tab button + accordion header transitions |
| `--presource-motion-normal` | `200ms` | tab panel enter animation, accordion grid transition |
| `--presource-motion-slow` | `320ms` | reserved for consumer/theme CSS |
| `--presource-ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | all component transitions |
| `--presource-ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | reserved for consumer/theme CSS |
| `--presource-accent` | `#2563eb` | stylesheet hover/selected/focus rules |
| `--presource-hover` | `rgba(0, 0, 0, 0.06)` | stylesheet hover tint |
| `--presource-info` / `--presource-success` / `--presource-warning` / `--presource-error` | `#2563eb` / `#15803d` / `#b45309` / `#b91c1c` | reserved for consumer CSS (e.g. `[data-variant='error']`); `<Theme theme={{ colors: { info, success, warning, error } }}>` republishes them per provider. `Message`'s own tint reads the theme keys directly, so an untokened theme stays style-free |

2. **Keyframes:** `presource-panel-enter` (fade + 4px rise; Tabs remounts its panel `key={value}`
   per selection, so the enter animation replays on every tab change), `presource-spin` (360°
   rotation — Spinner's ring), `presource-indeterminate` (edge-to-edge band sweep for
   `[data-indeterminate] > div`). A missing keyframe name simply animates nothing — no error
   without the import.
3. **Interaction rules** on stable hooks: `[role='tab']:hover:not([disabled]):not([data-selected])`,
   `[role='option']:hover` / `[data-active='true']` (combobox rows), `:focus-visible` rings (tab,
   accordion header, switch track via `[role='switch']:focus-visible [data-switch-track]`),
   `[data-open] > button:hover`, a generic `button:not([disabled]):hover` tint (the bare Button's
   only hover affordance — no hook exists to key on), the indeterminate-progress band animation,
   plus a `prefers-reduced-motion` kill switch covering every animation/transition the package
   ships or derives. The one bare-element rule is `button:not([disabled]) { cursor: pointer }` —
   the hand cursor cannot come from the derivation (`buttonStyle` returns `{}` for an untokened
   theme, which is what pins the unstyled contract) and `Button` publishes no hook to key on;
   `[disabled]` is excluded so a disabled control stops looking clickable. (Tabs/Accordion already
   set `cursor: 'pointer'` in their own inline resets, which agree with the rule.)
   Plain rules lose to inline styles (stylesheet < inline), so the rules that fight
   component-owned inline defaults — the contested hover tints and the reduced-motion overrides —
   carry `!important`. The hover tint is scoped `:not([data-selected])` so it never replaces a
   themed selected fill. The SELECTED-TAB ACCENT is deliberately NOT a sheet rule: it is a
   component inline default (`color: accentColor ?? var(--presource-accent, #2563eb)` on the
   active tab — the `accentColor` primitive when given, else the var chain) — a stylesheet
   `!important` there would also stomp inline derived colors (highContrast's inverted active tab).
   `src/styles/presource.test.ts` pins the `!important` intent (vitest never loads the sheet, so
   nothing else exercises the cascade).

**JS/TS route (R5):** `<Theme theme={{ motion: { fast: 80, normal: '250ms', ease: 'ease-out' } }}> `
publishes the SAME custom properties on the Theme wrapper div (numbers serialize to `ms`), so a
provider overrides the `:root` defaults for its subtree without any CSS. Precedence, per token:
consumer/theme provider var > shipped `:root` > component inline fallback. CSS route for
consumers: override the same custom properties in their own stylesheet.

### Form

`src/components/form/` — one primitive derivation per control (see the derivation table above);
`label` renders inside every control that takes one.

```tsx
import { Input, Dropdown, RadioBox, Checkbox, CheckboxGroup, Switch, Textarea, FormField } from '@presource/react';

<FormField label="Name" hint="First and last" required htmlFor="name">
    <Input id="name" label="Name" />
</FormField>;
```

- `Input` — derives via `controlStyle` (and `controlFocusStyle` while focused: the composed border
  re-tints to the accent, the MUI outlined-field focus ring), under a structural `width: 100%`
  default (a field takes the maximum size its container gives it, not the browser's ~20-character
  default; a consumer `style={{ width }}` still wins) plus a border-color transition on the motion
  tokens. `staticLabel?: boolean` lays the `label` out: `true` stacks it above the field, `false`
  (the default) overlays it on the field's own text line and lifts it onto the top border edge while
  the field is focused or filled (the Material pattern). The layout is component-owned STRUCTURE
  (the Tabs/Accordion/Message carve-out — the field's 100% width, a `staticLabel` flex column with a
  structural 0.25rem gap floor; the floating host a block-level `position: relative` flex row and
  its label `position: absolute`, `top: 50%` → `0` with `translateY(-50%)`, `pointer-events: none`,
  transition on the `--presource-motion-fast`/`--presource-ease-standard` chain), so it holds under
  `none`; tokens only skin it (`floatingLabelStyle`). `placeholder` is suppressed while the label
  rests, so the two never compete. The `<label>` wraps the control in both modes (implicit
  association => accessible name). Hooks: `data-floating-label`, `data-state="resting|floated"`.
  Its single story is control-driven (`theme`, `staticLabel`) and plays the resting → focused →
  filled walk.
- `Dropdown` / `RadioBox` — the other two of the pre-existing trio; Dropdown takes `options?: { label, value }[]`. No `data-*` beyond the native element. Dropdown derives via `controlStyle`; RadioBox via `accentStyle`.
- `Checkbox` — `<input type="checkbox">`; `onChange(checked, event)`; `indeterminate` mirrors to `data-indeterminate`. Derives via `accentStyle`. Hooks: `data-checked`, `data-disabled`, `data-indeterminate`.
- `CheckboxGroup` — `options: { label, value, disabled? }[]`, `values`, `onChange(values)`, `orientation?`. Derives via `groupStyle` (structural flex + gap padding/2). Hooks: `data-checked` per option, `data-orientation` on the root.
- `Switch` — `<button>`; `checked` + `onChange(checked, event)`. STRUCTURAL anatomy (the
  Progress/Spinner carve-out): a 2rem×1rem track pill with a 0.75rem knob circle that translates
  to the trailing edge on check (transition on the motion tokens), beside the `label` text — the
  button is an inline-flex row, the track/knob pair aria-hidden (the button's accessible name is
  the label via `aria-label`). Token skin: unchecked track = `background`, knob = `color`; checked
  track = the accent, knob = the contrast-paired foreground (`accentStyle` also lands on the
  button). Hooks: `data-checked`, `data-switch-track`, `data-switch-knob`.
- `Textarea` — `autoGrow` + `maxRows` clamp (line-height derived). Derives via `controlStyle`. Hook: `data-autosize`.
- `FormField` — wrapper publishing validity. Derives via `fieldStyle` (structural column + gap padding/4). Hooks: `data-required`, `data-invalid`.

### Autosuggest

`src/components/suggest/Autosuggest.tsx` — generic `Autosuggest<V = string>` combobox: sync `options`
or debounced async `load(query, signal)` (stale responses discarded, prior request aborted), single
and multiple modes (`values` implies multiple), `freeSolo` commit of the typed query, `groupBy`
headers, `maxVisible` cap with a `+N more` row, `renderOption` / `renderEmpty` /
`renderStatus({ loading, error, retry })` slots.

```tsx
<Autosuggest options={[{ value: 'a', label: 'Alpha' }]} value={v} onChange={(value) => setV(value)} />
```

Derivations: `controlStyle` (input, merged under the `style` prop), `listStyle` (popup),
`optionStyle` (rows). Hooks: `data-state="open|closed"`, `data-loading`, `data-error`, `data-empty`, `data-status`,
`data-truncated` (root/input); per row `data-selected`, `data-active`, `data-disabled`, `data-group`.

### MentionInput

`src/components/mention/MentionInput.tsx` — generic `MentionInput<V = string>` contentEditable editor
with `trigger+label` chips (default trigger `@`). `source` is a sync `string[]` or an async
`(query, signal) => Promise<string[]>`; committed tokens serialize back to plain `trigger+label`
text, so `defaultValue` round-trips through `onChange(text, mentions: MentionToken[])`. `renderMention`
customizes chip bodies (statically rendered); `debounceMs` (default 150) applies to function sources;
`maxVisible` (default 100) truncates the popup.

Derivations: `controlStyle` (editor), `listStyle` (popup). Hooks: `data-mention-root`, `data-mention-input`,
`data-placeholder`, `data-state="open|closed"`, `data-mention-popup`, per row `data-mention-option` +
`data-index` + `data-active`, `data-mention-note`; chips carry `data-mention` (id) and
`data-mention-label` (the serialization pair).

### Overlay

`src/components/overlay/` — portal-based surfaces sharing a layer stack (`stack.ts`, Esc/backdrop act
on the top layer only), focus helpers (`focus.ts`) and placement math (`position.ts`;
`OverlayPlacement = 'top' | 'bottom' | 'left' | 'right'`). `OverlayCloseReason = 'escape' |
'backdrop' | 'button'` is exported; the helper modules are internal (not in the barrel).

- `Modal` — `open`, `onClose(reason)`, `title?`, `dismissable?`, `returnFocus?` (default true),
  `backdropClassName/backdropStyle`. STRUCTURE (the MUI Modal anatomy, component-owned): the portal
  wrapper is the fixed viewport-covering layer (`overlayLayerStyle`), the backdrop the inset:0 scrim
  child, and the panel a centered flex cell between them — a modal covers the viewport, dims the
  page and centers its dialog under every theme including 'none'. The header row (h2 grows, ×
  close glyph pinned trailing) is always rendered. Panel derives via `surfaceStyle` (with
  maxWidth/maxHeight/overflow paper behaviour), scrim via `backdropStyle`. Hooks: wrapper
  `data-overlay="modal"` + `data-state="open|closed"`, backdrop `data-backdrop`.
- `Popover` (+ `Menu` alias, `MenuProps`) — `trigger?`, `anchor?: HTMLElement | null`, `placement?`,
  controlled `open?/onOpenChange?` or uncontrolled `defaultOpen?`. Derives via `surfaceStyle`. Hooks: `data-overlay="popover"`, `data-state`, `data-placement`.
- `Tooltip` — `content`, `placement?`, `delayMs?`. Derives via `tooltipStyle`. Hooks: `data-overlay="tooltip"`, `data-state`, `data-placement`.
- `Drawer` — `open`, `onClose()`, `side?: 'left' | 'right'` (default right), backdrop props.
  STRUCTURE (the Modal carve-out): the same fixed viewport layer, with the panel anchored to its
  SIDE (inset-block 0, the named side 0, maxWidth 80vw, internal scroll) over the inset:0 scrim.
  Panel derives via `drawerStyle` (inner-side composed border) + `backdropStyle` for the scrim.
  Hooks: wrapper `data-overlay="drawer"` + `data-side` + `data-state`, backdrop `data-backdrop`.

### Feedback

`src/components/feedback/` — the `tone` vocabulary is `'neutral' | 'info' | 'ok' | 'warn' | 'bad'`
(`ToastTone`/`BadgeTone`); `Message` owns its own `variant` vocabulary (see below).

- `ToastProvider` + `useToast()` + `ToastViewport` — one queue per provider: `show(toast) => id`,
  `dismiss(id)`, `list: ToastItem[]`. `ToastInput = { message, tone?, durationMs? (default 4000, 0 =
  sticky), onDismiss? }`; items add `id` + `state: 'open' | 'closed'` (closed items linger 200ms).
  Render `<ToastViewport />` once under the provider. The viewport is the STRUCTURAL bottom-right
  stack (MUI Snackbar anchor — fixed, `bottom/right: 1rem`, flex column, `pointerEvents: 'none'`
  with `'auto'` re-enabled per toast, z-index 1100 above the overlay layer's 1000), portaled to
  document.body. The toast surface derives via `surfaceStyle` + the tone's hue as a leading
  `borderLeft` (`toastSurface`). Hooks: `data-toast-viewport`, per toast `data-tone`, `data-state`.
- `Message` — `variant?: 'neutral' | 'info' | 'success' | 'warning' | 'error'` (`MessageVariant`,
  default `neutral`), `role?: 'alert' | 'status'` (polite default), `onDismiss?` renders a `×`
  marker on the trailing edge (accessible name `Dismiss Message`; the glyph carries none). Derives
  via `messageStyle`: the theme's `surfaceStyle` surface plus the variant's own style — the
  `colors.<variant>` hue as the text color and as a leading composed `borderLeft` (neutral/absent
  hue tints nothing). Like Tabs/Accordion it owns STRUCTURAL layout (their carve-out): root
  flex row + gap `0.5rem`, and the marker's reset (`marginLeft: auto`, `appearance: 'none'` plus
  `borderWidth: 0` — appearance alone still lets Blink/Gecko paint the UA border, and zeroing the
  WIDTH is the R5-compliant removal: no `border` shorthand, no `'none'` string, so the glyph is
  chrome-free under every theme with nothing for a theme to add — no theme key reaches the marker;
  anyone wanting an edge targets `data-message-dismiss` — plus `background: 'none'`,
  `cursor: 'pointer'`, `font/color: inherit`).
  Merge order stays default < derived < consumer. **Theme-reachable:** the whole surface, the
  variant hue (and therefore the marker, which inherits the message's text color and `fontSize`),
  and every interaction state via the `--presource-*` custom properties. **Not theme-reachable:**
  the row layout and the marker's placement — those are consumer territory through
  `className`/`style` or CSS on the hooks. Hooks: `data-variant`, `data-message-dismiss`.
- `Badge` — `tone?`, `dot?` (empty marker). Derives via `badgeStyle(theme, tone)`: a toned badge
  fills with the semantic hue and pairs a contrast-picked foreground; `neutral` keeps the base
  surface. Hook: `data-tone`.
- `Spinner` — `label?` (accessible name). STRUCTURAL ring (the Switch/Progress carve-out): an
  aria-hidden `1em` circle span with a `currentColor` edge and transparent top arc, animated by
  `presource-spin` — it reads as a spinner under every theme including 'none', and paints in the
  status text's color (currentColor) without any derivation. The theme sizes it (fontSize token
  scales ring + text together via spinnerStyle on the root). Hook: `data-spinner-ring`.
- `Progress` — `value?`/`max?`; omitted `value` means indeterminate. STRUCTURAL well + band
  anatomy: the well is a relative, overflow-hidden, rounded track; the band an absolutely
  anchored leading-edge fill whose width is the clamped value fraction (`progressFillStyle` —
  accent color + width transition on the motion tokens). The indeterminate spell publishes
  `data-indeterminate` for the sheet's sweep animation. Hooks: `data-indeterminate`,
  `data-switch-*` siblings follow the same naming.

### Navigation

`src/components/navigation/` — ARIA-pattern keyboard support, no focus stealing on traversal. Both
components own STRUCTURAL layout + motion defaults (the carve-out documented in
[Motion & tokens](#motion--tokens)): they arrange themselves correctly under ANY theme, including
`none`; token-derived styles only skin.

- `Tabs` — fully controlled: `value`, `onChange(id)`, `tabs: { id, label, disabled? }[]`,
  `renderPanel?(id)` renders a `role="tabpanel"` region as a SIBLING below the tablist root
  (fragment, never a flex child of the strip). ArrowLeft/Right wrap + skip disabled, Home/End.
  Derivations: the strip is structural flex + a composed borderBottom (borderColor+borderSize);
  buttons merge a reset default (`background:none`, `cursor:pointer`, `font:inherit`, `color:inherit`
  — NO border string) then base padding/color tokens; the active tab takes `accentColor ??
  var(--presource-accent, #2563eb)` as color AND an accent-colored composed borderBottom; the panel
  takes padding/2 + the `presource-panel-enter` keyframe animation (re-keyed per selection). Hooks: `data-selected` on the active tab.
- `Accordion` — `items: { id, header, content }[]`; hybrid controlled/uncontrolled via
  `openIds?` / `defaultOpenIds?` + `onChange(ids)` (FULL next list); `multiple?` (default false: one
  open at a time). Derivations: container is structural stack + gap padding/4; header takes the base
  padding token; item wrappers take a composed border (borderColor+borderSize) + base radius. Regions stay MOUNTED for animation: a grid-template-rows `0fr`→`1fr` transition on a
  wrapper (token-driven duration/easing) collapses/expands them; closed regions carry
  `aria-hidden="true"` so AT agrees with the visual collapse (content inside stays tab-reachable —
  the accepted trade-off of animating without `display:none`). Hooks: `data-open="true|false"` per
  item; the header button is the `[data-open] > button` styling hook the stylesheet targets.

---

## Context

### Global Context Store
Shared state across the entire app. All components share the same instance.

```tsx
import { globalContextStore } from '@presource/react';

const store = globalContextStore({ counter: 0 });

function MyComponent() {
    const { counter } = store(); // subscribe to state

    return (
        <button onClick={() => store.counter++}>
            Counter: {counter}
        </button>
    );
}
```

**Options:**
- `store()` — returns current state and subscribes component to updates
- `store('data').reset(field?)` — reset all or a specific field to initial value
- `store('state').refresh()` — force re-render all subscribers

---

### Local Context Store
Scoped state per `ContextProvider` instance. Components under the same provider share state; separate providers are independent.

```tsx
import { localContextStore } from '@presource/react';

const { ContextProvider, contextStore } = localContextStore({ counter: 0 });

function MyComponent() {
    const store = contextStore(); // subscribe to nearest provider's state

    return (
        <button onClick={() => store.counter++}>
            Counter: {store.counter}
        </button>
    );
}

function App() {
    return (
        <>
            <ContextProvider>  {/* independent scope */}
                <MyComponent />
            </ContextProvider>

            <ContextProvider>  {/* independent scope */}
                <MyComponent />
            </ContextProvider>
        </>
    );
}
```

**Options:**
- `contextStore()` — returns scoped state and subscribes component to updates
- `contextStore('state').reset()` — reset state to initial values
- `contextStore('state').refresh()` — force re-render all subscribers in scope
- `contextStore('data').clone()` — returns a deep clone of current state

---

## Hooks

### useStateHook
A local state hook where the value persists across re-renders. Unlike React's `useState`, reading and writing are done through a single accessor function.

```tsx
import { useStateHook } from '@presource/react';

function MyComponent() {
    const state = useStateHook({ counter: 0 });

    return (
        <button onClick={() => state({ counter: state().counter + 1 })}>
            Counter: {state().counter}
        </button>
    );
}
```

**Key concepts:**
- `state()` — returns the current value
- `state(newValue)` — updates the value and triggers a re-render

---

### useReferenceHook
A ref-backed accessor that reads and writes a value without triggering re-renders. Useful for tracking values that should not cause component updates.

```tsx
import { useReferenceHook } from '@presource/react';

function MyComponent() {
    const reference = useReferenceHook({ counter: 0 });

    return (
        <button onClick={() => reference({ counter: reference().counter + 1 })}>
            Increase Counter
        </button>
    );
}
```

**Key concepts:**
- `reference()` — returns the current value
- `reference(newValue)` — updates the stored value without re-rendering

---

### useDelegateHook
Separates the definition of a function from its execution. The delegate is defined once and invoked later, with its return value stored as state. Supports both sync and async callbacks.

```tsx
import { useDelegateHook } from '@presource/react';

// Standard usage
function StandardExample() {
    const value = useDelegateHook(() => 5);

    return (
        <button onClick={() => value(null)}>
            Value: {value() || 0}
        </button>
    );
}

// With parameters
function ParameterExample() {
    const value = useDelegateHook((a: number, b?: number) => a + (b || 10));

    return (
        <button onClick={() => value(10, 5)}>
            Value: {value() || 0}
        </button>
    );
}

// Async with manual set/get
function AsyncExample() {
    const value = useDelegateHook(async (counter: number) => {
        value.set(counter);
        await someAsyncWork();
        value.set(value.get() + 1);
    });

    return (
        <button onClick={() => value(1)}>
            Value: {value() || 0}
        </button>
    );
}
```

**Key concepts:**
- `value()` — returns the current stored result (no arguments = read)
- `value(...args)` — invokes the delegate with arguments and stores the result
- `value(null)` — invokes the delegate with no meaningful argument (for zero-parameter callbacks)
- `value.get()` — reads the current value (useful inside the async callback itself)
- `value.set(newValue)` — manually sets the stored value mid-execution (useful in async flows)

---

### useToggleHook
A boolean state hook for toggling on/off values.

```tsx
import { useToggleHook } from '@presource/react';

// Standard toggle
function ToggleExample() {
    const toggle = useToggleHook(false);

    return (
        <button onClick={() => toggle(!toggle())}>
            {toggle() ? 'on' : 'off'}
        </button>
    );
}

// Controlled toggle
function ControlledExample() {
    const toggle = useToggleHook(false);

    return (
        <>
            <button onClick={() => toggle(true)}>Enable</button>
            <button onClick={() => toggle(false)}>Disable</button>
            <div>{toggle() ? 'enabled' : 'disabled'}</div>
        </>
    );
}
```

**Key concepts:**
- `toggle()` — returns the current boolean value
- `toggle(boolean)` — sets the toggle to the given value; only updates if the value actually changes

---

### useDelayHook
Executes a function (sync or async) after a delay. The result is stored as state and accessible via the returned accessor. The callback can be replaced at any time to reset the delay.

```tsx
import { useDelayHook } from '@presource/react';

// Standard: runs once after mount with a delay
function DelayExample() {
    const value = useDelayHook(() => 'loaded', 100);

    return <div>{value() || 'loading...'}</div>;
}

// Complex: callback can be replaced on demand
function ComplexExample() {
    const delay = useDelayHook(async () => {
        await scriptPause(100);
        return 'processing';
    });

    return (
        <button
            onClick={() =>
                delay(async () => {
                    await scriptPause(100);
                    return 'completed';
                })
            }
        >
            {delay() || 'pending'}
        </button>
    );
}
```

**Key concepts:**
- `value()` — returns the current result (undefined until the delay resolves)
- `value(newCallback, newDelay?)` — cancels any pending delay and starts a new one with an optional new delay duration

---

### useRepeatingHook
Repeatedly executes an async callback in a loop until stopped. Each iteration waits for the previous one to finish before starting the next.

```tsx
import { useRepeatingHook, useStateHook } from '@presource/react';

function RepeatingExample() {
    const state = useStateHook(0);

    const stop = useRepeatingHook(async ({ pause }) => {
        await pause(100);
        state(state() + 1);
    });

    return (
        <button onClick={() => stop()}>
            {state()}
        </button>
    );
}
```

**Key concepts:**
- The callback receives `{ pause, terminate }` as its argument
  - `pause(ms)` — waits for the given number of milliseconds before continuing
  - `terminate()` — signals the loop to stop from within the callback
- The hook returns a `stop` function — calling it terminates the repeating loop
- Each iteration is locked: a new iteration will not start until the previous one completes

---

### signalState
A global reactive value that lives outside of React components. Any component that calls it subscribes to updates and re-renders when the value changes.

```tsx
import { signalState } from '@presource/react';

// Defined outside any component — shared across the entire app
const counter = signalState(0);

function MyComponent() {
    return (
        <button onClick={() => counter((value) => value + 1)}>
            Signal: {counter()}
        </button>
    );
}
```

**Key concepts:**
- `signal()` — subscribes the current component and returns the current value
- `signal(newValue)` — updates the value and re-renders all subscribers
- `signal(fn)` — updater function form: receives the current value and returns the new value (e.g. `counter(v => v + 1)`)
- `signal.value()` — reads the current value **without** subscribing (safe to use outside components)
- The signal instance is created once and can be shared across any number of components or modules
