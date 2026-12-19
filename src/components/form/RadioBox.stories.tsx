import { Meta } from '@storybook/react';
import React from 'react';
// RadioBox is aliased to RadioBoxUnit because this file's story export takes that name (the sibling
// stories name their story after the file; same convention as Button.stories.tsx aliasing Button
// to ButtonUnit). It comes from the package barrel (Button.stories.tsx uses the same
// channel; the package-local vitest config aliases '@presource/react' to this package's own source).
import { RadioBox as RadioBoxUnit, SampleThemes, Theme } from '@presource/react';
import { $dom, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx; collision-free if @reloaded/headless ever grows
    // a RadioBox story — its tree owns 'React/Headless/Components/...'.
    title: 'Presource/React/Components/RadioBox',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object, so any configureStoryControls form works.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            // Theme provides the selected sample json down the local context (../config/theme):
            // RadioBox merges its primitive derivation underneath the consumer's own style prop.
            <Theme theme={selected ?? {}}>
                <RadioBoxUnit label="Alpha" name="greek" value="alpha" defaultChecked />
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
export const RadioBox = asStory({
    args: { theme: 'none' },
    play: async () => {
        // The label wraps the input (implicit association), so its text IS the accessible name. Every
        // storybook/test expect is declared async (Promise<void> matchers), so each is awaited here —
        // an unawaited assertion can settle after play() returns (Button.stories.tsx rule).
        const label = await $dom.text('Alpha').element();
        await expect(label.textContent).toBe('Alpha');

        // $dom has no input selector (selector/dom.ts only exposes button/node/text), so the control
        // is reached through the plain document query; the canvas is the only subtree attached.
        const input = document.querySelector('input') as HTMLInputElement;
        // `type` is forced to 'radio' after the spread; name/value/checked flow through the props.
        await expect(input.getAttribute('type')).toBe('radio');
        await expect(input.getAttribute('name')).toBe('greek');
        await expect(input.getAttribute('value')).toBe('alpha');
        await expect(input.checked).toBe(true);
        // The wrap is what makes the label the implicit association: the input sits inside it.
        await expect(input.parentElement?.tagName).toBe('LABEL');

        // Un-themed contract: no consumer style and no theme key => no style attribute at all.
        await expect(input.getAttribute('style')).toBe(null);
    }
});

// Light-theme variant: per-story args pick the 'light' sample by key (the same resolution path the
// control takes), and the play pins what the themed render must show — the accentColor primitive
// lands on the input via accentStyle's derivation.
export const LightTheme = asStory({
    args: { theme: 'light' },
    play: async () => {
        // Same async-expect rule as the RadioBox story above.
        const input = document.querySelector('input') as HTMLInputElement;
        await expect(input.style.accentColor).toBe('#2563eb');
    }
});