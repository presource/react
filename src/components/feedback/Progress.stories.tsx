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

// Storybook — pins the contract under the 'none' theme: the aria value set plus the STRUCTURAL
// anatomy (well + band), with no token-derived skin on it.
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

        // Structural anatomy (the Tabs/Message carve-out): the well is the positioning context
        // for its band, and the band's width is the value fraction — 40% of 100, 50% of 200.
        await expect(files.style.position).toBe('relative');
        await expect(files.style.overflow).toBe('hidden');
        const filesBand = files.firstElementChild as HTMLElement;
        await expect(filesBand.style.width).toBe('40%');
        const uploadBand = upload.firstElementChild as HTMLElement;
        await expect(uploadBand.style.width).toBe('25%');

        // No token-derived skin under 'none': the well carries no background/height declarations
        // (only the anatomy keys above) and the band carries no color.
        await expect(files.style.background).toBe('');
        await expect(filesBand.style.background).toBe('');
    }
});

// Themed variant: the 'light' sample's primitives land through progressStyle/progressFillStyle —
// the track well (height half the base padding, radius the base borderRadius, borderColor-derived
// translucent fill) and the accent band inside it.
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const files = screen.getByRole('progressbar', { name: 'Files' });
        await expect(files.style.height).toBe('0.5rem');
        await expect(files.style.borderRadius).toBe('0.5rem');
        await expect(files.style.background).toContain('rgba(209, 213, 219, 0.25)');
        // The band: the accentColor primitive, at the clamped 40% width.
        const band = files.firstElementChild as HTMLElement;
        await expect(band.style.background).toBe('#2563eb');
        await expect(band.style.width).toBe('40%');

        // Indeterminate (value omitted): the band renders with no width — the sheet's
        // data-indeterminate animation drives it.
        const unknown = screen.getByRole('progressbar', { name: 'Unknown' });
        const unknownBand = unknown.firstElementChild as HTMLElement;
        await expect(unknownBand.style.width).toBe('');
    }
});
