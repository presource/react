import type { ThemeConfig } from './theme';

// Sample themejson presets, shared by component stories: Button's control today, the form
// components' controls now, and any component that grows a theme option later (pass the same map
// to configureStoryControls). 'none' keeps the unstyled headless contract — it is the default
// option so default-args test runs assert the bare controls. Extra non-component keys (colors)
// demonstrate that ThemeConfig is open JSON.
export const SampleThemes: { [key: string]: ThemeConfig } = {
    none: {},
    light: {
        button: { background: '#ffffff', color: '#111827', border: '1px solid #d1d5db', borderRadius: 6, padding: '6px 12px', fontSize: 14 },
        input: { border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 8px', fontSize: 14 },
        dropdown: { border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 8px', fontSize: 14 },
        radio: { accentColor: '#2563eb' },
        colors: { primary: '#2563eb' }
    },
    dark: {
        button: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '6px 12px', fontSize: 14 },
        input: { border: '1px solid #374151', borderRadius: 4, padding: '4px 8px', fontSize: 14, background: '#111827', color: '#f9fafb' },
        dropdown: { border: '1px solid #374151', borderRadius: 4, padding: '4px 8px', fontSize: 14, background: '#111827', color: '#f9fafb' },
        radio: { accentColor: '#60a5fa' },
        colors: { primary: '#60a5fa' }
    },
    brand: {
        button: { background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: 999, padding: '8px 16px', fontSize: 14, fontWeight: 600 },
        input: { border: '1px solid #2563eb', borderRadius: 4, padding: '4px 8px', fontSize: 14 },
        dropdown: { border: '1px solid #2563eb', borderRadius: 4, padding: '4px 8px', fontSize: 14 },
        radio: { accentColor: '#2563eb' },
        colors: { primary: '#2563eb' }
    }
};