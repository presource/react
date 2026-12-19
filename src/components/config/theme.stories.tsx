import { Meta } from '@storybook/react';
import React from 'react';
// Theme is aliased because this file's story export takes that name (same convention as
// Button.stories.tsx aliasing Button to ButtonUnit).
import { Button, Theme as ThemeUnit, useTheme } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';
import { expect } from 'storybook/test';

// Probe component: reads the theme from context (no prop passing) and surfaces a custom themejson
// key as its label, so the story can prove the read via the accessible name.
const ThemeProbe = () => {
    const theme = useTheme();
    return <Button label={`probe:${theme.custom}`} />;
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Theme',
    component: React.memo(() => (
        <>
            {/* Primitive tokens only (R1): `color` is the base text token every button derives with;
                `custom` is an open index-signature pass-through key. */}
            <ThemeUnit theme={{ color: 'red', custom: 'value' }}>
                <Button label="Styled" />
                <Button label="Override" style={{ color: 'green' }} />
                <ThemeProbe />
            </ThemeUnit>
            {/* Outside any Theme: the store read yields {}, so this button carries no style. */}
            <Button label="NoTheme" />
        </>
    ))
};

export default meta;

// Storybook
export const Theme = asTestStory(async () => {
    // Every storybook/test expect is declared async; an unawaited assertion can settle after
    // play() returns (same rule as Button.stories.tsx).

    // The themed button picks up the derived styles with zero prop passing: the base `color` token
    // lands as the button's text color.
    const styled = await $dom.button('Styled').element();
    await expect(styled.style.color).toBe('red');

    // The consumer's own `style` prop wins over the theme's.
    const override = await $dom.button('Override').element();
    await expect(override.style.color).toBe('green');

    // The probe's accessible name proves useTheme() read the full themejson, non-button keys included.
    await expect(await $dom.button('probe:value').element()).toBeDefined();

    // No Theme ancestor => no style attribute at all (the unstyled contract holds).
    const bare = await $dom.button('NoTheme').element();
    await expect(bare.getAttribute('style')).toBe(null);
});
