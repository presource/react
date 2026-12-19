import type { ThemeConfig } from '../config';

// Sample overlay themejson presets, shared by the overlay stories through configureStoryControls
// (the same role theme.samples.ts plays for the clickable/form families). theme.samples.ts is owned
// by another task, so the overlay family keeps its own map here; 'none' keeps the unstyled
// headless contract as the default option.
export const OverlaySampleThemes: { [key: string]: ThemeConfig } = {
    none: {},
    light: {
        modal: { background: '#ffffff', border: '1px solid #d1d5db', borderRadius: 6, padding: '16px' },
        modalBackdrop: { background: 'rgba(17, 24, 39, 0.4)' },
        popover: { background: '#ffffff', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px' },
        tooltip: { background: '#111827', color: '#f9fafb', borderRadius: 4, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#ffffff', borderRight: '1px solid #d1d5db' },
        drawerBackdrop: { background: 'rgba(17, 24, 39, 0.4)' }
    },
    dark: {
        modal: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '16px' },
        modalBackdrop: { background: 'rgba(0, 0, 0, 0.6)' },
        popover: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '8px' },
        tooltip: { background: '#f9fafb', color: '#111827', borderRadius: 4, padding: '4px 8px', fontSize: 12 },
        drawer: { background: '#111827', color: '#f9fafb', borderLeft: '1px solid #374151' },
        drawerBackdrop: { background: 'rgba(0, 0, 0, 0.6)' }
    }
};
