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
// ancestor can style itself without prop passing. The shape is deliberately open: the scoped keys
// carry React.CSSProperties for their component family, and any other keys (the themejson) pass
// through untouched for consumers to read via useTheme().
//
// Typed keys — each mirrors an actual read site in the component families (grep useTheme() under
// src/components): form (Input/Dropdown/RadioBox predate the build; Checkbox/CheckboxGroup/Switch/
// Textarea/FormField landed with T1), suggest (Autosuggest.tsx: suggest/suggestList/suggestOption),
// mention (MentionInput.tsx: mention/mentionList), overlay (Modal/Popover/Tooltip/Drawer.tsx),
// feedback (Toast/Alert/Badge/Spinner/Progress.tsx) and navigation (Tabs/Accordion.tsx).
export type ThemeConfig = {
    button?: React.CSSProperties;
    input?: React.CSSProperties;
    dropdown?: React.CSSProperties;
    radio?: React.CSSProperties;
    checkbox?: React.CSSProperties;
    checkboxGroup?: React.CSSProperties;
    switch?: React.CSSProperties;
    textarea?: React.CSSProperties;
    field?: React.CSSProperties;
    suggest?: React.CSSProperties;
    suggestList?: React.CSSProperties;
    suggestOption?: React.CSSProperties;
    mention?: React.CSSProperties;
    mentionList?: React.CSSProperties;
    modal?: React.CSSProperties;
    modalBackdrop?: React.CSSProperties;
    popover?: React.CSSProperties;
    tooltip?: React.CSSProperties;
    drawer?: React.CSSProperties;
    drawerBackdrop?: React.CSSProperties;
    toast?: React.CSSProperties;
    alert?: React.CSSProperties;
    badge?: React.CSSProperties;
    spinner?: React.CSSProperties;
    progress?: React.CSSProperties;
    tabs?: React.CSSProperties;
    tab?: React.CSSProperties;
    tabActive?: React.CSSProperties;
    tabsPanel?: React.CSSProperties;
    accordion?: React.CSSProperties;
    accordionItem?: React.CSSProperties;
    // Typed non-CSSProperties families (R5): motion sets custom properties on the <Theme>
    // wrapper; colors.primary retints --presource-accent. See ThemeMotion/ThemeColors above.
    motion?: ThemeMotion;
    colors?: ThemeColors;
    [key: string]: any;
};

// One store per package, mirroring @reloaded/design's theme-store pattern (localContextStore +
// accessor hooks). Nesting <Theme> replaces the outer config (ContextProvider merges its `data`
// over the store defaults, not over the parent context) — localContextStore semantics.
const context = localContextStore<ThemeConfig>({ button: {}, input: {}, dropdown: {}, radio: {} });

export const ThemeContextProvider = context.ContextProvider;
export const themeStore = context.contextStore;

export type ThemeProps = {
    // The theme json; merged over the store defaults ({ button: {} }).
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
