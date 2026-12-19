import { Meta } from '@storybook/react';
import { $dom, asTestStory } from '@presource/test';
import React from 'react';
import { Button, FlexRow, SampleThemes, Theme, signalState } from '@presource/react';

// The signal lives at module scope, outside any React component: a component that calls it
// subscribes, and any write re-renders every subscriber.
const counter = signalState(0);

// This is configurations
const meta: Meta = {
    title: 'Presource/React/Hook/Signal State',
    // Setting the component
    component: React.memo(() => {
        // Default light-theme wrap (vanilla fix): the bare story renders styled.
        return (
            <Theme theme={SampleThemes.light}>
                <FlexRow style={{ flexWrap: 'wrap' }}>
                    <Button
                        label={`Signal: ${counter()}`}
                        onClick={() => {
                            counter((value) => value + 1);
                        }}
                    />
                </FlexRow>
            </Theme>
        );
    })
};

export default meta;

// Verifying that counter button works
export const SignalState = asTestStory(async () => {
    await $dom.button('Signal: 0').click();
    await $dom.button('Signal: 1').click();
    await $dom.button('Signal: 2').click();
    await $dom.button('Signal: 3').click();
});
