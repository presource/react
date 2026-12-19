import { Meta } from '@storybook/react';
import React from 'react';
import { Button, ButtonProps, SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';

const meta: Meta = {
    title: 'Presource/React/Hook/State Hook',
    component: React.memo(() => {
        // Starting the counter
        const state = useStateHook({
            counter: 0
        });

        const props: ButtonProps = {
            label: `Counter: ${state().counter}`,
            onClick: () => {
                // Increasing the counter
                state({
                    counter: state().counter + 1
                });
            }
        };

        // Default light-theme wrap (vanilla fix): the bare story renders styled.
        return (
            <Theme theme={SampleThemes.light}>
                <Button {...props} />
            </Theme>
        );
    })
};

export default meta;

// Storybook
export const StateHook = asTestStory(async () => {
    await $dom.button('Counter: 0').click();
    await $dom.button('Counter: 1').click();
    await $dom.button('Counter: 2').click();
});
