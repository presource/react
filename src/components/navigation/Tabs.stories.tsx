import { Meta } from '@storybook/react';
import React, { act } from 'react';
import { Theme, useStateHook } from '@presource/react';
import { asStory, asTestStory } from '@presource/test';
import { expect, fireEvent, screen } from 'storybook/test';
import { Tabs } from './Tabs';

// Controlled tab set: 'second' is disabled so the plays can pin keyboard skipping and the
// click guard. The probe div records the live `value` prop; the consumer's own style prop
// (outline solid) is what ThemedTabs asserts beats the theme's `tabs` key.
const TabsStory = ({ theme }: { theme?: any }) => {
    const value = useStateHook('first');

    return (
        <Theme theme={theme ?? {}}>
            <Tabs
                value={value()}
                onChange={(id) => value(id)}
                tabs={[
                    { id: 'first', label: 'First' },
                    { id: 'second', label: 'Second', disabled: true },
                    { id: 'third', label: 'Third' }
                ]}
                style={{ outline: 'solid' }}
                renderPanel={(id) => <div>Panel {id}</div>}
            />
            <div>Selected:{value()}</div>
        </Theme>
    );
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Tabs',
    component: React.memo(({ theme }: { theme?: any }) => <TabsStory theme={theme} />)
};

export default meta;

// Keydown under act: the handler's onChange writes the story's state hook, and act flushes the
// re-render before the next synchronous query.
const key = async (tabName: string, keyName: string) => {
    await act(async () => {
        fireEvent.keyDown(screen.getByRole('tab', { name: tabName }), { key: keyName });
    });
};

// Storybook
export const Keyboard = asTestStory(async () => {
    const first = screen.getByRole('tab', { name: 'First' });

    // data-selected rides ONLY the active tab; aria-selected mirrors it on every tab.
    await expect(first.getAttribute('data-selected')).toBe('true');
    await expect(first.getAttribute('aria-selected')).toBe('true');
    await expect(screen.getByRole('tab', { name: 'Second' }).getAttribute('data-selected')).toBe(null);
    await expect(screen.getByRole('tab', { name: 'Third' }).getAttribute('aria-selected')).toBe('false');

    // A click on the disabled tab never selects (the guard mirrors the browser's suppression).
    await act(async () => {
        fireEvent.click(screen.getByRole('tab', { name: 'Second' }));
    });
    await expect(screen.queryByText('Selected:second')).toBeNull();

    // ArrowRight from First skips the disabled Second and lands on Third (wrap-enabled walk).
    await key('First', 'ArrowRight');
    await expect(screen.getByRole('tab', { name: 'Third' }).getAttribute('data-selected')).toBe('true');
    await expect(screen.queryByText('Selected:third')).toBeDefined();

    // ArrowLeft from Third wraps past the disabled Second to First.
    await key('Third', 'ArrowLeft');
    await expect(screen.queryByText('Selected:first')).toBeDefined();

    // Home/End jump to the first/last SELECTABLE tab regardless of the pressed tab's index.
    await key('Second', 'End');
    await expect(screen.queryByText('Selected:third')).toBeDefined();
    await key('Third', 'Home');
    await expect(screen.queryByText('Selected:first')).toBeDefined();

    // Panel wiring: the tabpanel renders for the active id, labelled by that tab.
    const panel = screen.getByRole('tabpanel');
    await expect(panel.textContent).toBe('Panel first');
    await expect(panel.getAttribute('aria-labelledby')).toBe('presource-tab-first');
});

// ThemedTabs — theme merge, consumer wins: the consumer's style prop (outline solid) beats the
// theme's `tabs` key on the tablist, `tabActive` overrides `tab` on the active button, and the
// inactive button keeps plain `tab`.
export const ThemedTabs = asStory({
    args: { theme: { tabs: { outline: 'dashed' }, tab: { color: 'gray' }, tabActive: { color: 'blue' } } },
    play: async () => {
        const list = screen.getByRole('tablist');
        await expect(list.style.outline).toBe('solid');

        const active = screen.getByRole('tab', { name: 'First' });
        await expect(active.style.color).toBe('blue');

        const inactive = screen.getByRole('tab', { name: 'Third' });
        await expect(inactive.style.color).toBe('gray');
    }
});