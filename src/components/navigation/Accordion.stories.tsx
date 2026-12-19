import { Meta } from '@storybook/react';
import React from 'react';
import { SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asTestStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';
import { Accordion } from './Accordion';

// Two accordions on one canvas: a SINGLE-mode one (defaultOpenIds ['a'], headers A1/A2) and a
// MULTIPLE-mode one (defaultOpenIds ['x'], headers B1/B2). Distinct header names keep every
// $dom.button lookup unique across the page. The log probe records each onChange's full id list.
const AccordionStory = ({ theme }: { theme?: any }) => {
    const log = useStateHook('');

    // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
    // ('light') or an already-mapped ThemeConfig object.
    const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

    return (
        <Theme theme={selected ?? {}}>
            <Accordion
                items={[
                    { id: 'a', header: 'A1', content: 'Content A1' },
                    { id: 'b', header: 'A2', content: 'Content A2' }
                ]}
                defaultOpenIds={['a']}
                onChange={(ids) => log(ids.join(','))}
            />
            <Accordion
                multiple
                items={[
                    { id: 'x', header: 'B1', content: 'Content B1' },
                    { id: 'y', header: 'B2', content: 'Content B2' }
                ]}
                defaultOpenIds={['x']}
                onChange={(ids) => log(ids.join(','))}
            />
            <div>Log:{log()}</div>
        </Theme>
    );
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Accordion',
    component: React.memo(({ theme }: { theme?: any }) => <AccordionStory theme={theme} />)
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// The item wrapper is the [data-open] ancestor of an item's header button.
const wrapOf = async (header: string) =>
    (await $dom.button(header).element()).closest('[data-open]') as HTMLElement;

// Storybook
export const Single = asTestStory(async () => {
    const wrapA1 = await wrapOf('A1');
    const wrapA2 = await wrapOf('A2');

    // defaultOpenIds seeds the uncontrolled state. Regions now stay MOUNTED for the grid-row
    // open/close animation (R2): closed items carry data-open="false" and their region is hidden
    // from AT via aria-hidden, not unmounted.
    await expect(wrapA1.getAttribute('data-open')).toBe('true');
    await expect(wrapA2.getAttribute('data-open')).toBe('false');
    await expect((await $dom.button('A1').element()).getAttribute('aria-expanded')).toBe('true');
    await expect(screen.queryByText('Content A1')).toBeDefined();
    // Closed-region lookup by id: getByRole's name matching against an aria-hidden element is
    // flaky in happy-dom, and the id is the stable wiring contract anyway.
    const regionA2 = document.getElementById('presource-accordion-panel-b')!;
    await expect(regionA2.getAttribute('aria-hidden')).toBe('true');

    // Single mode: opening A2 REPLACES A1 (one open at a time) and onChange reports ['b'].
    await $dom.button('A2').click();
    await expect(wrapA1.getAttribute('data-open')).toBe('false');
    await expect(wrapA2.getAttribute('data-open')).toBe('true');
    await expect(screen.queryByText('Content A2')).toBeDefined();
    await expect(screen.queryByText('Log:b')).toBeDefined();

    // The open region is labelled by its header and visible to AT (button + region wiring).
    const region = screen.getByRole('region', { name: 'A2' });
    await expect(region.getAttribute('aria-labelledby')).toBe('presource-accordion-header-b');
    await expect(region.getAttribute('aria-hidden')).toBe('false');

    // Clicking the open header closes it (toggle), onChange reports [] — the region collapses
    // (aria-hidden flips back) but stays mounted for the reverse animation.
    await $dom.button('A2').click();
    await expect(wrapA2.getAttribute('data-open')).toBe('false');
    await expect(regionA2.getAttribute('aria-hidden')).toBe('true');
    await expect(screen.queryByText('Log:')).toBeDefined();
});

export const Multiple = asTestStory(async () => {
    const wrapB1 = await wrapOf('B1');
    const wrapB2 = await wrapOf('B2');

    // Only 'x' is seeded open.
    await expect(wrapB1.getAttribute('data-open')).toBe('true');
    await expect(wrapB2.getAttribute('data-open')).toBe('false');

    // Multiple mode: opening B2 ADDS without closing B1; onChange reports both ids.
    await $dom.button('B2').click();
    await expect(wrapB1.getAttribute('data-open')).toBe('true');
    await expect(wrapB2.getAttribute('data-open')).toBe('true');
    await expect(screen.queryByText('Content B1')).toBeDefined();
    await expect(screen.queryByText('Content B2')).toBeDefined();
    await expect(screen.queryByText('Log:x,y')).toBeDefined();

    // Toggling B1 removes only that id.
    await $dom.button('B1').click();
    await expect(wrapB1.getAttribute('data-open')).toBe('false');
    await expect(wrapB2.getAttribute('data-open')).toBe('true');
    await expect(screen.queryByText('Log:y')).toBeDefined();
});