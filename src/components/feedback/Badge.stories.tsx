import { Meta } from '@storybook/react';
import React from 'react';
import { asTestStory } from '@presource/test';
// BadgeUnit alias: this file's story export takes the name `Badge` (file-name convention), which
// would shadow the component import (same aliasing rule as Button.stories.tsx).
import { Badge as BadgeUnit } from './Badge';

// Three badges: a toned content badge, an empty toned badge, and a dot marker (children dropped).
const meta: Meta = {
    title: 'Presource/React/Components/Badge',
    component: React.memo(() => (
        <>
            <BadgeUnit tone="ok">Live</BadgeUnit>
            <BadgeUnit tone="bad" />
            <BadgeUnit dot tone="info" />
        </>
    ))
};

export default meta;

// Storybook
export const Badge = asTestStory(async () => {
    // The full contract in one exact assertion: every [data-tone] node with its tone and text.
    // 'Live' keeps its children; the empty badge and the dot marker render nothing (the dot's
    // visuals belong to the theme's `badge` key — headless emits none).
    const badges = Array.from(document.querySelectorAll('[data-tone]')) as HTMLElement[];
    await expect(
        badges.map((badge) => [badge.getAttribute('data-tone'), badge.textContent])
    ).toEqual([
        ['ok', 'Live'],
        ['bad', ''],
        ['info', '']
    ]);

    // Unstyled-by-default: no Theme ancestor and no consumer style => no style attribute.
    await expect(badges[0].getAttribute('style')).toBe(null);
});