import React from 'react';
import { localContextStore } from '../../context';

// Theme configuration grabbed from local context, so any headless component under a <Theme>
// ancestor can style itself without prop passing (HeadlessButton reads the `button` key, the form
// components read `input`/`dropdown`/`radio`). The shape is deliberately open: the scoped keys
// carry React.CSSProperties for their component family, and any other keys (the themejson) pass
// through untouched for consumers to read via useTheme().
export type ThemeConfig = {
    button?: React.CSSProperties;
    input?: React.CSSProperties;
    dropdown?: React.CSSProperties;
    radio?: React.CSSProperties;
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
export const Theme = ({ theme, children }: ThemeProps) => (
    <ThemeContextProvider data={theme}>{children}</ThemeContextProvider>
);

// Zero-arg read of the live theme config; same reactive read the store exposes (writes via
// themeStore trigger re-renders of subscribers).
export const useTheme = (): ThemeConfig => themeStore() as ThemeConfig;
