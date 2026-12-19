import { Meta } from '@storybook/react';
import React from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, $user, asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
// The overlay family is not in the package barrel yet (barrels belong to another task), so the
// stories import the components directly from their siblings. ModalUnit aliasing follows
// Button.stories.tsx: the story export takes the family name.
import { Modal as ModalUnit } from './Modal';
import { OverlaySampleThemes } from './overlay.samples';

// Query helpers: the portals live on document.body OUTSIDE the story canvas, so $dom/$screen
// (canvas-scoped) cannot see them — plain document queries do (Dropdown.stories.tsx precedent for
// the select). The wrapper carries data-overlay="modal"; the panel is the role="dialog" node.
const modalWrapper = () => document.querySelector('[data-overlay="modal"]') as HTMLElement;
const dialogPanel = () => document.querySelector('[role="dialog"]') as HTMLElement;
const reasonsText = () => document.querySelector('[data-reasons]')?.textContent;

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx.
    title: 'Presource/React/Components/Modal',
    // Setting the component
    component: React.memo(({ theme, dismissable }: { theme?: any; dismissable?: boolean }) => {
        // Dual resolution, same as Button.stories.tsx: control key or mapped ThemeConfig object.
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;

        const open = useStateHook(false);
        // Reason ledger: every onClose appends its reason, so plays assert the EXACT sequence.
        const reasons = useStateHook('');

        return (
            <Theme theme={selected ?? {}}>
                <button onClick={() => open(true)}>Open modal</button>
                <div data-reasons>{reasons()}</div>
                <ModalUnit
                    open={open()}
                    title="Modal title"
                    dismissable={dismissable}
                    // Consumer styling channels: the ThemeMerge story pins consumer-wins on these.
                    style={{ borderRadius: 2 }}
                    backdropStyle={{ opacity: 0.9 }}
                    onClose={(reason) => {
                        reasons(reasons() === '' ? reason : `${reasons()} ${reason}`);
                        open(false);
                    }}
                >
                    <input defaultValue="inside" />
                    <button>Inner button</button>
                </ModalUnit>
            </Theme>
        );
    })
};

// Same `as any` cast + rationale as Button.stories.tsx (ControlList ReactNodeOptionList gap).
configureStoryControls(meta, { theme: OverlaySampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook
export const Modal = asTestStory(async () => {
    // Closed at mount: the wrapper is data-state="closed" + hidden, and the panel exists through
    // the portal (document.body) even while closed — data-state must express BOTH contract values.
    await expect(modalWrapper().getAttribute('data-state')).toBe('closed');
    await expect(modalWrapper().hidden).toBe(true);

    // Open via the trigger.
    await $dom.button('Open modal').click();
    await expect(modalWrapper().getAttribute('data-state')).toBe('open');
    await expect(modalWrapper().hidden).toBe(false);
    await expect(dialogPanel().getAttribute('aria-modal')).toBe('true');

    // Title wiring: the h2 renders the title and the panel points aria-labelledby at its id.
    const title = dialogPanel().querySelector('h2');
    await expect(title?.textContent).toBe('Modal title');
    await expect(dialogPanel().getAttribute('aria-labelledby')).toBe(title?.id);

    // Initial focus lands on the panel itself (tabindex -1 holder), and the scroll lock engages.
    await expect(document.activeElement).toBe(dialogPanel());
    await expect(document.body.style.overflow).toBe('hidden');

    // Focus trap cycle: focus the LAST focusable (the inner button — close button, input, inner
    // button in DOM order) and Tab wraps to the FIRST (the close button).
    const buttons = Array.from(dialogPanel().querySelectorAll('button'));
    const closeButton = buttons[0] as HTMLButtonElement;
    const innerButton = buttons[1] as HTMLButtonElement;
    innerButton.focus();
    await $user.keyboard('{Tab}');
    await expect(document.activeElement).toBe(closeButton);

    // Escape closes with reason 'escape' and returns focus to the trigger (returnFocus default).
    const trigger = await $dom.button('Open modal').element();
    await $user.keyboard('{Escape}');
    await expect(modalWrapper().getAttribute('data-state')).toBe('closed');
    await expect(reasonsText()).toBe('escape');
    await expect(document.activeElement).toBe(trigger);

    // Last unlock restores the captured (empty) overflow.
    await expect(document.body.style.overflow).toBe('');
});

// Stacked layers: Esc acts on the TOP layer only, one press per layer, and the scroll lock is
// ref-counted across the pair (still hidden after the first close, restored after the second).
export const StackedModals = asStory({
    component: React.memo(() => {
        const firstOpen = useStateHook(false);
        const secondOpen = useStateHook(false);
        const reasons = useStateHook('');
        // Ledger entries are tagged per modal so the exact sequence is assertable.
        const push = (name: string, reason: string) =>
            reasons(reasons() === '' ? `${name}:${reason}` : `${reasons()} ${name}:${reason}`);

        return (
            <>
                <button onClick={() => firstOpen(true)}>Open first</button>
                <div data-reasons>{reasons()}</div>
                <ModalUnit
                    open={firstOpen()}
                    title="First"
                    onClose={(reason) => {
                        push('first', reason);
                        firstOpen(false);
                    }}
                >
                    <button onClick={() => secondOpen(true)}>Open second</button>
                </ModalUnit>
                <ModalUnit
                    open={secondOpen()}
                    title="Second"
                    onClose={(reason) => {
                        push('second', reason);
                        secondOpen(false);
                    }}
                >
                    <button>Second inner</button>
                </ModalUnit>
            </>
        );
    }),
    play: async () => {
        // Portals append to body in mount order, so wrappers()[0] is the first modal.
        const wrappers = () => Array.from(document.querySelectorAll('[data-overlay="modal"]'));

        await $dom.button('Open first').click();
        await expect(wrappers()[0].getAttribute('data-state')).toBe('open');
        await expect(document.body.style.overflow).toBe('hidden');

        // The nested trigger lives inside the first panel (portal), so it is reached by document
        // query + $user.click, not the canvas-scoped $dom. The header close button is buttons[0]
        // (always rendered by Modal), so the nested trigger is buttons[1].
        const firstPanel = document.querySelectorAll('[role="dialog"]')[0] as HTMLElement;
        await $user.click(firstPanel.querySelectorAll('button')[1] as HTMLButtonElement);
        await expect(wrappers()[1].getAttribute('data-state')).toBe('open');
        await expect(document.body.style.overflow).toBe('hidden');

        // First Escape: TOP layer (second) closes only; first stays open; lock still engaged.
        await $user.keyboard('{Escape}');
        await expect(wrappers()[1].getAttribute('data-state')).toBe('closed');
        await expect(wrappers()[0].getAttribute('data-state')).toBe('open');
        await expect(reasonsText()).toBe('second:escape');
        await expect(document.body.style.overflow).toBe('hidden');

        // Second Escape: the first closes; the lock finally releases.
        await $user.keyboard('{Escape}');
        await expect(wrappers()[0].getAttribute('data-state')).toBe('closed');
        await expect(reasonsText()).toBe('second:escape first:escape');
        await expect(document.body.style.overflow).toBe('');
    }
});

// dismissable=false suppresses BOTH Escape and the backdrop; the header close button still works.
export const DismissableFalse = asStory({
    args: { dismissable: false },
    play: async () => {
        await $dom.button('Open modal').click();
        await expect(modalWrapper().getAttribute('data-state')).toBe('open');

        // Escape suppressed.
        await $user.keyboard('{Escape}');
        await expect(modalWrapper().getAttribute('data-state')).toBe('open');
        await expect(reasonsText()).toBe('');

        // Backdrop click suppressed (the backdrop is in the portal, reached by document query).
        const backdrop = document.querySelector('[data-backdrop="modal"]') as HTMLElement;
        await $user.click(backdrop);
        await expect(modalWrapper().getAttribute('data-state')).toBe('open');
        await expect(reasonsText()).toBe('');

        // The header close button still closes, with reason 'button'.
        const closeButton = dialogPanel().querySelector('button') as HTMLButtonElement;
        await $user.click(closeButton);
        await expect(modalWrapper().getAttribute('data-state')).toBe('closed');
        await expect(reasonsText()).toBe('button');
    }
});

// Backdrop semantics on a dismissable modal: a click inside the panel is inert (the handler is
// bound to the backdrop node alone); a click on the backdrop closes with reason 'backdrop'.
export const Backdrop = asTestStory(async () => {
    await $dom.button('Open modal').click();

    const innerButton = dialogPanel().querySelectorAll('button')[1] as HTMLButtonElement;
    await $user.click(innerButton);
    await expect(modalWrapper().getAttribute('data-state')).toBe('open');
    await expect(reasonsText()).toBe('');

    const backdrop = document.querySelector('[data-backdrop="modal"]') as HTMLElement;
    await $user.click(backdrop);
    await expect(modalWrapper().getAttribute('data-state')).toBe('closed');
    await expect(reasonsText()).toBe('backdrop');
});

// Primitive derivation: the light sample's base tokens land through surfaceStyle/backdropStyle,
// and the consumer's style / backdropStyle props win on conflicting keys (borderRadius, opacity).
export const ThemeMerge = asStory({
    args: { theme: 'light' },
    play: async () => {
        await $dom.button('Open modal').click();

        const panel = dialogPanel();
        const backdrop = document.querySelector('[data-backdrop="modal"]') as HTMLElement;

        // Derived keys land (border composed from borderColor + borderSize, R5; padding is the
        // full base token in rem).
        await expect(panel.style.background).toBe('#ffffff');
        await expect(panel.style.padding).toBe('1rem');
        await expect(panel.style.border).toBe('0.0625rem solid #d1d5db');
        await expect(backdrop.style.background).toBe('rgba(17, 24, 39, 0.4)');

        // Consumer style wins the conflict: the derived borderRadius '0.5rem' loses to the prop's 2.
        await expect(panel.style.borderRadius).toBe('2px');
        await expect(backdrop.style.opacity).toBe('0.9');
    }
});
