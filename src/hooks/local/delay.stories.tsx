import { Meta } from '@storybook/react';
import React from 'react';
import { Button, FlexColumn, SampleThemes, Theme, useDelayHook } from '@presource/react';
import { $dom, $expect, asTestStory } from '@presource/test';
import { scriptPause } from '@presource/core';

// This is standard usage
const StandardUsage = React.memo(() => {
    // Starting the counter
    const value = useDelayHook(() => {
        return 'loaded';
    }, 100);

    // The text will display "loading..." then it will display "loaded"
    return <div>{value() || 'loading...'}</div>;
});

const ComplexUsage = React.memo(() => {
    const delay = useDelayHook(async () => {
        await scriptPause(100);
        return 'processing';
    });

    const props = {
        label: delay() || 'pending',
        onClick: () => {
            // Clicking re-arms the delay with a new callback (no wait time is given, so the
            // stored delay is reused); when that callback settles the label becomes 'completed'.
            delay(async () => {
                await scriptPause(100);
                return 'completed';
            });
        }
    };

    // The text will display "pending" then it will display "processing"
    return <Button {...props} />;
});

const meta: Meta = {
    title: 'Presource/React/Hook/Delay Hook',
    component: React.memo(() => {
        // Default light-theme wrap (vanilla fix): the bare story renders styled.
        return (
            <Theme theme={SampleThemes.light}>
                <FlexColumn>
                    <StandardUsage />
                    <ComplexUsage />
                </FlexColumn>
            </Theme>
        );
    })
};

export default meta;

// Storybook
export const DelayHook = asTestStory(async () => {
    // Verifying simple case
    await $expect.text('loading...');
    await $dom.button('pending').isValid();

    await $expect.text('loaded');
    // Verifying complex case
    await $dom.button('processing').click();
    await $dom.button('completed').isValid();
});
