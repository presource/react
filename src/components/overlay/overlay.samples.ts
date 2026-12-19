import { objectMerge } from '@presource/core';
import type { ThemeConfig } from '../config';

// Sample overlay themejson presets, shared by the overlay stories through configureStoryControls
// (the same role theme.samples.ts plays for the clickable/form/feedback/navigation families).
// The overlay family keeps its own map because its stories pin the scrim (`backdrop`) alongside
// the shared surface primitives — but the SHAPE is identical to SampleThemes (R1): flat base
// tokens, no per-component keys. Modal/popover/tooltip/drawer surfaces AND both backdrops all
// derive from the same primitives through themeUtils.ts. The story metas default to the 'light'
// key so the default render is styled; 'none' keeps the unstyled contract.
//
// Layering mirrors theme.samples.ts: `base` carries the full neutral set and each named sample is
// base + its distinct overrides — objectMerge deep-merges, later layers win.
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
    backdrop: 'rgba(17, 24, 39, 0.4)',
    colors: { primary: '#2563eb' }
};

export const OverlaySampleThemes: { [key: string]: ThemeConfig } = {
    // The unstyled contract: {} merges over the store defaults ({}), so every derivation yields {}.
    none: {},
    light: layer(base, {
        // Elevated surfaces float: the MUI 8dp soft elevation for dialogs.
        shadow: 0.5 // 8px
    }),
    dark: layer(base, {
        background: '#111827',
        color: '#f9fafb',
        borderColor: '#374151',
        backdrop: 'rgba(0, 0, 0, 0.6)',
        shadow: 0.5,
        colors: { primary: '#60a5fa', hover: 'rgba(255, 255, 255, 0.08)' }
    }),
    brand: layer(base, {
        background: '#2563eb',
        color: '#ffffff',
        borderColor: '#2563eb',
        borderSize: 0,
        borderRadius: 999,
        backdrop: 'rgba(37, 99, 235, 0.25)'
    }),
    highContrast: layer(base, {
        background: '#ffffff',
        color: '#000000',
        borderColor: '#000000',
        borderSize: 0.125, // 2px
        borderRadius: 0,
        backdrop: 'rgba(0, 0, 0, 0.7)',
        colors: { primary: '#000000' }
    }),
    pastel: layer(base, {
        background: '#fdf2f8',
        color: '#831843',
        borderColor: '#f9a8d4',
        borderRadius: 1,
        backdrop: 'rgba(131, 24, 67, 0.25)',
        colors: { primary: '#ec4899', hover: 'rgba(236, 72, 153, 0.08)' }
    }),
    minimal: layer(base, {
        background: 'transparent',
        color: '#374151',
        borderColor: '#9ca3af',
        borderRadius: 0,
        backdrop: 'rgba(55, 65, 81, 0.2)',
        colors: { primary: '#6b7280' }
    }),
    retro: layer(base, {
        background: '#fffbeb',
        color: '#451a03',
        borderColor: '#451a03',
        borderSize: 0.125, // 2px
        borderRadius: 0.125, // 2px
        shadow: 0.25, // 4px hard offset — retro's flat elevation
        backdrop: 'rgba(69, 26, 3, 0.35)',
        colors: { primary: '#b45309' }
    }),
    nature: layer(base, {
        background: '#f0fdf4',
        color: '#14532d',
        borderColor: '#86efac',
        borderRadius: 0.5,
        backdrop: 'rgba(20, 83, 45, 0.3)',
        colors: { primary: '#16a34a' }
    }),
    neon: layer(base, {
        background: '#0a0a0a',
        color: '#e0f2fe',
        borderColor: '#22d3ee',
        borderRadius: 0.25, // 4px
        shadow: 0.75, // 12px glow
        backdrop: 'rgba(8, 47, 73, 0.7)',
        colors: { primary: '#22d3ee', hover: 'rgba(34, 211, 238, 0.1)' }
    }),
    corporate: layer(base, {
        background: '#ffffff',
        color: '#0f172a',
        borderColor: '#94a3b8',
        borderRadius: 0.125, // 2px
        fontSize: 0.875, // 14px
        backdrop: 'rgba(15, 23, 42, 0.5)',
        colors: { primary: '#1e3a5f' }
    }),
    cozy: layer(base, {
        background: '#fffbeb',
        color: '#78350f',
        borderColor: '#fcd34d',
        borderRadius: 0.625, // 10px
        fontSize: 0.9375, // 15px
        backdrop: 'rgba(120, 53, 15, 0.35)',
        colors: { primary: '#d97706', hover: 'rgba(217, 119, 6, 0.08)' }
    })
};
