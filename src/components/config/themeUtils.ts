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

// Composed border shorthand (R5): `${rem(borderSize)} solid ${borderColor}` — undefined when
// either token is absent (a border needs color AND size; borderSize 0 composes a zero-width
// border, which reads as "no border" visually).
const borderOf = (theme: ThemeConfig): string | undefined =>
    theme.borderColor !== undefined && theme.borderSize !== undefined
        ? `${rem(theme.borderSize)} solid ${theme.borderColor}`
        : undefined;

// The accent used by radio/checkbox/switch and the active tab: accentColor when given, else the
// colors.primary family token (the same value --presource-accent carries).
const accentOf = (theme: ThemeConfig): string | undefined => theme.accentColor ?? theme.colors?.primary;

// Elevation (shadow number => composed box-shadow): offset-x/y in rem from the token, color from
// borderColor (the surface's own edge) falling back to color. Undefined => no declaration.
const shadowOf = (theme: ThemeConfig): string | undefined =>
    theme.shadow !== undefined
        ? `${rem(theme.shadow)} ${rem(theme.shadow)} 0 ${theme.borderColor ?? theme.color ?? '#000000'}`
        : undefined;

// Shared color pair: background + color land verbatim (strings; React omits undefined).
const colorPair = (theme: ThemeConfig): Pick<CSSProperties, 'background' | 'color'> => ({
    background: theme.background,
    color: theme.color
});

// Button-ish surface (Button, Switch): base background/color, composed border, and the base
// radius/padding/fontSize straight from the tokens.
export const buttonStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding: theme.padding !== undefined ? rem(theme.padding) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
    };
};

// Control-ish surface (Input/Dropdown/Textarea/suggest input/mention editor): same tokens as
// buttonStyle with the per-component variation the contract allows — the control radius is the
// base radius MINUS the border width (innerRadius = max(0, borderRadius - borderSize)) and the
// padding is half the base, both computed in rem space BEFORE conversion.
export const controlStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    const innerRadius =
        theme.borderRadius !== undefined ? rem(Math.max(0, theme.borderRadius - (theme.borderSize ?? 0))) : undefined;
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        borderRadius: innerRadius,
        padding: theme.padding !== undefined ? rem(theme.padding / 2) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
    };
};

// Accent tint for the choice controls (RadioBox/Checkbox/Switch): one primitive key, no
// per-component key.
export const accentStyle = (theme: ThemeConfig): CSSProperties => ({
    accentColor: accentOf(theme)
});

// CheckboxGroup container: the layout intent (horizontal flex strip) with the gap derived from
// the base padding (padding / 2).
export const groupStyle = (theme: ThemeConfig): CSSProperties => ({
    display: 'flex',
    gap: theme.padding !== undefined ? rem(theme.padding / 2) : undefined
});

// FormField container: stacked column with the label/hint/error gap derived from the base
// padding (padding / 4).
export const fieldStyle = (theme: ThemeConfig): CSSProperties => ({
    display: 'flex',
    flexDirection: 'column',
    gap: theme.padding !== undefined ? rem(theme.padding / 4) : undefined
});

// Full padded surface (Modal panel, Popover, Toast, Alert): base background/color, composed
// border, base radius, FULL base padding, and the composed elevation shadow when present.
export const surfaceStyle = (theme: ThemeConfig): CSSProperties => {
    const border = borderOf(theme);
    const shadow = shadowOf(theme);
    return {
        ...colorPair(theme),
        ...(border !== undefined && { border }),
        ...(shadow !== undefined && { boxShadow: shadow }),
        borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined,
        padding: theme.padding !== undefined ? rem(theme.padding) : undefined,
        fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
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
        padding: theme.padding !== undefined ? rem(theme.padding / 2) : undefined
    };
};

// List row (suggestOption): half-base padding at base fontSize — the compact sibling of the row's
// popup surface.
export const optionStyle = (theme: ThemeConfig): CSSProperties => ({
    padding: theme.padding !== undefined ? rem(theme.padding / 2) : undefined,
    fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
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

// Badge: pill-ish chip — base background/color, radius from the base padding (padding as the
// radius rounds any content to a pill), quarter-base padding and the small-font step.
export const badgeStyle = (theme: ThemeConfig): CSSProperties => ({
    background: theme.background,
    color: theme.color,
    borderRadius: theme.padding !== undefined ? rem(theme.padding) : undefined,
    padding: theme.padding !== undefined ? rem(theme.padding / 4) : undefined,
    fontSize: theme.fontSize !== undefined ? rem(theme.fontSize - SMALL_FONT_STEP) : undefined
});

// Spinner: base fontSize only — the ring/motion is the consumer's (className animation or theme).
export const spinnerStyle = (theme: ThemeConfig): CSSProperties => ({
    fontSize: theme.fontSize !== undefined ? rem(theme.fontSize) : undefined
});

// Progress bar: height derived as half the base padding, radius from the base borderRadius.
export const progressStyle = (theme: ThemeConfig): CSSProperties => ({
    height: theme.padding !== undefined ? rem(theme.padding / 2) : undefined,
    borderRadius: theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined
});

// Overlay scrim (modal/drawer backdrop): the `backdrop` primitive, verbatim. No opaque primitive
// derives a translucent scrim without lossy color hacks, hence the extra token.
export const backdropStyle = (theme: ThemeConfig): CSSProperties => ({
    background: theme.backdrop
});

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
