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

// Storybook — pins the contract under the 'none' theme: the published state, the STRUCTURAL
// anatomy (track + knob row), and no token-derived skin.
export const Switch = asStory({
    args: { theme: 'none' },
    play: async () => {
        // $dom.button matches role="button", and this node's role is forced to 'switch' — so the
        // control is reached through a plain document query (the canvas is the only subtree).
        const button = document.querySelector('button') as HTMLButtonElement;

        // The name is the contract, forced after the spread: switch role, aria-checked and
        // data-checked all publish the current state; the label is the visible row's text.
        await expect(button.getAttribute('role')).toBe('switch');
        await expect(button.getAttribute('type')).toBe('button');
        await expect(button.getAttribute('aria-checked')).toBe('false');
        await expect(button.getAttribute('data-checked')).toBe('false');
        await expect(button.textContent).toBe('Dark mode');
        await expect(button.getAttribute('aria-label')).toBe('Dark mode');

        // Consumer channels pass through.
        await expect(button.className).toBe('consumer-switch');

        // Structural anatomy (the Tabs/Message carve-out): the button is a centered row whose
        // first child is the track pill, whose child is the knob circle at rest (translateX(0)).
        // No token-derived skin under 'none': no accentColor declaration on any node.
        const track = button.querySelector('[data-switch-track]') as HTMLElement;
        const knob = button.querySelector('[data-switch-knob]') as HTMLElement;
        await expect(track).toBeDefined();
        await expect(track.style.width).toBe('2rem');
        await expect(track.style.height).toBe('1rem');
        await expect(track.style.borderRadius).toBe('1rem');
        // happy-dom's cssstyle normalizes translateX(0rem) to translateX(0).
        await expect(knob.style.transform).toBe('translateX(0)');
        await expect(button.style.accentColor).toBe('');
        await expect(track.style.background).toBe('');

        // A click drives the story's state and the published state flips to 'true' — and the knob
        // slides to the trailing edge. userEvent (not a bare .click()) matches the
        // Button.stories.tsx pattern: its awaited pointer sequence gives React's queued re-render
        // a macrotask to land in before the assertions read the DOM.
        await $user.click(button);
        await expect(button.getAttribute('aria-checked')).toBe('true');
        await expect(button.getAttribute('data-checked')).toBe('true');
        await expect(knob.style.transform).toBe('translateX(1rem)');    }
});

// Themed variant: the 'light' sample's accentColor primitive lands through accentStyle's derivation
// on the button, and the checked track fills with the accent while the knob flips to the
// contrast-paired foreground (#2563eb is a dark fill => white knob).
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const button = document.querySelector('button') as HTMLButtonElement;
        const track = button.querySelector('[data-switch-track]') as HTMLElement;
        const knob = button.querySelector('[data-switch-knob]') as HTMLElement;
        await expect(button.style.accentColor).toBe('#2563eb');
        await expect(button.className).toBe('consumer-switch');

        // Unchecked skin: the track takes the background surface, the knob the base text color.
        await expect(track.style.background).toBe('#ffffff');
        await expect(knob.style.background).toBe('#111827');

        // Checked skin: the track fills with the accent, the knob flips to the white that is
        // legible on it.
        await $user.click(button);
        await expect(track.style.background).toBe('#2563eb');
        await expect(knob.style.background).toBe('#ffffff');
    }
});