import { Meta } from '@storybook/react';
import React from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, $user, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
// Direct sibling import — the overlay family is not in the package barrel yet.
import { Drawer as DrawerUnit } from './Drawer';
import { OverlaySampleThemes } from './overlay.samples';

// The drawer portals to document.body, outside the canvas-scoped $dom/$screen queries.
const drawerWrapper = () => document.querySelector('[data-overlay="drawer"]') as HTMLElement;
const drawerPanel = () => document.querySelector('[role="dialog"]') as HTMLElement;

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Drawer',
    component: React.memo(({ theme, side }: { theme?: any; side?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <button onClick={() => open(true)}>Open drawer</button>
                <DrawerUnit open={open()} onClose={() => open(false)} side={side}>
                    <input defaultValue="inside" />
                    <button>Inner button</button>
                </DrawerUnit>
            </Theme>
        );
    })
};

configureStoryControls(meta, { theme: OverlaySampleThemes, side: ['left', 'right'] } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook
// Explicit args: the side control's default is its FIRST option ('left'), and this story pins the
// component default 'right' — asStory args override the control default.
export const Drawer = asStory({
    args: { side: 'right' },
    play: async () => {
    // Closed at mount: wrapper data-state="closed" + hidden, side defaults to 'right'.
    await expect(drawerWrapper().getAttribute('data-state')).toBe('closed');
    await expect(drawerWrapper().getAttribute('data-side')).toBe('right');

    // Open via the trigger: panel focuses itself, scroll lock engages.
    const trigger = await $dom.button('Open drawer').element();
    await $dom.button('Open drawer').click();
    await expect(drawerWrapper().getAttribute('data-state')).toBe('open');
    await expect(drawerWrapper().hidden).toBe(false);
    await expect(drawerPanel().getAttribute('aria-modal')).toBe('true');
    await expect(document.activeElement).toBe(drawerPanel());
    await expect(document.body.style.overflow).toBe('hidden');

    // Focus trap cycle: last focusable (inner button — the Drawer panel renders no close button,
    // so it is buttons[0]) + Tab wraps to first (the input).
    const input = drawerPanel().querySelector('input') as HTMLInputElement;
    const innerButton = drawerPanel().querySelectorAll('button')[0] as HTMLButtonElement;
    innerButton.focus();
    await $user.keyboard('{Tab}');
    await expect(document.activeElement).toBe(input);

    // Escape closes and returns focus to the trigger; the lock releases.
    await $user.keyboard('{Escape}');
    await expect(drawerWrapper().getAttribute('data-state')).toBe('closed');
    await expect(document.activeElement).toBe(trigger);
    await expect(document.body.style.overflow).toBe('');

    // Reopen, then the backdrop click closes.
    await $dom.button('Open drawer').click();
    await expect(drawerWrapper().getAttribute('data-state')).toBe('open');
    await $user.click(document.querySelector('[data-backdrop="drawer"]') as HTMLElement);
    await expect(drawerWrapper().getAttribute('data-state')).toBe('closed');
    }
});

// side='left' publishes data-side on both wrapper and panel; no inline positioning — the theme /
// consumer channels own the visuals.
export const DrawerLeft = asStory({
    args: { side: 'left' },
    play: async () => {
        await $dom.button('Open drawer').click();
        await expect(drawerWrapper().getAttribute('data-state')).toBe('open');
        await expect(drawerWrapper().getAttribute('data-side')).toBe('left');
        await expect(drawerPanel().getAttribute('data-side')).toBe('left');
    }
});

// Primitive derivation: the light sample's base tokens land through drawerStyle (inner-side border
// composed from borderColor + borderSize, R5) and backdropStyle; the consumer's style prop
// wins the conflicting key (background).
export const ThemeMerge = asStory({
    args: { theme: 'light' },
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <button onClick={() => open(true)}>Open drawer</button>
                <DrawerUnit open={open()} onClose={() => open(false)} style={{ background: '#eeeeee' }}>
                    Themed drawer
                </DrawerUnit>
            </Theme>
        );
    }),
    play: async () => {
        await $dom.button('Open drawer').click();

        const panel = drawerPanel();
        const backdrop = document.querySelector('[data-backdrop="drawer"]') as HTMLElement;

        // Derived keys land; the consumer's background wins over the derived '#ffffff'.
        await expect(panel.style.borderRight).toBe('0.0625rem solid #d1d5db');
        await expect(panel.style.background).toBe('#eeeeee');
        await expect(backdrop.style.background).toBe('rgba(17, 24, 39, 0.4)');
    }
});
