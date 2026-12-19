import { Meta } from '@storybook/react';
import { Button, ButtonProps, SampleThemes, Theme, reactiveComponent } from '@presource/react';
import { $dom, asTestStory, configureStoryControls } from '@presource/test';
import React from 'react';

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Builder/Reactive/Reactive Button',
    // Setting the component
    component: reactiveComponent((props: ButtonProps) => {
        // Default light-theme wrap (vanilla fix): the bare story renders styled; the reactive
        // props (label from the story control) still flow straight through to the Button.
        return (
            <Theme theme={SampleThemes.light}>
                <Button
                    {...props}
                    onClick={() => {
                        props.label = 'Label Changed!';
                    }}
                />
            </Theme>
        );
    })
};

export default meta;

configureStoryControls(meta, {
    label: 'Reactive Button'
});

// Storybook
export const ReactiveButton = asTestStory(async () => {
    // The initial label comes from the configured story controls.
    await $dom.button('Reactive Button').isValid();

    // The click mutates the proxied prop, which must re-render the component.
    await $dom.button('Reactive Button').click();
    await $dom.button('Label Changed!').isValid();
});
