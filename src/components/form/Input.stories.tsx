import { Meta } from '@storybook/react';
import React from 'react';
// Input is aliased to InputUnit because this file's story export takes that name (the sibling
// stories name their story after the file; same convention as Button.stories.tsx aliasing Button
// to ButtonUnit). It comes from the package barrel (Button.stories.tsx uses the same
// channel; the package-local vitest config aliases '@presource/react' to this package's own source).
import { Input as InputUnit, SampleThemes, Theme } from '@presource/react';
import { $user, asStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx; collision-free if @reloaded/headless ever grows
    // an Input story — its tree owns 'React/Headless/Components/...'.
    title: 'Presource/React/Components/Input',
    // ONE field on the page, driven by the two controls: `theme` picks the primitives and
    // `staticLabel` picks where the label lives. Every other combination is a control change, not a
    // second render (the single-node convention Button.stories.tsx / Message.stories.tsx use).
    component: React.memo(({ theme, staticLabel }: { theme?: any; staticLabel?: boolean }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object, so any configureStoryControls form works.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            // Theme provides the selected sample json down the local context (../config/theme):
            // Input merges its primitive derivation underneath the consumer's own style prop.
            <Theme theme={selected ?? {}}>
                <InputUnit
                    label="Email"
                    staticLabel={staticLabel}
                    placeholder="you@example.com"
                    defaultValue=""
                />
            </Theme>
        );
    })
};

// Sample theme options for the control. Same `as any` cast and rationale as Button.stories.tsx:
// ControlList's plain-object arm types options as ReactNodeOptionList, and ThemeConfig's
// CSSProperties-valued keys are not ReactNode — a call-site type gap only. `staticLabel` is the
// boolean arm: a checkbox whose value IS its default (configure.ts), false = the floating label;
// switch it to true to see the label stacked above the field instead.
configureStoryControls(meta, { theme: SampleThemes, staticLabel: false } as any);

// The object-map theme arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles the default render; 'none' keeps the empty config, where every structural
// default below still holds and only the skin disappears.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// The one Input story, on the 'light' sample with the default floating (Material) label. The play
// pins the whole contract on that single node: the accessible name still comes from the wrapping
// <label>; the field fills its container (the structural width:100% default, so it takes the
// maximum size its parent gives rather than the browser's ~20-character default) and carries
// controlStyle's light-sample skin (radius = base radius − border width = 0.4375rem, padding/2 =
// 0.5rem, base fontSize 1rem). The label then walks its three states — resting on the text line
// with the placeholder hidden so the two never compete, lifted onto the top edge in the small-font
// step (1 − 0.125) wearing the accent and the background notch chip while the field is focused, and
// still lifted but back to the base text color once the field holds a value and loses focus. Every
// storybook/test expect is declared async (Promise<void> matchers), so each is awaited here — an
// unawaited assertion can settle after play() returns (Button.stories.tsx rule).
export const Input = asStory({
    play: async () => {
        // The field is reached by its ACCESSIBLE NAME, which is the proof the wrapping <label>
        // still associates implicitly in floating mode (the label span sits beside the control).
        const input = screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement;
        // The label span and the field are queried through their hooks for the style pins ($dom.text
        // would resolve the wrapper <label>, which carries the same text).
        const labelNode = document.querySelector('[data-floating-label]') as HTMLElement;

        // Structural + derived skin.
        await expect(input.style.width).toBe('100%');
        await expect(input.style.borderRadius).toBe('0.4375rem');
        await expect(input.style.padding).toBe('0.5rem');
        await expect(input.style.fontSize).toBe('1rem');

        // Resting: centred on the field's own line, base fontSize, the control's inline padding so
        // the glyph lines up with the value — and no placeholder to compete with it.
        await expect(labelNode.getAttribute('data-state')).toBe('resting');
        await expect(labelNode.style.position).toBe('absolute');
        await expect(labelNode.style.top).toBe('50%');
        await expect(labelNode.style.transform).toBe('translateY(-50%)');
        await expect(labelNode.style.fontSize).toBe('1rem');
        await expect(labelNode.style.paddingLeft).toBe('0.5rem');
        await expect(input.placeholder).toBe('');

        // Focused: lifted onto the top border edge, small, accent-colored, background chip punching
        // the line — and the placeholder is free to show. The field's own composed border re-tints
        // to the accent too (controlFocusStyle — the MUI outlined-field focus ring).
        await $user.click(input);
        await expect(labelNode.getAttribute('data-state')).toBe('floated');
        await expect(labelNode.style.top).toBe('0px');
        await expect(labelNode.style.fontSize).toBe('0.875rem');
        await expect(labelNode.style.color).toBe('#2563eb');
        await expect(labelNode.style.background).toBe('#ffffff');
        await expect(labelNode.style.paddingLeft).toBe('0.25rem');
        await expect(input.placeholder).toBe('you@example.com');
        await expect(input.style.borderColor).toBe('#2563eb');

        // Typed into, then left: still lifted because the field is FILLED, and no longer accent —
        // the accent belongs to focus alone.
        await $user.type(input, 'me');
        await $user.tab();
        await expect(input.value).toBe('me');
        await expect(labelNode.getAttribute('data-state')).toBe('floated');
        await expect(labelNode.style.color).toBe('#111827');
    }
});
