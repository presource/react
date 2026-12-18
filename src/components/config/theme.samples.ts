import type { ThemeConfig } from './theme';

// Sample themejson presets, shared by component stories: today the Button control, tomorrow any
// component that grows a theme option (pass the same map to configureStoryControls). 'none' keeps
// the unstyled headless contract — it is the default option so default-args test runs assert the
// bare button. Extra non-button keys (colors) demonstrate that ThemeConfig is open JSON.
export const SampleThemes: { [key: string]: ThemeConfig } = {
    none: {},
    light: {
        button: { background: '#ffffff', color: '#111827', border: '1px solid #d1d5db', borderRadius: 6, padding: '6px 12px', fontSize: 14 },
        colors: { primary: '#2563eb' }
    },
    dark: {
        button: { background: '#111827', color: '#f9fafb', border: '1px solid #374151', borderRadius: 6, padding: '6px 12px', fontSize: 14 },
        colors: { primary: '#60a5fa' }
    },
    brand: {
        button: { background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: 999, padding: '8px 16px', fontSize: 14, fontWeight: 600 },
        colors: { primary: '#2563eb' }
    }
};
