import { Meta } from '@storybook/react';
import React from 'react';
import { SampleThemes, Theme } from '@presource/react';
import { asStory, configureStoryControls } from '@presource/test';
// BadgeUnit alias: this file's story export takes the name `Badge` (file-name convention), which
// would shadow the component import (same aliasing rule as Button.stories.tsx).
import { Badge as BadgeUnit } from './Badge';

// Three badges: a toned content badge, an empty toned badge, and a dot marker (children dropped).
const meta: Meta = {
    title: 'Presource/React/Components/Badge',
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                <BadgeUnit tone="ok">Live</BadgeUnit>
                <BadgeUnit tone="bad" />
                <BadgeUnit dot tone="info" />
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
export const Badge = asStory({
    args: { theme: 'none' },
    play: async () => {
        // The full contract in one exact assertion: every [data-tone] node with its tone and text.
        // 'Live' keeps its children; the empty badge and the dot marker render nothing (the dot's
        // visuals belong to the derived badge surface — the component emits none).
        const badges = Array.from(document.querySelectorAll('[data-tone]')) as HTMLElement[];
        await expect(
            badges.map((badge) => [badge.getAttribute('data-tone'), badge.textContent])
        ).toEqual([
            ['ok', 'Live'],
            ['bad', ''],
            ['info', '']
        ]);

        // Unstyled-by-default: no Theme keys and no consumer style => no style attribute.
        await expect(badges[0].getAttribute('style')).toBe(null);
    }
});

// Themed variant: the 'light' sample's primitives land through badgeStyle's tone-aware
// derivation — the 'ok' badge fills with the success hue and its text flips to the
// contrast-paired foreground; the pill radius comes from the base padding, the quarter-base
// padding and the small-font step (fontSize - 0.125rem).
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const badges = Array.from(document.querySelectorAll('[data-tone]')) as HTMLElement[];
        // The toned badge: success-hue fill with white-on-green text (the luminance pick — the
        // light sample's #15803d is a dark fill).
        await expect(badges[0].style.background).toBe('#15803d');
        await expect(badges[0].style.color).toBe('#ffffff');
        // The pill radius from the base padding, quarter-base padding, small-font step.
        await expect(badges[0].style.borderRadius).toBe('1rem');
        await expect(badges[0].style.fontSize).toBe('0.875rem');
    }
});
