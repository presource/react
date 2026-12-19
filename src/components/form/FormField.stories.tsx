import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, NOT the '@presource/react' barrel like the sibling stories: this worker does
// not own the barrels (integration wiring is a later task), so the unit and the theme pieces come
// straight from their source files. Same components, same runtime — only the specifier differs.
import { SampleThemes, Theme } from '../config';
import { FormField as FormFieldUnit } from './FormField';
import { $dom, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Input.stories.tsx.
    title: 'Presource/React/Components/FormField',
    // Setting the component
    component: React.memo(({ theme, withError }: { theme?: any; withError?: boolean }) => {
        // Dual resolution, same as Input.stories.tsx: sample key ('light') or mapped ThemeConfig.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                {/* htmlFor/id wiring is the standard DOM pairing: the label names the control,
                    the container carries the field id, children render between hint and error. */}
                <FormFieldUnit
                    id="email-field"
                    className="consumer-field"
                    label="Email"
                    hint="We never share it."
                    required
                    htmlFor="email-input"
                    error={withError === false ? undefined : 'Required'}
                >
                    <input id="email-input" />
                </FormFieldUnit>
            </Theme>
        );
    })
};

// Controls: the theme map (same `as any` cast rationale as Input.stories.tsx) plus the withError
// boolean, defaulted ON so the default story pins the data-invalid contract.
configureStoryControls(meta, { theme: SampleThemes, withError: true } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const FormField = asStory({
    args: { theme: 'none' },
    play: async () => {
        // The label is reachable by text ($dom.text) and carries the htmlFor + required channels.
        const label = await $dom.text('Email').element();
        await expect(label.textContent).toBe('Email');
        await expect(label.getAttribute('for')).toBe('email-input');
        await expect(label.getAttribute('data-required')).toBe('true');

        // Hint and error render as bare sibling nodes around the children.
        await expect((await $dom.text('never share').element()).textContent).toBe('We never share it.');
        await expect((await $dom.text('Required').element()).textContent).toBe('Required');

        // The container (label's parent) owns the id, the invalid marker and the consumer channels.
        const container = label.parentElement as HTMLDivElement;
        await expect(container.id).toBe('email-field');
        await expect(container.getAttribute('data-invalid')).toBe('true');
        await expect(container.className).toBe('consumer-field');
        // Structural layout is component-owned (Tabs precedent): the stacked column lands even
        // under 'none'; the gap is token-derived (padding / 4) and absent without a token.
        await expect(container.style.display).toBe('flex');
        await expect(container.style.flexDirection).toBe('column');
        await expect(container.style.gap).toBe('');

        // The wiring target exists in the children: a control with the matching id.
        await expect(document.querySelector('#email-input')?.tagName).toBe('INPUT');
    }
});

// Themed + error-cleared variant: the 'light' sample's primitives land through fieldStyle's
// derivation (stacked column, gap = base padding / 4) and data-invalid disappears once the error
// node is gone (withError false).
export const Themed = asStory({
    args: { theme: 'light', withError: false },
    play: async () => {
        const label = await $dom.text('Email').element();
        const container = label.parentElement as HTMLDivElement;
        await expect(container.style.display).toBe('flex');
        await expect(container.style.gap).toBe('0.25rem');
        await expect(container.getAttribute('data-invalid')).toBe(null);
        // The error node is gone entirely — no element in the canvas renders its text.
        await expect(document.body.textContent?.includes('Required')).toBe(false);
    }
});