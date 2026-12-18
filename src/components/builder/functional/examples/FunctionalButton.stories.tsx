import { Meta } from '@storybook/react';
import { functionalComponent, headlessButton } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Functional/Functional Button',
    // Setting the component
    component: functionalComponent(headlessButton(), (props) => {
        return {
            ...props,
    // onClick counts up the label: a non-numeric label (the default 'Headless Button')
    // restarts the count at 1
            onClick: () => {
                // Calculating the label
                const counter = props.label || 0;
                props.label = ((isNaN(+counter) ? 0 : +counter) + 1).toString();
            }
        };
    })
};

export default meta;

// Storybook
export const FunctionalButton = asTestStory(async () => {
    // Click the button (it should exist)
    await $dom.button('Headless Button').click();
});
