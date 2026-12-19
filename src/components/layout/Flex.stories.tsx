import { Meta } from '@storybook/react';
import React from 'react';
import { Button, FlexColumn, FlexRow, SampleThemes, Theme } from '@presource/react';
import { $dom, asTestStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx; @reloaded/headless's flex.stories.tsx owns
    // 'Presource/React/Components/Headless/Flex' (ids derive from titles), so no collision —
    // verified 2026-12-18: no story in the monorepo uses 'Presource/React/Components/Flex'.
    title: 'Presource/React/Components/Flex',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object. The containers themselves read no theme
        // key — the sample styles the Buttons nested inside them, proving the layout families compose
        // with the themed ones through the same <Theme> context.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                {/* Every visual below is the consumer's: the components emit no CSS of their own, so
                    these style objects ARE the layout (the reference's display/gap/direction defaults). */}
                <FlexRow className="consumer-row" style={{ display: 'flex', gap: '8px' }}>
                    <Button label="Row Child" />
                    <Button label="Row Sibling" />
                </FlexRow>
                <FlexColumn className="consumer-column" style={{ display: 'flex', flexDirection: 'column' }}>
                    <Button label="Column Child" />
                </FlexColumn>
            </Theme>
        );
    })
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles the nested buttons of every default render.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook
export const Flex = asTestStory(async () => {
    // Each container publishes only the axis it names; the layout comes from the consumer's style.
    // Every storybook/test expect is declared async (Promise<void> matchers —
    // PromisifyObject in storybook/dist/test/index.d.ts), so each one is awaited
    // here: an unawaited assertion can settle after play() returns, which reads
    // as a false positive/negative in the runner.
    const row = (await $dom.button('Row Child').element()).parentElement as HTMLElement;
    await expect(row.getAttribute('data-orientation')).toBe('row');
    await expect(row.className).toBe('consumer-row');
    await expect(row.style.display).toBe('flex');
    await expect(row.style.gap).toBe('8px');

    const column = (await $dom.button('Column Child').element()).parentElement as HTMLElement;
    await expect(column.getAttribute('data-orientation')).toBe('column');
    await expect(column.className).toBe('consumer-column');
    await expect(column.style.flexDirection).toBe('column');
});
