import { objectMerge } from '@presource/core';
import type { ThemeConfig } from './theme';

// Sample themejson presets, shared by component stories: every themed family registers this map as
// its `theme` story control (configureStoryControls), and the story metas default to the 'light'
// key so the default render is styled instead of vanilla. 'none' stays the empty config — it pins
// the unstyled contract for the stories whose plays assert bare controls.
//
// PRIMITIVE-SHAPE (R1/R3/R4): every sample is a flat set of base tokens — colors as strings,
// sizes as plain numbers in rem space (padding: 1 = one rem; borderSize: 0.0625 = one px). There
// are NO per-component keys; components derive their visuals through themeUtils.ts. `backdrop`
// (scrim tint) and `accentColor` are the minimal extras (see ThemeConfig); `shadow` appears only
// where a theme wants elevation. Layering keeps objectMerge: `base` carries the full neutral set
// and each named sample is base + its distinct overrides.
const layer = (...themes: ThemeConfig[]): ThemeConfig =>
    themes.reduce((merged, theme) => objectMerge(merged, theme), {});

const base: ThemeConfig = {
    background: '#ffffff',
    color: '#111827',
    borderColor: '#d1d5db',
    borderSize: 0.0625, // 1px in rem space
    borderRadius: 0.5, // 8px
    padding: 1, // 16px
    fontSize: 1, // 16px
    accentColor: '#2563eb',
    backdrop: 'rgba(17, 24, 39, 0.4)',
    // Motion family (R5): publishes --presource-motion-*/ease-* custom properties on the Theme
    // wrapper (durations stay ms — NOT rem); colors.primary retints --presource-accent, which the
    // opt-in stylesheet's hover/selected rules and the active tab consume.
    motion: { fast: '120ms', normal: '200ms', slow: '320ms', ease: 'cubic-bezier(0.4, 0, 0.2, 1)', easeEmphasized: 'cubic-bezier(0.2, 0, 0, 1)' },
    // Semantic hues (R1 primitives — see ThemeColors): the Message variants compose their tint
    // from these. Named samples inherit the set and override only what their palette needs (dark
    // brightens every hue but primary, so a tinted message stays legible on its background).
    colors: { primary: '#2563eb', info: '#2563eb', success: '#15803d', warning: '#b45309', error: '#b91c1c' }
};

export const SampleThemes: { [key: string]: ThemeConfig } = {
    // The unstyled contract: {} merges over the store defaults ({}), so every derivation yields {}.
    none: {},
    light: layer(base, {
        // Light surfaces float on a soft shadow (the MUI 1dp elevation).
        shadow: 0.1875 // 3px
    }),
    dark: layer(base, {
        background: '#111827',
        color: '#f9fafb',
        borderColor: '#374151',
        accentColor: '#60a5fa',
        backdrop: 'rgba(0, 0, 0, 0.6)',
        motion: { fast: '110ms', normal: '180ms', slow: '300ms' },
        colors: { primary: '#60a5fa', info: '#60a5fa', success: '#4ade80', warning: '#fbbf24', error: '#f87171', hover: 'rgba(255, 255, 255, 0.08)' }
    }),
    brand: layer(base, {
        // Brand voice: filled surfaces, pill radii, no border width.
        background: '#2563eb',
        color: '#ffffff',
        borderColor: '#2563eb',
        borderSize: 0,
        borderRadius: 999,
        accentColor: '#2563eb',
        backdrop: 'rgba(37, 99, 235, 0.25)',
        motion: { fast: '100ms', normal: '180ms', ease: 'cubic-bezier(0.2, 0, 0, 1)' }
    }),
    highContrast: layer(base, {
        background: '#ffffff',
        color: '#000000',
        borderColor: '#000000',
        borderSize: 0.125, // 2px
        borderRadius: 0,
        accentColor: '#000000',
        backdrop: 'rgba(0, 0, 0, 0.7)',
        motion: { fast: '100ms', normal: '160ms', slow: '240ms' },
        colors: { primary: '#000000', hover: 'rgba(0, 0, 0, 0.12)' }
    }),
    pastel: layer(base, {
        background: '#fdf2f8',
        color: '#831843',
        borderColor: '#f9a8d4',
        borderRadius: 1,
        accentColor: '#ec4899',
        backdrop: 'rgba(131, 24, 67, 0.25)',
        motion: { fast: '140ms', normal: '240ms', slow: '360ms', ease: 'cubic-bezier(0.2, 0, 0, 1)' },
        colors: { primary: '#ec4899', hover: 'rgba(236, 72, 153, 0.08)' }
    }),
    minimal: layer(base, {
        // Minimal voice: transparent surfaces, hairline edges, square radii.
        background: 'transparent',
        color: '#374151',
        borderColor: '#9ca3af',
        borderSize: 0.0625,
        borderRadius: 0,
        accentColor: '#6b7280',
        backdrop: 'rgba(55, 65, 81, 0.2)',
        motion: { fast: '80ms', normal: '140ms', slow: '200ms' },
        colors: { primary: '#6b7280' }
    }),
    retro: layer(base, {
        background: '#fffbeb',
        color: '#451a03',
        borderColor: '#451a03',
        borderSize: 0.125, // 2px
        borderRadius: 0.125, // 2px
        shadow: 0.1875, // 3px hard offset — retro's flat elevation
        accentColor: '#b45309',
        backdrop: 'rgba(69, 26, 3, 0.35)',
        motion: { fast: '100ms', normal: '240ms', ease: 'steps(4, end)' },
        colors: { primary: '#b45309' }
    }),
    nature: layer(base, {
        background: '#f0fdf4',
        color: '#14532d',
        borderColor: '#86efac',
        borderRadius: 0.5,
        accentColor: '#16a34a',
        backdrop: 'rgba(20, 83, 45, 0.3)',
        motion: { fast: '120ms', normal: '220ms', slow: '340ms' },
        colors: { primary: '#16a34a' }
    }),
    neon: layer(base, {
        background: '#0a0a0a',
        color: '#e0f2fe',
        borderColor: '#22d3ee',
        borderRadius: 0.25, // 4px
        shadow: 0.75, // 12px glow
        accentColor: '#22d3ee',
        backdrop: 'rgba(8, 47, 73, 0.7)',
        motion: { fast: '90ms', normal: '160ms', slow: '360ms' },
        colors: { primary: '#22d3ee', hover: 'rgba(34, 211, 238, 0.1)' }
    }),
    corporate: layer(base, {
        background: '#ffffff',
        color: '#0f172a',
        borderColor: '#94a3b8',
        borderRadius: 0.125, // 2px
        fontSize: 0.875, // 14px
        accentColor: '#1e3a5f',
        backdrop: 'rgba(15, 23, 42, 0.5)',
        motion: { fast: '100ms', normal: '180ms' },
        colors: { primary: '#1e3a5f' }
    }),
    cozy: layer(base, {
        background: '#fffbeb',
        color: '#78350f',
        borderColor: '#fcd34d',
        borderRadius: 0.625, // 10px
        fontSize: 0.9375, // 15px
        accentColor: '#d97706',
        backdrop: 'rgba(120, 53, 15, 0.35)',
        motion: { fast: '140ms', normal: '260ms', slow: '380ms', ease: 'cubic-bezier(0.2, 0, 0, 1)' },
        colors: { primary: '#d97706', hover: 'rgba(217, 119, 6, 0.08)' }
    })
};
