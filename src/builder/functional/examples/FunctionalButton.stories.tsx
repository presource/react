import { Meta } from '@storybook/react';
import React from 'react';
import { button, functionalComponent, SampleThemes, Theme } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';

// The factory-built component, hoisted so meta can render it inside the default Theme wrap.
const FunctionalButtonStory = functionalComponent(button(), (props) => {
    return {
        ...props,
        // onClick counts up the label: a non-numeric label (the default 'Button') restarts the
        // count at 1
        onClick: () => {
            // Calculating the label
            const counter = props.label || 0;
            props.label = ((isNaN(+counter) ? 0 : +counter) + 1).toString();
        }
    };
});

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Builder/Functional/Functional Button',
    // Setting the component; the Theme wrap gives the bare button styled defaults (vanilla fix).
    component: React.memo(() => (
        <Theme theme={SampleThemes.light}>
            <FunctionalButtonStory />
        </Theme>
    ))
};

export default meta;

// Storybook
export const FunctionalButton = asTestStory(async () => {
    // Click the button (it should exist)
    await $dom.button('Button').click();
    // The write went through the reactive props, so it re-rendered: the default label is
    // non-numeric, so the first click restarts the count at 1. Without the write surfacing,
    // the click would just leave 'Button' on screen and this lookup would time out.
    await $dom.button('1').isValid();
});
