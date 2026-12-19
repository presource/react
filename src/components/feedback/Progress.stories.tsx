import { Meta } from '@storybook/react';
import React from 'react';
import { SampleThemes, Theme } from '@presource/react';
import { asStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';
// ProgressUnit alias: this file's story export takes the name `Progress` (file-name convention).
import { Progress as ProgressUnit } from './Progress';

// Determinate (default max), determinate (custom max), and indeterminate (value omitted).
const meta: Meta = {
    title: 'Presource/React/Components/Progress',
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                <ProgressUnit aria-label="Files" value={40} />
                <ProgressUnit aria-label="Upload" max={200} value={50} />
                <ProgressUnit aria-label="Unknown" />
            </Theme>
        );
    })
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const Progress = asStory({
    args: { theme: 'none' },
    play: async () => {
        // Determinate: full aria value contract, no data-indeterminate.
        const files = screen.getByRole('progressbar', { name: 'Files' });
        await expect(files.getAttribute('aria-valuemin')).toBe('0');
        await expect(files.getAttribute('aria-valuemax')).toBe('100');
        await expect(files.getAttribute('aria-valuenow')).toBe('40');
        await expect(files.getAttribute('data-indeterminate')).toBe(null);

        // Custom max rides through to aria-valuemax.
        const upload = screen.getByRole('progressbar', { name: 'Upload' });
        await expect(upload.getAttribute('aria-valuemax')).toBe('200');
        await expect(upload.getAttribute('aria-valuenow')).toBe('50');

        // Indeterminate: value omitted => no aria-valuenow, data-indeterminate present (empty attr).
        const unknown = screen.getByRole('progressbar', { name: 'Unknown' });
        await expect(unknown.getAttribute('data-indeterminate')).toBe('');
        await expect(unknown.getAttribute('aria-valuenow')).toBe(null);
        await expect(unknown.getAttribute('aria-valuemax')).toBe('100');

        // Unstyled-by-default: no style attribute.
        await expect(files.getAttribute('style')).toBe(null);
    }
});

// Themed variant: the 'light' sample's primitives land through progressStyle's derivation — the
// height is half the base padding, the radius the base borderRadius (both rem).
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const files = screen.getByRole('progressbar', { name: 'Files' });
        await expect(files.style.height).toBe('0.5rem');
        await expect(files.style.borderRadius).toBe('0.5rem');
    }
});
