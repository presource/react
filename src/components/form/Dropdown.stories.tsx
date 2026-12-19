import { Meta } from '@storybook/react';
import React from 'react';
// Dropdown is aliased to DropdownUnit because this file's story export takes that name (the sibling
// stories name their story after the file; same convention as Button.stories.tsx aliasing Button
// to ButtonUnit). It comes from the package barrel (Button.stories.tsx uses the same
// channel; the package-local vitest config aliases '@presource/react' to this package's own source).
import { Dropdown as DropdownUnit, SampleThemes, Theme } from '@presource/react';
import { $dom, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// The sample options the story renders through the `options` prop.
const sizeOptions = [
    { label: 'Small', value: 's' },
    { label: 'Medium', value: 'm' },
    { label: 'Large', value: 'l' }
];

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx; collision-free if @reloaded/headless ever grows
    // a Dropdown story — its tree owns 'React/Headless/Components/...'.
    title: 'Presource/React/Components/Dropdown',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object, so any configureStoryControls form works.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            // Theme provides the selected sample json down the local context (../config/theme):
            // Dropdown merges its primitive derivation underneath the consumer's own style prop.
            <Theme theme={selected ?? {}}>
                <DropdownUnit label="Size" options={sizeOptions} defaultValue="m" />
            </Theme>
        );
    })
};

// Sample theme options for the control. Same `as any` cast and rationale as Button.stories.tsx:
// ControlList's plain-object arm types options as ReactNodeOptionList, and ThemeConfig's
// CSSProperties-valued keys are not ReactNode — a call-site type gap only.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const Dropdown = asStory({
    args: { theme: 'none' },
    play: async () => {
        // The label wraps the select (implicit association), so its text IS the accessible name. Every
        // storybook/test expect is declared async (Promise<void> matchers), so each is awaited here —
        // an unawaited assertion can settle after play() returns (Button.stories.tsx rule). $dom.text
        // matched the wrap itself; the label's own text is its first text node, while its full
        // textContent additionally carries the select's option texts ('SizeSmallMediumLarge').
        const label = await $dom.text('Size').element();
        await expect(label.tagName).toBe('LABEL');
        await expect(label.firstChild?.textContent).toBe('Size');

        // $dom has no select selector (selector/dom.ts only exposes button/node/text), so the control
        // is reached through the plain document query; the canvas is the only subtree attached.
        const select = document.querySelector('select') as HTMLSelectElement;
        await expect(select.parentElement?.tagName).toBe('LABEL');

        // `options` renders exactly three <option> children, in order, with the declared values;
        // the defaultValue 'm' lands as the selected option.
        await expect(Array.from(select.options).map(option => option.value)).toEqual(['s', 'm', 'l']);
        await expect(select.value).toBe('m');

        // Un-themed contract: no consumer style and no theme key => no style attribute at all.
        await expect(select.getAttribute('style')).toBe(null);
    }
});

// Light-theme variant: per-story args pick the 'light' sample by key (the same resolution path the
// control takes), and the play pins what the themed render must show — controlStyle derives the
// select skin from the primitives (radius = base minus border width, half-base padding, base fontSize).
export const LightTheme = asStory({
    args: { theme: 'light' },
    play: async () => {
        // Same async-expect rule as the Dropdown story above.
        const select = document.querySelector('select') as HTMLSelectElement;
        await expect(select.style.borderRadius).toBe('0.4375rem');
        await expect(select.style.padding).toBe('0.5rem');
        await expect(select.style.fontSize).toBe('1rem');
    }
});