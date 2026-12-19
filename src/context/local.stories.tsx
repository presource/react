import { Meta } from '@storybook/react';
import { $dom, asTestStory } from '@presource/test';
import React from 'react';
import { Button, ButtonProps, FlexRow, SampleThemes, Theme, localContextStore } from '@presource/react';

const { ContextProvider, contextStore } = localContextStore({
    counter: 0
});

const ButtonCounter = React.memo((props: { id: string }) => {
    const { id } = props;
    const store = contextStore();
    const buttonProps: ButtonProps = {
        label: `${id}: ${store.counter}`,
        onClick: () => {
            // Incremental
            store.counter++;
        }
    };
    return <Button {...buttonProps} />;
});

const ResetButton = React.memo(() => {
    const store = contextStore();
    // Reset is a placeholder here: the handler below is empty because the overloads it
    // would call — `contextStore('state').reset()`, `contextStore('data').clone()`/
    // `update()` — are declared on LocalContextStore but not implemented by
    // createContextStore (see the note in local.tsx). They could not reset anything even if
    // wired up: the handler runs on click, and calling `contextStore(...)` outside a render
    // throws React's hook error first.
    const buttonProps: ButtonProps = {
        label: 'Reset',
        onClick: () => {
            // Intentionally empty until the 'state'/'data' overloads are implemented
        }
    };
    return <Button {...buttonProps} />;
});

// This is configurations
const meta: Meta = {
    title: 'Presource/React/Context/Local Store',
    // Setting the component
    component: React.memo(() => {
        // Default light-theme wrap (vanilla fix): the bare story renders styled.
        return (
            <Theme theme={SampleThemes.light}>
                <FlexRow style={{ flexWrap: 'wrap' }}>
                    <ContextProvider>
                        <ContextProvider>
                            <ButtonCounter id={'first'} />
                        </ContextProvider>

                        <ContextProvider>
                            <ButtonCounter id={'second'} />
                        </ContextProvider>

                        <ButtonCounter id={'third'} />
                        <ButtonCounter id={'fourth'} />
                    </ContextProvider>
                </FlexRow>
            </Theme>
        );
    })
};

export default meta;

// Verifying that counter button works
export const LocalStore = asTestStory(async () => {
    // Play around with the first button
    await $dom.button('first: 0').click();
    await $dom.button('first: 1').click();
    await $dom.button('first: 2').click();
    await $dom.button('first: 3').click();
    // Second button should not be linked to the first button
    await $dom.button('second: 0').click();
    await $dom.button('second: 1').click();
    // Third and Fourth Button are linked because under same context
    await $dom.button('third: 0').click();
    await $dom.button('fourth: 1').click();
});
