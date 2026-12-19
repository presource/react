import { Meta } from '@storybook/react';
import React from 'react';
import { SampleThemes, Theme } from '@presource/react';
import { asStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';
// SpinnerUnit alias: this file's story export takes the name `Spinner` (file-name convention).
import { Spinner as SpinnerUnit } from './Spinner';

// Two spinners: label-only (text falls back to the label) and children-override (visible text is
// the children, accessible name stays the aria-label).
const meta: Meta = {
    title: 'Presource/React/Components/Spinner',
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                <SpinnerUnit label="Loading data" />
                <SpinnerUnit label="Saving">Custom text</SpinnerUnit>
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

// Storybook — pins the contract under the 'none' theme: the status role/name, the structural
// ring anatomy, and no token-derived skin.
export const Spinner = asStory({
    args: { theme: 'none' },
    play: async () => {
        // role="status" with the label as the accessible name (aria-label), in both variants.
        const first = screen.getByRole('status', { name: 'Loading data' });
        await expect(first.getAttribute('aria-label')).toBe('Loading data');
        await expect(first.textContent).toBe('Loading data');

        // Children win over the label as VISIBLE content; the accessible name is still the label.
        const second = screen.getByRole('status', { name: 'Saving' });
        await expect(second.textContent).toBe('Custom text');

        // The structural ring (the Switch/Progress carve-out): 1em circle, currentColor edge
        // with a transparent top arc, the presource-spin animation — present under 'none' too,
        // with no fontSize declaration on the root (un-themed => no token-derived sizing).
        const ring = first.querySelector('[data-spinner-ring]') as HTMLElement;
        await expect(ring.getAttribute('aria-hidden')).toBe('true');
        await expect(ring.style.width).toBe('1em');
        await expect(ring.style.borderRadius).toBe('50%');
        await expect(ring.style.borderTopColor).toBe('transparent');
        await expect(ring.getAttribute('style')).toContain('presource-spin');
        await expect(first.style.fontSize).toBe('');
    }
});

// Themed variant: the 'light' sample's base fontSize lands through spinnerStyle's derivation
// (1rem under the light sample) — the ring (1em) and the text scale with it.
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const first = screen.getByRole('status', { name: 'Loading data' });
        await expect(first.style.fontSize).toBe('1rem');
    }
});
