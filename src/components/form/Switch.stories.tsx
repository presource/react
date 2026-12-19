import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, NOT the '@presource/react' barrel like the sibling stories: this worker does
// not own the barrels (integration wiring is a later task), so the unit and the theme pieces come
// straight from their source files. Same components, same runtime — only the specifier differs.
import { SampleThemes, Theme } from '../config';
import { Switch as SwitchUnit } from './Switch';
import { $user, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
import { useStateHook } from '../../hooks/local/state';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Input.stories.tsx.
    title: 'Presource/React/Components/Switch',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Input.stories.tsx: sample key ('light') or mapped ThemeConfig.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // Fully controlled switch: the story owns `checked`; onChange publishes the next value.
        const checked = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <SwitchUnit
                    label="Dark mode"
                    className="consumer-switch"
                    checked={checked()}
                    onChange={(next) => checked(next)}
                />
            </Theme>
        );
    })
};

// Sample theme options for the control. Same `as any` cast and rationale as Input.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const Switch = asStory({
    args: { theme: 'none' },
    play: async () => {
        // $dom.button matches role="button", and this node's role is forced to 'switch' — so the
        // control is reached through a plain document query (the canvas is the only subtree).
        const button = document.querySelector('button') as HTMLButtonElement;

        // The name is the contract, forced after the spread: switch role, aria-checked and
        // data-checked all publish the current state; the label is the button's content.
        await expect(button.getAttribute('role')).toBe('switch');
        await expect(button.getAttribute('type')).toBe('button');
        await expect(button.getAttribute('aria-checked')).toBe('false');
        await expect(button.getAttribute('data-checked')).toBe('false');
        await expect(button.textContent).toBe('Dark mode');

        // Consumer channels pass through; un-themed contract => no style attribute at all.
        await expect(button.className).toBe('consumer-switch');
        await expect(button.getAttribute('style')).toBe(null);

        // A click drives the story's state and the published state flips to 'true'. userEvent (not a
        // bare .click()) matches the Button.stories.tsx pattern: its awaited pointer sequence gives
        // React's queued re-render a macrotask to land in before the assertions read the DOM.
        await $user.click(button);
        await expect(button.getAttribute('aria-checked')).toBe('true');
        await expect(button.getAttribute('data-checked')).toBe('true');
    }
});

// Themed variant: the 'light' sample now carries the `switch` key (accentColor '#2563eb'), so the
// story picks it by key — the dual resolution maps it — pinning that the theme key lands under the
// consumer's className.
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const button = document.querySelector('button') as HTMLButtonElement;
        await expect(button.style.accentColor).toBe('#2563eb');
        await expect(button.className).toBe('consumer-switch');
    }
});