import { Meta } from '@storybook/react';
import React from 'react';
import { FlexColumn, FlexRow, HeadlessButton } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';
import { expect } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Namespace deliberately drops the 'Components/' segment: @reloaded/headless's flex.stories.tsx
    // already owns 'Presource/React/Components/Headless/Flex' and ids derive from titles, so keeping
    // it would collide (verified 2026-12-18: no other story uses 'Presource/React/Headless/*').
    title: 'Presource/React/Headless/Flex',
    // Setting the component
    component: React.memo(() => {
        return (
            <>
                {/* Every visual below is the consumer's: the components emit no CSS of their own, so
                    these style objects ARE the layout (the reference's display/gap/direction defaults). */}
                <FlexRow className="consumer-row" style={{ display: 'flex', gap: '8px' }}>
                    <HeadlessButton label="Row Child" />
                    <HeadlessButton label="Row Sibling" />
                </FlexRow>
                <FlexColumn className="consumer-column" style={{ display: 'flex', flexDirection: 'column' }}>
                    <HeadlessButton label="Column Child" />
                </FlexColumn>
            </>
        );
    })
};

export default meta;

// Storybook
export const Flex = asTestStory(async () => {
    // Each container publishes only the axis it names; the layout comes from the consumer's style.
    const row = (await $dom.button('Row Child').element()).parentElement as HTMLElement;
    expect(row.getAttribute('data-orientation')).toBe('row');
    expect(row.className).toBe('consumer-row');
    expect(row.style.display).toBe('flex');
    expect(row.style.gap).toBe('8px');

    const column = (await $dom.button('Column Child').element()).parentElement as HTMLElement;
    expect(column.getAttribute('data-orientation')).toBe('column');
    expect(column.className).toBe('consumer-column');
    expect(column.style.flexDirection).toBe('column');
});
