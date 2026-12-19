import { Meta } from '@storybook/react';
import React from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, asTestStory } from '@presource/test';
import { expect, screen } from 'storybook/test';
import { Accordion } from './Accordion';

// Two accordions on one canvas: a SINGLE-mode one (defaultOpenIds ['a'], headers A1/A2) and a
// MULTIPLE-mode one (defaultOpenIds ['x'], headers B1/B2). Distinct header names keep every
// $dom.button lookup unique across the page. The log probe records each onChange's full id list.
const AccordionStory = ({ theme }: { theme?: any }) => {
    const log = useStateHook('');

    return (
        <Theme theme={theme ?? {}}>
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

export default meta;

// The item wrapper is the [data-open] ancestor of an item's header button.
const wrapOf = async (header: string) =>
    (await $dom.button(header).element()).closest('[data-open]') as HTMLElement;

// Storybook
export const Single = asTestStory(async () => {
    const wrapA1 = await wrapOf('A1');
    const wrapA2 = await wrapOf('A2');

    // defaultOpenIds seeds the uncontrolled state; closed items carry data-open="false" and no
    // region; the open header is aria-expanded.
    await expect(wrapA1.getAttribute('data-open')).toBe('true');
    await expect(wrapA2.getAttribute('data-open')).toBe('false');
    await expect((await $dom.button('A1').element()).getAttribute('aria-expanded')).toBe('true');
    await expect(screen.queryByText('Content A1')).toBeDefined();
    await expect(screen.queryByText('Content A2')).toBeNull();

    // Single mode: opening A2 REPLACES A1 (one open at a time) and onChange reports ['b'].
    await $dom.button('A2').click();
    await expect(wrapA1.getAttribute('data-open')).toBe('false');
    await expect(wrapA2.getAttribute('data-open')).toBe('true');
    await expect(screen.queryByText('Content A2')).toBeDefined();
    await expect(screen.queryByText('Log:b')).toBeDefined();

    // The open region is labelled by its header (button + region wiring).
    const region = screen.getByRole('region', { name: 'A2' });
    await expect(region.getAttribute('aria-labelledby')).toBe('presource-accordion-header-b');

    // Clicking the open header closes it (toggle), onChange reports [].
    await $dom.button('A2').click();
    await expect(wrapA2.getAttribute('data-open')).toBe('false');
    await expect(screen.queryByText('Content A2')).toBeNull();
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