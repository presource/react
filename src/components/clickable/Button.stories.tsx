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
    // Under 'Components/' like Flex.stories.tsx; collision-free if @reloaded/headless ever grows a
    // Button story — its button story owns 'React/Headless/Components/Clickable/Button', a different tree.
    title: 'Presource/React/Components/Button',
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
    // Every storybook/test expect is declared async (Promise<void> matchers —
    // PromisifyObject in storybook/dist/test/index.d.ts), so each one is awaited
    // here: an unawaited assertion can settle after play() returns, which reads
    // as a false positive/negative in the runner.
    const styled = await $dom.button('Clicked 0').element();
    await expect(styled.className).toBe('consumer-button');
    await expect(styled.style.display).toBe('inline-flex');
    await expect(styled.style.length).toBe(1);

    // The prototype-bound button renders the bound default label and carries no class or style at all.
    const prototype = await $dom.button('Headless Button').element();
    await expect(prototype.className).toBe('');
    await expect(prototype.getAttribute('style')).toBe(null);

    // The label is the accessible name, so clicking drives the story's own counter and re-renders.
    await $dom.button('Clicked 0').click();
    await $dom.button('Clicked 1').click();
});
