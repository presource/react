import { objectMerge } from '@presource/core';
import type { ThemeConfig } from '../config';

// Sample overlay themejson presets, shared by the overlay stories through configureStoryControls
// (the same role theme.samples.ts plays for the clickable/form/feedback/navigation families; the
// overlay family keeps its own map here because its keys are a disjoint set). The story metas
// default to the 'light' key so the default render is styled; 'none' keeps the unstyled contract
// for the stories whose plays assert bare controls.
//
// Layering mirrors theme.samples.ts: `base` carries the FULL overlay key set at neutral light
// values (the keys pinned by the ThemeMerge plays: modal/popover/tooltip/drawer surfaces and both
// backdrop tints), and each named sample is base + the overrides that make it distinct —
// objectMerge deep-merges, later layers win.
const layer = (...themes: ThemeConfig[]): ThemeConfig =>
    themes.reduce((merged, theme) => objectMerge(merged, theme), {});

const base: ThemeConfig = {
    modal: { background: '#ffffff', color: '#111827', border: '1px solid #d1d5db', borderRadius: 6, padding: '16px' },
    modalBackdrop: { background: 'rgba(17, 24, 39, 0.4)' },
    popover: { background: '#ffffff', color: '#111827', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px' },
    tooltip: { background: '#111827', color: '#f9fafb', borderRadius: 4, padding: '4px 8px', fontSize: 12 },
    drawer: { background: '#ffffff', color: '#111827', borderRight: '1px solid #d1d5db' },
    drawerBackdrop: { background: 'rgba(17, 24, 39, 0.4)' }
};

export const OverlaySampleThemes: { [key: string]: ThemeConfig } = {
    // The unstyled contract: {} merges over the store defaults, so every scoped key stays empty.
    none: {},
    light: layer(base),
    dark: layer(base, {
        modal: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '16px' },
        modalBackdrop: { background: 'rgba(0, 0, 0, 0.6)' },
        popover: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '8px' },
        tooltip: { background: '#f9fafb', color: '#111827', borderRadius: 4, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#111827', color: '#f9fafb', borderLeft: '1px solid #374151' },
        drawerBackdrop: { background: 'rgba(0, 0, 0, 0.6)' }
    }),
    brand: layer(base, {
        modal: { border: '2px solid #2563eb', borderRadius: 8, padding: '16px' },
        modalBackdrop: { background: 'rgba(37, 99, 235, 0.25)' },
        popover: { border: '1px solid #2563eb', borderRadius: 8, padding: '8px' },
        tooltip: { background: '#2563eb', color: '#ffffff', borderRadius: 6, padding: '4px 8px', fontSize: 12 },
        drawer: { borderRight: '2px solid #2563eb' },
        drawerBackdrop: { background: 'rgba(37, 99, 235, 0.25)' }
    }),
    highContrast: layer(base, {
        modal: { background: '#ffffff', color: '#000000', border: '3px solid #000000', borderRadius: 0, padding: '16px' },
        modalBackdrop: { background: 'rgba(0, 0, 0, 0.7)' },
        popover: { background: '#ffffff', color: '#000000', border: '3px solid #000000', borderRadius: 0, padding: '8px' },
        tooltip: { background: '#000000', color: '#ffffff', borderRadius: 0, padding: '4px 8px', fontSize: 12, fontWeight: 700 },
        drawer: { background: '#ffffff', color: '#000000', borderRight: '3px solid #000000' },
        drawerBackdrop: { background: 'rgba(0, 0, 0, 0.7)' }
    }),
    pastel: layer(base, {
        modal: { background: '#fdf2f8', color: '#831843', border: '1px solid #f9a8d4', borderRadius: 12, padding: '16px' },
        modalBackdrop: { background: 'rgba(131, 24, 67, 0.25)' },
        popover: { background: '#fdf2f8', color: '#831843', border: '1px solid #f9a8d4', borderRadius: 12, padding: '8px' },
        tooltip: { background: '#fbcfe8', color: '#831843', borderRadius: 8, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#fdf2f8', color: '#831843', borderRight: '1px solid #f9a8d4' },
        drawerBackdrop: { background: 'rgba(131, 24, 67, 0.25)' }
    }),
    minimal: layer(base, {
        modal: { background: '#ffffff', color: '#374151', border: 'none', borderRadius: 0, padding: '16px' },
        modalBackdrop: { background: 'rgba(55, 65, 81, 0.2)' },
        popover: { background: '#ffffff', color: '#374151', border: 'none', borderRadius: 0, padding: '8px' },
        tooltip: { background: '#374151', color: '#ffffff', borderRadius: 0, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#ffffff', color: '#374151', borderRight: 'none' },
        drawerBackdrop: { background: 'rgba(55, 65, 81, 0.2)' }
    }),
    retro: layer(base, {
        modal: { background: '#fffbeb', color: '#451a03', border: '2px solid #451a03', borderRadius: 2, padding: '16px', boxShadow: '4px 4px 0 #451a03' },
        modalBackdrop: { background: 'rgba(69, 26, 3, 0.35)' },
        popover: { background: '#fffbeb', color: '#451a03', border: '2px solid #451a03', borderRadius: 2, padding: '8px' },
        tooltip: { background: '#451a03', color: '#fbbf24', borderRadius: 2, padding: '4px 8px', fontSize: 12, fontWeight: 700 },
        drawer: { background: '#fffbeb', color: '#451a03', borderRight: '2px solid #451a03' },
        drawerBackdrop: { background: 'rgba(69, 26, 3, 0.35)' }
    }),
    nature: layer(base, {
        modal: { background: '#f0fdf4', color: '#14532d', border: '1px solid #86efac', borderRadius: 8, padding: '16px' },
        modalBackdrop: { background: 'rgba(20, 83, 45, 0.3)' },
        popover: { background: '#f0fdf4', color: '#14532d', border: '1px solid #86efac', borderRadius: 8, padding: '8px' },
        tooltip: { background: '#166534', color: '#f0fdf4', borderRadius: 6, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#f0fdf4', color: '#14532d', borderRight: '1px solid #86efac' },
        drawerBackdrop: { background: 'rgba(20, 83, 45, 0.3)' }
    }),
    neon: layer(base, {
        modal: { background: '#0a0a0a', color: '#e0f2fe', border: '1px solid #22d3ee', borderRadius: 4, padding: '16px', boxShadow: '0 0 12px rgba(34, 211, 238, 0.5)' },
        modalBackdrop: { background: 'rgba(8, 47, 73, 0.7)' },
        popover: { background: '#0a0a0a', color: '#e0f2fe', border: '1px solid #22d3ee', borderRadius: 4, padding: '8px' },
        tooltip: { background: '#22d3ee', color: '#0a0a0a', borderRadius: 4, padding: '4px 8px', fontSize: 12, fontWeight: 700 },
        drawer: { background: '#0a0a0a', color: '#e0f2fe', borderRight: '1px solid #22d3ee' },
        drawerBackdrop: { background: 'rgba(8, 47, 73, 0.7)' }
    }),
    corporate: layer(base, {
        modal: { background: '#ffffff', color: '#0f172a', border: '1px solid #94a3b8', borderRadius: 2, padding: '16px' },
        modalBackdrop: { background: 'rgba(15, 23, 42, 0.5)' },
        popover: { background: '#ffffff', color: '#0f172a', border: '1px solid #94a3b8', borderRadius: 2, padding: '8px' },
        tooltip: { background: '#1e3a5f', color: '#ffffff', borderRadius: 2, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#ffffff', color: '#0f172a', borderRight: '1px solid #94a3b8' },
        drawerBackdrop: { background: 'rgba(15, 23, 42, 0.5)' }
    }),
    cozy: layer(base, {
        modal: { background: '#fffbeb', color: '#78350f', border: '1px solid #fcd34d', borderRadius: 10, padding: '16px' },
        modalBackdrop: { background: 'rgba(120, 53, 15, 0.35)' },
        popover: { background: '#fffbeb', color: '#78350f', border: '1px solid #fcd34d', borderRadius: 10, padding: '8px' },
        tooltip: { background: '#92400e', color: '#fef3c7', borderRadius: 8, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#fffbeb', color: '#78350f', borderRight: '1px solid #fcd34d' },
        drawerBackdrop: { background: 'rgba(120, 53, 15, 0.35)' }
    })
};
