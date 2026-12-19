import React from 'react';
import { isNumber } from '@presource/core';
import { localContextStore } from '../../context';

// Typed motion surface (R5): <Theme> publishes these as CSS custom properties on its wrapper, so
// JS/TS consumers reconfigure animation speed/easing without writing CSS. The custom property
// names match the :root defaults in src/styles/presource.css — component inline styles read
// var(--presource-motion-*, fallback), so a provider-level value overrides both the shipped
// :root default and every inline fallback beneath it (provider vars win over :root by cascade).
export type ThemeMotion = {
    fast?: string | number;
    normal?: string | number;
    slow?: string | number;
    ease?: string;
    easeEmphasized?: string;
};

// Theme color surface: `primary` retints the interaction tokens (--presource-accent) that the
// opt-in stylesheet's hover/selected rules consume. Every SampleThemes key already carries
// colors.primary, so this key was typed to match existing usage.
export type ThemeColors = {
    primary?: string;
};

// Durations serialize to ms; strings pass through untouched (e.g. '0.2s', 'cubic-bezier(...)' for
// the ease slots).
const toDuration = (value: string | number): string => (isNumber(value) ? `${value}ms` : value);

// Map the motion/colors families onto the custom-property surface. Only present keys are set, so
// a theme without `motion` yields an empty style (React omits the attribute entirely).
const motionVars = (motion?: ThemeMotion, colors?: ThemeColors): React.CSSProperties => {
    const vars: Record<string, string> = {};
    if (motion?.fast !== undefined) vars['--presource-motion-fast'] = toDuration(motion.fast);
    if (motion?.normal !== undefined) vars['--presource-motion-normal'] = toDuration(motion.normal);
    if (motion?.slow !== undefined) vars['--presource-motion-slow'] = toDuration(motion.slow);
    if (motion?.ease !== undefined) vars['--presource-ease-standard'] = motion.ease;
    if (motion?.easeEmphasized !== undefined) vars['--presource-ease-emphasized'] = motion.easeEmphasized;
    if (colors?.primary !== undefined) vars['--presource-accent'] = colors.primary;
    return vars as React.CSSProperties;
};

// Theme configuration grabbed from local context, so any unstyled component under a <Theme>
// ancestor can style itself without prop passing.
//
// PRIMITIVE-ONLY CONTRACT (R1): the config carries base tokens — NOT per-component keys. Every
// component derives its visuals from these primitives through themeUtils.ts (slight per-component
// variation is computed from the base tokens, never a separate theme key). No `border` shorthand
// (R5): borders compose at render time from borderColor + borderSize (+ borderRadius where a
// radius is needed).
//
// COLOR TOKENS are plain CSS color strings; SIZE TOKENS are plain NUMBERS (R3) interpreted as
// REM (R4): `padding: 1` means one rem. All derivation math happens in rem space BEFORE the
// `rem()` conversion at render time (React renders bare numbers as px, so every token-derived
// number must pass through themeUtils.rem).
//
// `accentColor` and `shadow`/`backdrop` are the minimal extras: accent tints radio/checkbox/switch
// and the active tab (falls back to colors.primary when absent); shadow is an elevation number
// from which elevated surfaces compose their box-shadow; backdrop is the overlay scrim tint,
// which no opaque primitive can derive losslessly.
export type ThemeConfig = {
    // Colors — any CSS color string.
    background?: string;
    color?: string;
    borderColor?: string;
    backdrop?: string;
    accentColor?: string;
    // Sizes/spacing — plain numbers, rem units (R3/R4).
    borderSize?: number;
    borderRadius?: number;
    padding?: number;
    fontSize?: number;
    shadow?: number;
    // Typed non-CSSProperties families (R5): motion sets custom properties on the <Theme>
    // wrapper (numbers stay ms — this family is NOT rem); colors.primary retints
    // --presource-accent. See ThemeMotion/ThemeColors above.
    motion?: ThemeMotion;
    colors?: ThemeColors;
    // Open pass-through for consumer-specific themejson keys (theme.stories.tsx probes `custom`).
    [key: string]: any;
};

// One store per package, mirroring @reloaded/design's theme-store pattern (localContextStore +
// accessor hooks). Nesting <Theme> replaces the outer config (ContextProvider merges its `data`
// over the store defaults, not over the parent context) — localContextStore semantics. The
// default is empty: no tokens => every derivation yields {} => the unstyled contract holds.
const context = localContextStore<ThemeConfig>({});

export const ThemeContextProvider = context.ContextProvider;
export const themeStore = context.contextStore;

export type ThemeProps = {
    // The theme json; merged over the store defaults ({}).
    theme?: ThemeConfig;
    children?: React.ReactNode;
};

// <Theme theme={themejson}> — provides the config to every descendant that reads useTheme().
// The wrapper div exists ONLY to carry the motion/colors custom properties (R5): CSS custom
// properties inherit through the DOM, and the ContextProvider above is not a DOM node. It has
// no visual styles of its own, and an empty style object renders no attribute at all.
export const Theme = ({ theme, children }: ThemeProps) => (
    <ThemeContextProvider data={theme}>
        <div style={motionVars(theme?.motion, theme?.colors)}>{children}</div>
    </ThemeContextProvider>
);

// Zero-arg read of the live theme config; same reactive read the store exposes (writes via
// themeStore trigger re-renders of subscribers).
export const useTheme = (): ThemeConfig => themeStore() as ThemeConfig;
