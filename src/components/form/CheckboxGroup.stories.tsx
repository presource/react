import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, NOT the '@presource/react' barrel like the sibling stories: this worker does
// not own the barrels (integration wiring is a later task), so the unit and the theme pieces come
// straight from their source files. Same components, same runtime — only the specifier differs.
import { SampleThemes, Theme } from '../config';
import { CheckboxGroup as CheckboxGroupUnit } from './CheckboxGroup';
import { asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
import { useStateHook } from '../../hooks/local/state';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Input.stories.tsx.
    title: 'Presource/React/Components/CheckboxGroup',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Input.stories.tsx: sample key ('light') or mapped ThemeConfig.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // Fully controlled group: the story owns the values array; the group publishes the
        // COMPLETE next array on every toggle.
        const values = useStateHook<(string | number)[]>(['alpha']);

        return (
            <Theme theme={selected ?? {}}>
                <CheckboxGroupUnit
                    className="consumer-group"
                    orientation="horizontal"
                    values={values()}
                    onChange={(next) => values(next)}
                    options={[
                        { label: 'Alpha', value: 'alpha' },
                        { label: 'Beta', value: 'beta' },
                        { label: 'Gamma', value: 'gamma', disabled: true }
                    ]}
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
export const CheckboxGroup = asStory({
    args: { theme: 'none' },
    play: async () => {
        // No input selector in $dom (selector/dom.ts exposes button/node/text) — plain queries; the
        // canvas is the only subtree attached. The container publishes its layout intent.
        const container = document.querySelector('[data-orientation]') as HTMLDivElement;
        await expect(container.getAttribute('data-orientation')).toBe('horizontal');
        await expect(container.className).toBe('consumer-group');
        // Structural layout is component-owned (Tabs precedent): the flex strip lands even under
        // 'none'; the gap is token-derived (padding / 2) and absent without a padding token.
        await expect(container.style.display).toBe('flex');
        await expect(container.style.gap).toBe('');

        const inputs = document.querySelectorAll('input');
        const alpha = inputs[0] as HTMLInputElement;
        const beta = inputs[1] as HTMLInputElement;
        const gamma = inputs[2] as HTMLInputElement;

        // Seed: only 'alpha' is checked; each option's label wraps its input.
        await expect(alpha.getAttribute('data-checked')).toBe('true');
        await expect(beta.getAttribute('data-checked')).toBe('false');
        await expect(gamma.parentElement?.tagName).toBe('LABEL');

        // Additive toggle: beta joins, alpha stays — onChange published ['alpha', 'beta'].
        beta.click();
        await expect(beta.getAttribute('data-checked')).toBe('true');
        await expect(alpha.getAttribute('data-checked')).toBe('true');

        // Removal toggle: alpha leaves, beta stays — order of survivors preserved.
        alpha.click();
        await expect(alpha.getAttribute('data-checked')).toBe('false');
        await expect(beta.getAttribute('data-checked')).toBe('true');

        // The disabled option never moves: data-checked stays 'false' and data-disabled publishes.
        await expect(gamma.getAttribute('data-disabled')).toBe('true');
        gamma.click();
        await expect(gamma.getAttribute('data-checked')).toBe('false');
    }
});

// Themed variant: the 'light' sample's primitives land through groupStyle's derivation (flex
// strip, gap = base padding / 2), under the consumer's className.
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const container = document.querySelector('[data-orientation]') as HTMLDivElement;
        await expect(container.style.display).toBe('flex');
        await expect(container.style.gap).toBe('0.5rem');
        await expect(container.className).toBe('consumer-group');
    }
});