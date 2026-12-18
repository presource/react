import { Meta } from '@storybook/react';
import React from 'react';
// Theme is aliased because this file's story export takes that name (same convention as
// Button.stories.tsx aliasing HeadlessButton to HeadlessButtonUnit).
import { HeadlessButton, Theme as ThemeUnit, useTheme } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';
import { expect } from 'storybook/test';

// Probe component: reads the theme from context (no prop passing) and surfaces a custom themejson
// key as its label, so the story can prove the read via the accessible name.
const ThemeProbe = () => {
    const theme = useTheme();
    return <HeadlessButton label={`probe:${theme.custom}`} />;
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Theme',
    component: React.memo(() => (
        <>
            <ThemeUnit theme={{ button: { color: 'red' }, custom: 'value' }}>
                <HeadlessButton label="Styled" />
                <HeadlessButton label="Override" style={{ color: 'green' }} />
                <ThemeProbe />
            </ThemeUnit>
            {/* Outside any Theme: the store read yields {}, so this button carries no style. */}
            <HeadlessButton label="NoTheme" />
        </>
    ))
};

export default meta;

// Storybook
export const Theme = asTestStory(async () => {
    // Every storybook/test expect is declared async; an unawaited assertion can settle after
    // play() returns (same rule as Button.stories.tsx).

    // The themed button picks up the theme's `button` styles with zero prop passing.
    const styled = await $dom.button('Styled').element();
    await expect(styled.style.color).toBe('red');

    // The consumer's own `style` prop wins over the theme's.
    const override = await $dom.button('Override').element();
    await expect(override.style.color).toBe('green');

    // The probe's accessible name proves useTheme() read the full themejson, non-button keys included.
    await expect(await $dom.button('probe:value').element()).toBeDefined();

    // No Theme ancestor => no style attribute at all (the unstyled headless contract holds).
    const bare = await $dom.button('NoTheme').element();
    await expect(bare.getAttribute('style')).toBe(null);
});
