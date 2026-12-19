import { Meta } from '@storybook/react';
import React from 'react';
import { Button, ButtonProps, SampleThemes, Theme, useRepeatingHook, useStateHook } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';

const record = {
    count: 0,
    value: 0
};

const meta: Meta = {
    title: 'Presource/React/Hook/Repeating Hook',
    component: React.memo(() => {
        const state = useStateHook(0);

        // Starting the counter
        const stopHook = useRepeatingHook(async ({ pause }) => {
            await pause(100);
            state(state() + 1);
        });

        record.count++;

        const props: ButtonProps = {
            label: state().toString(),
            onClick: () => {
                stopHook();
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
export const RepeatingHook = asTestStory(async () => {
    await $dom.button('10').click();
});
