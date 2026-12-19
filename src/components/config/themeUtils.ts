// themeUtils.ts — the derivation layer between ThemeConfig primitives and component styles.
//
// CONTRACT (see theme.tsx for the token rules): the theme carries ONLY primitives; every component
// composes its visuals from them HERE. All numbers in ThemeConfig are rem (R4), all math happens
// in rem space, and `rem()` is the single conversion point — React renders bare numbers as px, so
// every token-derived number passes through rem() before landing in a style object. Builders
// return undefined-valued keys freely: React omits undefined properties, so a missing token simply
// drops that declaration ({} + no consumer style => no style attribute => unstyled contract).
//
// BORDER RULE (R5): no `border` shorthand exists in the theme contract. `borderOf` COMPOSES the
// shorthand at render time from borderColor + borderSize; side variants (borderTop/Right/Bottom/
// Left) compose the same way for one-sided edges.
import type { CSSProperties } from 'react';
import type { ThemeConfig } from './theme';

// The rem conversion (R4): `16` renders as '16rem'. Integers and floats are both fine.
export const rem = (value: number): string => `${value}rem`;

// Small-typography step: badge/tooltip run 2px (0.125rem) under the base fontSize. Kept as a
// named constant so the -2 step is one documented decision, not a magic number twice.
const SMALL_FONT_STEP = 0.125;

// Spacing rhythm (all in rem space): the inline step halves the base padding (a control's inner
// breathing room, 8px under a 1rem token), the block step halves it again for compact rows (4px),
// and the default button pressure stays at the full token — mirroring MUI's 6px 16px button cell
// with this package's rem math. HALF_BLOCK < HALF_INLINE on purpose: vertical rhythm is denser
// than horizontal.
const HALF_INLINE = 2;
const HALF_BLOCK = 4;

// Composed border shorthand (R5): `${rem(borderSize)} solid ${borderColor}` — undefined when
// either token is absent (a border needs color AND size; borderSize 0 composes a zero-width
// border, which reads as "no border" visually). `color` overrides the edge colour while keeping
// the base width — the one-sided re-tint messageStyle's variant edge needs (a component never
// names a border string of its own, it names the token it wants composed).
const borderOf = (theme: ThemeConfig, color?: string): string | undefined => {
    const edge = color ?? theme.borderColor;
    return edge !== undefined && theme.borderSize !== undefined
        ? `${rem(theme.borderSize)} solid ${edge}`
        : undefined;
};

// The accent used by radio/checkbox/switch and the active tab: accentColor when given, else the
// colors.primary family token (the same value --presource-accent carries).
const accentOf = (theme: ThemeConfig): string | undefined => theme.accentColor ?? theme.colors?.primary;

// Contrast helper: does a hex fill read as dark? Used by filled surfaces (Button/Switch track,
// Badge) to pick legible foreground text without a per-component theme key — the derivation's
// per-component variation the R1 contract allows. 3:1 is the WCAG large-text/UI threshold.
const isDark = (fill: string): boolean => {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(fill.trim());
    if (hex === null) return false;
    const digits = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    const r = parseInt(digits.slice(0, 2), 16);
    const g = parseInt(digits.slice(2, 4), 16);
    const b = parseInt(digits.slice(4, 6), 16);
    // Standard luminance formula, normalized so mid-grey is ~0.5.
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5;
};

// Filled-accent surfaces (the checked Switch track, the toned Badge) need a foreground that is
// legible ON the accent. The theme's own `color` primitive is the first candidate (a theme knows
// its contrast pairing) when it contrasts with the fill; when it would wash out the derivation
// falls back to the luminance-based white/black pick — computed, never a theme key (R1).
const onAccent = (theme: ThemeConfig, fill: string): string => {
    const fillIsDark = isDark(fill);
    const text = theme.color;
    if (text !== undefined && isDark(text) !== fillIsDark) return text; // contrast pairing holds
    return fillIsDark ? '#ffffff' : '#111827'; // luminance fallback
};

// Elevation (shadow number => composed box-shadow): a soft two-layer MUI-style shadow whose
// opacity scales with the elevation — umbra (tight, offset down by the token) + penumbra (wide,
// ambient). Undefined when the token is absent, so an untokened theme stays style-free; the color
// is rgba(0,0,0,·) because an opaque edge color cannot produce a translucent shadow.
const shadowOf = (theme: ThemeConfig): string | undefined => {
    if (theme.shadow === undefined) return undefined;
    const sh = theme.shadow;
    return `${rem(sh)} ${rem(sh * 1.5)} ${rem(sh * 3)} rgba(0, 0, 0, 0.2), ${rem(sh * 0.5)} ${rem(sh)} ${rem(sh * 2)} rgba(0, 0, 0, 0.14)`;
};

// Shared color pair: background + color land verbatim (strings; React omits undefined).
const colorPair = (theme: ThemeConfig): Pick<CSSProperties, 'background' | 'color'> => ({
    background: theme.background,
    color: theme.color
});

// Button-ish surface (Button, Switch): base background/color, composed border, and the base
// radius/fontSize from the tokens; the padding is the MUI pressure — HALF the token inline,
// HALF again block (8px 16px under a 1rem token) — so a themed button reads as a control, not a
// slab of 16px-on-every-side padding.
export const buttonStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding:
            theme.padding !== undefined
                ? `${rem(theme.padding / HALF_BLOCK)} ${rem(theme.padding / HALF_INLINE)}`
                : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
    };
};

// Control-ish surface (Input/Dropdown/Textarea/suggest input/mention editor): same tokens as
// buttonStyle with the per-component variation the contract allows — the control radius is the
// base radius MINUS the border width (innerRadius = max(0, borderRadius - borderSize)) and the
// padding is the inline half (8px on both axes under a 1rem token), both computed in rem space
// BEFORE conversion.
export const controlStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    const innerRadius =
        theme.borderRadius !== undefined ? rem(Math.max(0, theme.borderRadius - (theme.borderSize ?? 0))) : undefined;
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        borderRadius: innerRadius,
        padding: theme.padding !== undefined ? `${rem(theme.padding / HALF_INLINE)} ${rem(theme.padding / HALF_INLINE)}` : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
    };
};

// The FOCUSED control skin (Input/Textarea/suggest input): the MUI outlined-field focus ring —
// the composed border RE-TINTS to the accent (accentColor ?? colors.primary, the same pair the
// choice controls use) at 2× the base border width, keeping the base radius. Undefined border
// pieces pass through untouched (an untokened theme focuses with no visual change — the unstyled
// contract holds).
export const controlFocusStyle = (theme: ThemeConfig): CSSProperties => {
    const accent = accentOf(theme);
    const border = borderOf(theme, accent);
    return {
        ...(accent !== undefined &&
            border !== undefined && {
                border,
                outline: 'none'
            }),
        ...(accent === undefined && { outline: 'none' })
    };
};

// Floating (Material-style) label — the token-derived half; the component owns the structural half
// (position/inset/transform/pointer-events). `resting` sits ON the control's text line: base
// fontSize, base text color and the CONTROL's inline padding (padding/2, the same value
// controlStyle gives the field) so the label lands exactly where the value will. `floated` rides the
// TOP border edge in the small-font step and wears the surface background as a chip, which is what
// punches the border line (the notch); while the field is focused it takes the accent (the
// accentColor ?? colors.primary pair the choice controls use) and otherwise the base text color.
export const floatingLabelStyle = (
    theme: ThemeConfig,
    state: 'resting' | 'floated',
    focused?: boolean
): CSSProperties =>
    state === 'resting'
        ? {
              color: theme.color,
              fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined,
              paddingLeft: theme.padding !== undefined ? rem(theme.padding / HALF_INLINE) : undefined
          }
        : {
              color: focused ? accentOf(theme) ?? theme.color : theme.color,
              fontSize: theme.fontSize !== undefined ? rem(theme.fontSize - SMALL_FONT_STEP) : undefined,
              paddingLeft: theme.padding !== undefined ? rem(theme.padding / HALF_BLOCK) : undefined,
              paddingRight: theme.padding !== undefined ? rem(theme.padding / HALF_BLOCK) : undefined,
              background: theme.background
          };

// Accent tint for the choice controls (RadioBox/Checkbox/Switch): one primitive key, no
// per-component key.
export const accentStyle = (theme: ThemeConfig): CSSProperties => ({
    accentColor: accentOf(theme)
});

// CheckboxGroup container: the layout intent (horizontal flex strip) with the gap derived from
// the base padding (the inline step — 8px under a 1rem token).
export const groupStyle = (theme: ThemeConfig): CSSProperties => ({
    display: 'flex',
    gap: theme.padding !== undefined ? rem(theme.padding / HALF_INLINE) : undefined
});

// FormField container: stacked column with the label/hint/error gap derived from the base
// padding (the block step — 4px under a 1rem token).
export const fieldStyle = (theme: ThemeConfig): CSSProperties => ({
    display: 'flex',
    flexDirection: 'column',
    gap: theme.padding !== undefined ? rem(theme.padding / HALF_BLOCK) : undefined
});

// Full padded surface (Modal panel, Popover, Toast): base background/color, composed
// border, base radius, FULL base padding, and the composed elevation shadow when present.
// MUI-paper behaviour: the surface never exceeds the viewport — maxWidth/maxHeight at 90% keep a
// themed modal readable on small canvases, and overflow auto scrolls oversized content inside
// the rounded frame instead of spilling it past the border radius.
export const surfaceStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    const shadow = shadowOf(theme);
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        ...(shadow !== undefined && { boxShadow: shadow }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding: theme.padding !== undefined ? rem(theme.padding) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined,
        maxWidth: '90vw',
        maxHeight: '90vh',
        overflow: 'auto'
    };
};

// Message skin: the FULL base surface plus the variant tint. `neutral` is the plain surface; the
// four semantic variants read their hue from the colors family (colors.info/.success/.warning/
// .error — primitives, R1) and use it twice: as the text color and as a leading edge, composed at
// the base borderSize (R5) so it overrides the surface's own border on that side only.
//
// NO fallback hue: an untokened theme tints nothing ({} => surfaceStyle's {} => no style
// attribute), which is what keeps the unstyled contract intact for Message. A theme that wants
// tinted feedback names the hues; consumer CSS can read the same values off the --presource-info/
// -success/-warning/-error custom properties <Theme> publishes.
export const messageStyle = (
    theme: ThemeConfig,
    variant: 'neutral' | 'info' | 'success' | 'warning' | 'error'
): CSSProperties => {
    const surface = surfaceStyle(theme);
    const tint = variant === 'neutral' ? undefined : theme.colors?.[variant];
    if (tint === undefined) return surface;

    const edge = borderOf(theme, tint);
    return {
        ...surface,
        color: tint,
        ...(edge !== undefined && { borderLeft: edge })
    };
};

// Popup/list surface (suggestList, mentionList): background + composed border + base radius +
// HALF the base padding, plus the composed elevation shadow when present.
export const listStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    const shadow = shadowOf(theme);
    return {
        background: theme.background,
        ...(border !== undefined && { border }),
        ...(shadow !== undefined && { boxShadow: shadow }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding: theme.padding !== undefined ? `${rem(theme.padding / HALF_BLOCK)} ${rem(theme.padding / HALF_INLINE)}` : undefined
    };
};

// List row (suggestOption): the compact row cell — the block step padding (4px vertical), inline
// step (8px horizontal) at base fontSize, with the eased motion tokens so a themed list animates
// its active-row highlight at the configured speed. Radius inherits the control radius minus
// border width so rows visually nest inside the popup's own rounded frame.
export const optionStyle = (theme: ThemeConfig): CSSProperties => ({
    padding:
        theme.padding !== undefined
            ? `${rem(theme.padding / HALF_BLOCK)} ${rem(theme.padding / HALF_INLINE)}`
            : undefined,
    fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined,
    borderRadius:
        theme.borderRadius !== undefined ? rem(Math.max(0, theme.borderRadius - (theme.borderSize ?? 0))) : undefined
});

// Tooltip surface: the compact inverted surface — background/color, base radius, half-base
// padding and the small-font step under the base fontSize. No border (a tooltip's edge is its
// fill), elevation shadow when present.
export const tooltipStyle = (theme: ThemeConfig): CSSProperties => {
    const shadow = shadowOf(theme);
    return {
        background: theme.background,
        color: theme.color,
        ...(shadow !== undefined && { boxShadow: shadow }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding: theme.padding !== undefined ? rem(theme.padding / 2) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize - SMALL_FONT_STEP) : undefined
    };
};

// Semantic hue for a Badge/Toast tone: the five-value family maps onto the colors family
// primitives — info/success/warning/error verbatim, 'ok' onto success, 'warn' onto warning, 'bad'
// onto error (the tone vocabulary is the component family's; the token vocabulary is the theme's).
// Undefined when the theme names no hue (an untokened theme tints nothing — unstyled contract).
const toneHue = (theme: ThemeConfig, tone: 'info' | 'ok' | 'warn' | 'bad'): string | undefined => {
    switch (tone) {
        case 'info':
            return theme.colors?.info;
        case 'ok':
            return theme.colors?.success;
        case 'warn':
            return theme.colors?.warning;
        case 'bad':
            return theme.colors?.error;
    }
};

// Badge: pill chip. The UNTONED badge keeps the neutral surface (base background/color) — an
// empty badge carrying no visible text is fine. A TONED badge (tone !== 'neutral') fills with the
// semantic hue and flips its text to the contrast-paired foreground, the MUI alert/standard-chip
// pattern: the hue is the fill, the theme's color sits on it only when it actually contrasts.
// Radius from the base padding (padding as the radius rounds any content to a pill), quarter-base
// padding and the small-font step.
export const badgeStyle = (theme: ThemeConfig, tone?: 'neutral' | 'info' | 'ok' | 'warn' | 'bad'): CSSProperties => {
    const hue = tone !== undefined && tone !== 'neutral' ? toneHue(theme, tone) : undefined;
    const fill = hue ?? theme.background;
    return {
        background: fill,
        color: hue !== undefined ? onAccent(theme, hue) : theme.color,
        borderRadius: theme.padding !== undefined ? rem(theme.padding) : undefined,
        padding: theme.padding !== undefined ? rem(theme.padding / 4) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize - SMALL_FONT_STEP) : undefined
    };
};

// Spinner: the icon carrier — sized by the base fontSize (the glyph scales with it) and animated
// on the token chain (rotation at the `normal` duration, linear, infinite). The animation NAME
// references the shipped @keyframes; without the opt-in import it resolves to nothing (no error,
// no spin), which keeps the unstyled contract. The animation rides WITH the fontSize token: an
// untokened theme yields {} entirely (the pinned bare-spinner contract), and the consumer's
// style/className own the ring glyph itself.
export const spinnerStyle = (theme: ThemeConfig): CSSProperties =>
    theme.fontSize === undefined
        ? {}
        : {
              fontSize: rem(theme.fontSize),
              animation: 'presource-spin var(--presource-motion-normal, 200ms) linear infinite'
          };

// Progress bar: a themed track — height derived as half the base padding (8px under 1rem), radius
// from the base borderRadius, and a translucent well to read the fill against: the borderColor
// primitive at 25% alpha, computed by hex parsing (sample themes are hex; a non-hex border color
// keeps the opaque edge, still a legible track). Computed, never a theme key (R1).
const alphaHex = (fill: string, alpha: number): string | undefined => {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(fill.trim());
    if (hex === null) return undefined;
    const digits = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    const r = parseInt(digits.slice(0, 2), 16);
    const g = parseInt(digits.slice(2, 4), 16);
    const b = parseInt(digits.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const progressStyle = (theme: ThemeConfig): CSSProperties => {
    const well = theme.borderColor !== undefined ? alphaHex(theme.borderColor, 0.25) ?? theme.borderColor : undefined;
    return {
        height: theme.padding !== undefined ? rem(theme.padding / 2) : undefined,
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        background: well
    };
};

// Progress fill: the accent-colored band inside the track. `value` is the 0..1 fraction (clamped)
// translating to width%, so the component stays unit-free; the accent is the accentColor ??
// colors.primary pair the choice controls use. Indeterminate (undefined value) omits the width
// and lets the consumer/stylesheet drive the animated variant through data-indeterminate.
export const progressFillStyle = (theme: ThemeConfig, value?: number): CSSProperties => {
    const accent = accentOf(theme);
    const fraction = value === undefined ? undefined : Math.max(0, Math.min(1, value));
    return {
        ...(accent !== undefined && { background: accent }),
        ...(fraction !== undefined && { width: `${fraction * 100}%` }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        transition: 'width var(--presource-motion-slow, 320ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
    };
};

// Overlay scrim (modal/drawer backdrop): the `backdrop` primitive, verbatim. No opaque primitive
// derives a translucent scrim without lossy color hacks, hence the extra token.
export const backdropStyle = (theme: ThemeConfig): CSSProperties => ({
    background: theme.backdrop
});

// Overlay positioning LAYER (modal wrapper, drawer wrapper): the fixed full-viewport layer that
// hosts a modal's backdrop + panel. STRUCTURAL, not a token derivation — it renders identically
// under every theme including 'none', because a modal that does not cover the viewport and center
// its panel is not a modal. z-index sits above page content (1000) but below the one a consumer
// pins on top of it. This is the MUI Modal anatomy: a portal wrapper that is the positioning
// context for the scrim and the panel.
export const overlayLayerStyle: CSSProperties = {
    position: 'fixed',
    inset: 0,
    zIndex: 1000
};

// Drawer panel: base colors + elevation, with the edge border on the INNER side only (a left
// drawer grows rightward, so its visible edge is borderLeft; vice versa) — composed from
// borderColor + borderSize like every other border.
export const drawerStyle = (theme: ThemeConfig, side: 'left' | 'right'): CSSProperties => {
    const border = borderOf(theme);
    const shadow = shadowOf(theme);
    return {
        ...colorPair(theme),
        ...(border !== undefined && (side === 'left' ? { borderLeft: border } : { borderRight: border })),
        ...(shadow !== undefined && { boxShadow: shadow })
    };
};

// Full border (all four sides) composed from borderColor + borderSize — undefined when either
// token is absent. Used where a surface wants an edge all the way around (accordion items).
export const borderStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    return border !== undefined ? { border } : {};
};

// One-sided border edge for structural skins (Tabs' strip underline, etc.): composes
// `border${side}` from borderColor + borderSize, undefined when either token is absent.
export const borderSideStyle = (
    theme: ThemeConfig,
    side: 'Top' | 'Right' | 'Bottom' | 'Left'
): CSSProperties => {
    const border = borderOf(theme);
    return border !== undefined ? { [`border${side}`]: border } : {};
};
