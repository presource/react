import { Meta } from '@storybook/react';
import React from 'react';
import { $dom, asTestStory } from '@presource/test';
import { expect } from 'storybook/test';
import { Button, SampleThemes, Theme, prototypeComponent } from '@presource/react';

// Prototype Component binds a component with default props up front, so every
// variant only declares what it overrides.
const createPrototypeButton = prototypeComponent(Button, {
    label: 'Prototype Button',
    // Hook-driven prop: resolved from the render-time props after static merging.
    useDisabled: (props) => props.label === 'Prototype Button'
});

// No override props: all prototype defaults apply.
const DefaultButton = createPrototypeButton();

// Override props are layered over the prototype defaults.
const OverrideButton = createPrototypeButton({ label: 'Override Button' });

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Builder/Prototype/Prototype Button',
    // Setting the component
    component: React.memo(() => {
        // Default light-theme wrap (vanilla fix): the bare story renders styled.
        return (
            <Theme theme={SampleThemes.light}>
                <DefaultButton />
                <OverrideButton />
            </Theme>
        );
    })
};

export default meta;

// Storybook
export const PrototypeButton = asTestStory(async () => {
    // Defaults apply when no override props are passed; useDisabled resolves
    // against the default label and disables the button.
    const defaultButton = await $dom.button('Prototype Button').element();
    await expect(defaultButton).toBeDisabled();

    // The override label wins over the prototype label, and useDisabled
    // re-resolves at render time against the overridden value.
    const overrideButton = await $dom.button('Override Button').element();
    await expect(overrideButton).toBeEnabled();
});
