import { Meta } from '@storybook/react';
import React from 'react';
// HeadlessButton is aliased because this file's story export takes that name (the sibling stories
// name their story after the file: PrototypeButton.stories.tsx exports PrototypeButton).
import { headlessButton, HeadlessButton as HeadlessButtonUnit, useStateHook } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';
import { expect } from 'storybook/test';

// Prototype factory bound with the reference's default label, exactly as @reloaded/headless's
// headlessButton is. Called with no overrides, so the bound label is what renders.
const PrototypeHeadlessButton = headlessButton();

// This is configuration
const meta: Meta = {
    // Namespace deliberately drops the 'Components/' segment to stay uniform with Flex.stories.tsx
    // and collision-free if @reloaded/headless ever grows a Button story at that path.
    title: 'Presource/React/Headless/Button',
    // Setting the component
    component: React.memo(() => {
        // The headless node owns no state, so the click counter lives in the story — the same shape
        // @reloaded/headless consumers use useStateHook for (see hooks/local/state.stories.tsx).
        const counter = useStateHook(0);

        return (
            <>
                {/* Consumer-owned visuals: className + style are the only channels this component has. */}
                <HeadlessButtonUnit
                    label={`Clicked ${counter()}`}
                    className="consumer-button"
                    style={{ display: 'inline-flex' }}
                    onClick={() => counter(counter() + 1)}
                />
                <PrototypeHeadlessButton />
            </>
        );
    })
};

export default meta;

// Storybook
export const HeadlessButton = asTestStory(async () => {
    // The consumer's class and style land on the node verbatim, and nothing else is added: exactly
    // one declared style property (display), which is the story's, not the component's.
    const styled = await $dom.button('Clicked 0').element();
    expect(styled.className).toBe('consumer-button');
    expect(styled.style.display).toBe('inline-flex');
    expect(styled.style.length).toBe(1);

    // The prototype-bound button renders the bound default label and carries no class or style at all.
    const prototype = await $dom.button('Headless Button').element();
    expect(prototype.className).toBe('');
    expect(prototype.getAttribute('style')).toBe(null);

    // The label is the accessible name, so clicking drives the story's own counter and re-renders.
    await $dom.button('Clicked 0').click();
    await $dom.button('Clicked 1').click();
});
