# @presource/react Knowledge

All imports from `@presource/react` — React hooks, context stores, and builder utilities.

> **Last verified:** 2026-12-19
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
[Motion & tokens](#motion--tokens). Merge order everywhere: component default < theme family key <
consumer `style` prop (consumer still wins).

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

1. **`<Theme>` keys** — each component reads one scoped `React.CSSProperties` key from the nearest
   `<Theme>` ancestor via `useTheme()` and merges it under its own `style` prop (consumer wins).
2. **`data-*` attributes** — every piece of component-owned state is published as `data-*` so
   consumers can style it with plain attribute selectors.
3. **Motion tokens** — the typed `motion`/`colors` theme families publish CSS custom properties on
   the `<Theme>` wrapper; component transitions/animations read them via `var(--token, fallback)`.
   See [Motion & tokens](#motion--tokens).

Everything below is reachable from the `@presource/react` barrel (`src/components/index.ts` wires all
family barrels; `form/index.ts` wires the whole form family).

### Theme / useTheme

`src/components/config/theme.tsx` — a `localContextStore`-backed config (same pattern as the Context
section) read by every themed component.

```tsx
import { Theme, useTheme, themeStore } from '@presource/react';

<Theme theme={{ button: { padding: 8 }, suggestList: { border: '1px solid' } }}>
    <App />
</Theme>;

const theme = useTheme();        // live config of the nearest <Theme> ancestor (zero-arg read)
themeStore().button = { ... };   // imperative write — re-renders subscribers
```

**Key concepts:**
- `<Theme theme={json}>` merges its `theme` over the store defaults (`{ button: {}, input: {}, dropdown: {}, radio: {} }`); nesting `<Theme>` REPLACES the outer config (localContextStore semantics — providers merge over defaults, not over the parent context).
- `ThemeConfig` types every family key (table below) and keeps an open `[key: string]: any` index signature, so consumer-specific themejson keys pass through untouched.
- `useTheme()` returns the live config; `themeStore()` is the underlying store accessor.

**ThemeConfig keys** (all optional `React.CSSProperties`, except the two typed families):

| Family | Keys |
|---|---|
| base | `button`, `input`, `dropdown`, `radio` |
| form | `checkbox`, `checkboxGroup`, `switch`, `textarea`, `field` |
| suggest | `suggest` (input), `suggestList`, `suggestOption` |
| mention | `mention` (editor), `mentionList` (popup) |
| overlay | `modal`, `modalBackdrop`, `popover`, `tooltip`, `drawer`, `drawerBackdrop` |
| feedback | `toast`, `alert`, `badge`, `spinner`, `progress` |
| navigation | `tabs`, `tab`, `tabActive`, `tabsPanel`, `accordion`, `accordionItem` |
| motion | `motion: ThemeMotion` — `{ fast?, normal?, slow?, ease?, easeEmphasized? }` |
| colors | `colors: ThemeColors` — `{ primary? }` retints `--presource-accent` |

**Sample themes:** `config/theme.samples.ts` exports `SampleThemes` and `overlay/overlay.samples.ts`
exports `OverlaySampleThemes` — 12 keys each: `none`, `light`, `dark`, `brand`, `highContrast`,
`pastel`, `minimal`, `retro`, `nature`, `neon`, `corporate`, `cozy`. Both maps are layered (a
full-key neutral base deep-merged with per-theme overrides via `objectMerge`), so every sample sets
real values for every key its family reads. Every themed story registers one of the maps as its
`theme` control (configureStoryControls) and defaults to the `light` key, so the default render is
styled instead of vanilla; `none` keeps the empty config, and the stories whose plays pin the
unstyled contract pass `args: { theme: 'none' }` explicitly. `SampleThemes` additionally carries a
per-theme `motion` block (speed/easing personality: minimal snappy, retro stepped, cozy slow) and
`colors.primary` per theme; hover/focus-visible interaction states come from the opt-in stylesheet
(see [Motion & tokens](#motion--tokens)), skinned per theme by `--presource-accent`/`--presource-hover`.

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

2. **Keyframes:** `presource-panel-enter` (fade + 4px rise). `Tabs` remounts its panel
   (`key={value}`) per selection, so the enter animation replays on every tab change. A missing
   keyframe name simply animates nothing — no error without the import.
3. **Interaction rules** on stable hooks: `[role='tab']:hover:not([disabled]):not([data-selected])`,
   `:focus-visible` rings, `[data-open] > button:hover`, plus a `prefers-reduced-motion` kill
   switch. Plain rules lose to inline styles (stylesheet < inline), so the rules that fight
   component-owned inline defaults — both hover tints and both reduced-motion overrides — carry
   `!important`. The hover tint is scoped `:not([data-selected])` so it never replaces a themed
   selected fill. The SELECTED-TAB ACCENT is deliberately NOT a sheet rule: it is a component
   inline default (`color: var(--presource-accent, #2563eb)` on the active tab, merged under
   `theme.tabActive`) — a stylesheet `!important` there would also stomp inline theme colors
   (highContrast's inverted active tab). `src/styles/presource.test.ts` pins the `!important`
   intent (vitest never loads the sheet, so nothing else exercises the cascade).

**JS/TS route (R5):** `<Theme theme={{ motion: { fast: 80, normal: '250ms', ease: 'ease-out' } }}> `
publishes the SAME custom properties on the Theme wrapper div (numbers serialize to `ms`), so a
provider overrides the `:root` defaults for its subtree without any CSS. Precedence, per token:
consumer/theme provider var > shipped `:root` > component inline fallback. CSS route for
consumers: override the same custom properties in their own stylesheet.

### Form

`src/components/form/` — one key per control; `label` renders inside every control that takes one.

```tsx
import { Input, Dropdown, RadioBox, Checkbox, CheckboxGroup, Switch, Textarea, FormField } from '@presource/react';

<FormField label="Name" hint="First and last" required htmlFor="name">
    <Input id="name" label="Name" />
</FormField>;
```

- `Input` / `Dropdown` / `RadioBox` — pre-existing trio (`input`/`dropdown`/`radio` keys); Dropdown takes `options?: { label, value }[]`. No `data-*` beyond the native element.
- `Checkbox` — `<input type="checkbox">`; `onChange(checked, event)`; `indeterminate` mirrors to `data-indeterminate`. Keys: `checkbox`. Hooks: `data-checked`, `data-disabled`, `data-indeterminate`.
- `CheckboxGroup` — `options: { label, value, disabled? }[]`, `values`, `onChange(values)`, `orientation?`. Key: `checkboxGroup`. Hooks: `data-checked` per option, `data-orientation` on the root.
- `Switch` — `<button>`; `checked` + `onChange(checked, event)`. Key: `switch`. Hook: `data-checked`.
- `Textarea` — `autoGrow` + `maxRows` clamp (line-height derived). Key: `textarea`. Hook: `data-autosize`.
- `FormField` — wrapper publishing validity. Key: `field`. Hooks: `data-required`, `data-invalid`.

### Autosuggest

`src/components/suggest/Autosuggest.tsx` — generic `Autosuggest<V = string>` combobox: sync `options`
or debounced async `load(query, signal)` (stale responses discarded, prior request aborted), single
and multiple modes (`values` implies multiple), `freeSolo` commit of the typed query, `groupBy`
headers, `maxVisible` cap with a `+N more` row, `renderOption` / `renderEmpty` /
`renderStatus({ loading, error, retry })` slots.

```tsx
<Autosuggest options={[{ value: 'a', label: 'Alpha' }]} value={v} onChange={(value) => setV(value)} />
```

Keys: `suggest` (input, merged under the `style` prop), `suggestList` (popup), `suggestOption`
(rows). Hooks: `data-state="open|closed"`, `data-loading`, `data-error`, `data-empty`, `data-status`,
`data-truncated` (root/input); per row `data-selected`, `data-active`, `data-disabled`, `data-group`.

### MentionInput

`src/components/mention/MentionInput.tsx` — generic `MentionInput<V = string>` contentEditable editor
with `trigger+label` chips (default trigger `@`). `source` is a sync `string[]` or an async
`(query, signal) => Promise<string[]>`; committed tokens serialize back to plain `trigger+label`
text, so `defaultValue` round-trips through `onChange(text, mentions: MentionToken[])`. `renderMention`
customizes chip bodies (statically rendered); `debounceMs` (default 150) applies to function sources;
`maxVisible` (default 100) truncates the popup.

Keys: `mention` (editor), `mentionList` (popup). Hooks: `data-mention-root`, `data-mention-input`,
`data-placeholder`, `data-state="open|closed"`, `data-mention-popup`, per row `data-mention-option` +
`data-index` + `data-active`, `data-mention-note`; chips carry `data-mention` (id) and
`data-mention-label` (the serialization pair).

### Overlay

`src/components/overlay/` — portal-based surfaces sharing a layer stack (`stack.ts`, Esc/backdrop act
on the top layer only), focus helpers (`focus.ts`) and placement math (`position.ts`;
`OverlayPlacement = 'top' | 'bottom' | 'left' | 'right'`). `OverlayCloseReason = 'escape' |
'backdrop' | 'button'` is exported; the helper modules are internal (not in the barrel).

- `Modal` — `open`, `onClose(reason)`, `title?`, `dismissable?`, `returnFocus?` (default true),
  `backdropClassName/backdropStyle`. Keys: `modal`, `modalBackdrop`. Hooks: wrapper `data-overlay="modal"` + `data-state="open|closed"`, backdrop `data-backdrop`.
- `Popover` (+ `Menu` alias, `MenuProps`) — `trigger?`, `anchor?: HTMLElement | null`, `placement?`,
  controlled `open?/onOpenChange?` or uncontrolled `defaultOpen?`. Key: `popover`. Hooks: `data-overlay="popover"`, `data-state`, `data-placement`.
- `Tooltip` — `content`, `placement?`, `delayMs?`. Key: `tooltip`. Hooks: `data-overlay="tooltip"`, `data-state`, `data-placement`.
- `Drawer` — `open`, `onClose()`, `side?: 'left' | 'right'` (default right), backdrop props. Keys:
  `drawer`, `drawerBackdrop`. Hooks: wrapper `data-overlay="drawer"` + `data-side` + `data-state`, backdrop `data-backdrop`.

### Feedback

`src/components/feedback/` — tones are `'neutral' | 'info' | 'ok' | 'warn' | 'bad'` everywhere
(`ToastTone`/`AlertTone`/`BadgeTone`).

- `ToastProvider` + `useToast()` + `ToastViewport` — one queue per provider: `show(toast) => id`,
  `dismiss(id)`, `list: ToastItem[]`. `ToastInput = { message, tone?, durationMs? (default 4000, 0 =
  sticky), onDismiss? }`; items add `id` + `state: 'open' | 'closed'` (closed items linger 200ms).
  Render `<ToastViewport />` once under the provider. Key: `toast`. Hooks: `data-toast-viewport`,
  per toast `data-tone`, `data-state`.
- `Alert` — `tone?`, `role?: 'alert' | 'status'` (polite default), `onDismiss?` renders a dismiss
  button. Key: `alert`. Hook: `data-tone`.
- `Badge` — `tone?`, `dot?` (empty marker). Key: `badge`. Hook: `data-tone`.
- `Spinner` — `label?` (accessible name); emits no ring — the theme/className supplies motion.
  Key: `spinner`.
- `Progress` — `value?`/`max?`; omitted `value` means indeterminate. Key: `progress`. Hook:
  `data-indeterminate`.

### Navigation

`src/components/navigation/` — ARIA-pattern keyboard support, no focus stealing on traversal. Both
components own STRUCTURAL layout + motion defaults (the carve-out documented in
[Motion & tokens](#motion--tokens)): they arrange themselves correctly under ANY theme, including
`none`; theme keys only skin.

- `Tabs` — fully controlled: `value`, `onChange(id)`, `tabs: { id, label, disabled? }[]`,
  `renderPanel?(id)` renders a `role="tabpanel"` region as a SIBLING below the tablist root
  (fragment, never a flex child of the strip). ArrowLeft/Right wrap + skip disabled, Home/End.
  Keys: `tabs` (tablist root, default `display:flex; gap:4`), `tab` / `tabActive` (buttons merge
  a reset default — `background/border:none`, `cursor:pointer`, `font:inherit` — then `tab`, then
  `tabActive`), `tabsPanel` (panel padding + `presource-panel-enter` keyframe animation, re-keyed
  per selection). Hooks: `data-selected` on the active tab; the active tab also carries an inline
  accent default (`var(--presource-accent, #2563eb)`, under `theme.tabActive`).
- `Accordion` — `items: { id, header, content }[]`; hybrid controlled/uncontrolled via
  `openIds?` / `defaultOpenIds?` + `onChange(ids)` (FULL next list); `multiple?` (default false: one
  open at a time). Keys: `accordion` (container, default stacked column), `accordionItem` (per item
  wrapper). Regions stay MOUNTED for animation: a grid-template-rows `0fr`→`1fr` transition on a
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
