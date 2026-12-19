import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, NOT the '@presource/react' barrel like the sibling stories: this worker does
// not own the barrels (integration wiring is a later task), so the unit and the theme pieces come
// straight from their source files. Same components, same runtime — only the specifier differs.
import { SampleThemes, Theme } from '../config';
import { Checkbox as CheckboxUnit } from './Checkbox';
import { asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
import { useStateHook } from '../../hooks/local/state';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Input.stories.tsx.
    title: 'Presource/React/Components/Checkbox',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Input.stories.tsx: sample key ('light') or mapped ThemeConfig.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // Controlled demo: the story owns the checked value the way a consumer would — the
        // Checkbox publishes onChange(next) and the story re-renders with the new `checked`.
        const checked = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <CheckboxUnit
                    label="Agree"
                    className="consumer-checkbox"
                    checked={checked()}
                    onChange={(next) => checked(next)}
                />
                {/* Uncontrolled + indeterminate + disabled: seeds from defaultChecked, the
                    indeterminate DOM property is ref-set, and data-* publish the trio. */}
                <CheckboxUnit label="Maybe" defaultChecked indeterminate disabled />
            </Theme>
        );
    })
};

// Sample theme options for the control. Same `as any` cast and rationale as Input.stories.tsx:
// ControlList's plain-object arm types options as ReactNodeOptionList — a call-site gap only.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const Checkbox = asStory({
    args: { theme: 'none' },
    play: async () => {
        // $dom has no input selector (selector/dom.ts exposes button/node/text), so the controls are
        // reached through plain document queries; the canvas is the only subtree attached.
        const inputs = document.querySelectorAll('input');
        const agree = inputs[0] as HTMLInputElement;
        const maybe = inputs[1] as HTMLInputElement;

        // The label wraps the input (implicit association), and type is forced to 'checkbox'.
        await expect(agree.parentElement?.tagName).toBe('LABEL');
        await expect(agree.getAttribute('type')).toBe('checkbox');

        // Consumer channels pass through verbatim; un-themed contract => no style attribute at all.
        await expect(agree.className).toBe('consumer-checkbox');
        await expect(agree.getAttribute('style')).toBe(null);

        // data-checked starts 'false' (controlled off) ...
        await expect(agree.getAttribute('data-checked')).toBe('false');
        // ... and flips to 'true' after a click drives the story's state (onChange publishes next).
        // Native click(): happy-dom runs the checkbox activation behaviour (toggle + click event),
        // which is what React's ChangeEventPlugin listens for on checkboxes.
        agree.click();
        await expect(agree.getAttribute('data-checked')).toBe('true');

        // The second checkbox publishes its uncontrolled trio: checked from defaultChecked,
        // indeterminate ref-set as a DOM property AND mirrored as data-indeterminate, disabled
        // mirrored as data-disabled.
        await expect(maybe.getAttribute('data-checked')).toBe('true');
        await expect(maybe.indeterminate).toBe(true);
        await expect(maybe.getAttribute('data-indeterminate')).toBe('true');
        await expect(maybe.getAttribute('data-disabled')).toBe('true');
        await expect(maybe.getAttribute('style')).toBe(null);
    }
});

// Themed variant: the 'light' sample now carries the `checkbox` key (accentColor '#2563eb'), so the
// story picks it by key — the dual resolution maps it — pinning that the theme key lands under the
// consumer's style (consumer wins).
export const Themed = asStory({
    args: { theme: 'light' },
    play: async () => {
        const agree = document.querySelector('input') as HTMLInputElement;
        await expect(agree.style.accentColor).toBe('#2563eb');
    }
});