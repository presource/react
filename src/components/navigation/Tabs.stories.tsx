import { Meta } from '@storybook/react';
import React, { act } from 'react';
import { SampleThemes, Theme, useStateHook } from '@presource/react';
import { asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect, fireEvent, screen } from 'storybook/test';
import { Tabs } from './Tabs';

// Controlled tab set: 'second' is disabled so the plays can pin keyboard skipping and the
// click guard. The probe div records the live `value` prop; the consumer's own style prop
// (outline solid) is what ThemedTabs asserts beats the derived strip style.
const TabsStory = ({ theme }: { theme?: any }) => {
    const value = useStateHook('first');

    // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
    // ('light') or an already-mapped ThemeConfig object.
    const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

    return (
        <Theme theme={selected ?? {}}>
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

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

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

    // R1 layout: the panel is a SIBLING below the tablist (never a flex child of the strip),
    // so a derived `display: flex` on the root can never pull it into the tab row — the pre-T2 bug.
    const list = screen.getByRole('tablist');
    await expect(panel.parentElement).toBe(list.parentElement);
    const siblings = Array.from(list.parentElement!.children);
    await expect(siblings.indexOf(panel) > siblings.indexOf(list)).toBe(true);
});

// Bare — structural defaults under the 'none' theme (R1): tabs still arrange correctly with an
// EMPTY theme config, because layout/reset/animation are component-owned, not theme-owned.
export const Bare = asStory({
    args: { theme: 'none' },
    play: async () => {
        const list = screen.getByRole('tablist');
        // Horizontal strip from TAB_STRIP_DEFAULT (no tokens => no derived borderBottom).
        await expect(list.style.display).toBe('flex');

        // Button reset from TAB_BUTTON_DEFAULT: no browser-default chrome, pointer cursor.
        // happy-dom's cssstyle normalizes the `none` shorthand to 'none none' — assert the
        // normalized values exactly. No border:'none' string remains (R5): with no border tokens
        // the tab carries no border declarations at all.
        const first = screen.getByRole('tab', { name: 'First' });
        await expect(first.style.cursor).toBe('pointer');
        await expect(first.style.background).toBe('none none');
        await expect(first.style.borderWidth).toBe('');

        // Panel enter animation references the shipped @keyframes name (presource.css).
        const panel = screen.getByRole('tabpanel');
        await expect(panel.getAttribute('style')).toContain('presource-panel-enter');

        // Selected-tab accent is a component INLINE default (var() token chain), not a sheet
        // rule — happy-dom keeps the var() string verbatim; an accentColor token still overrides.
        await expect(first.style.color).toBe('var(--presource-accent, #2563eb)');
    }
});

// ThemedTabs — primitive derivation, consumer wins: the consumer's style prop (outline solid)
// beats the derived strip on the tablist, the accentColor token drives the active tab, and the
// inactive button takes the base color token.
export const ThemedTabs = asStory({
    args: { theme: { color: 'gray', accentColor: 'blue' } },
    play: async () => {
        const list = screen.getByRole('tablist');
        await expect(list.style.outline).toBe('solid');

        const active = screen.getByRole('tab', { name: 'First' });
        await expect(active.style.color).toBe('blue');

        const inactive = screen.getByRole('tab', { name: 'Third' });
        await expect(inactive.style.color).toBe('gray');
    }
});