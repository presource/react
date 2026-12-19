import { Meta } from '@storybook/react';
import React from 'react';
// Button is aliased to ButtonUnit because this file's story export takes that name (the sibling
// stories name their story after the file: PrototypeButton.stories.tsx exports PrototypeButton).
import { Button as ButtonUnit, SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Flex.stories.tsx; collision-free if @reloaded/headless ever grows a
    // Button story — its button story owns 'React/Headless/Components/Clickable/Button', a different tree.
    title: 'Presource/React/Components/Button',
    // Setting the component: ONE button on the page, whose label is the story's own click count.
    component: React.memo(({ theme }: { theme?: any }) => {
        // The control's value resolves through the shared sample map (../config/theme.samples);
        // the default is the 'light' key (meta.args below). Tolerates both a select key ('light')
        // and an already-mapped ThemeConfig object, so any configureStoryControls control form
        // works. 'none' / an absent theme still yields the unstyled derivation — pin it from the
        // control, not from a second render.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // The component owns no state, so the click counter lives in the story — the same shape
        // @reloaded/headless consumers use useStateHook for (see hooks/local/state.stories.tsx).
        const counter = useStateHook(0);
        const clicks = counter();

        // `label` is the node's content AND its accessible name, so the counter reads as the button
        // relabelling itself: it starts as the plain 'Button' the prototype-bound factory binds
        // (see `button()` in ./Button), and every click widens it.
        const label = clicks === 0 ? 'Button' : `Button (clicked ${clicks})`;

        return (
            // Theme provides the selected sample json down the local context (../config/theme):
            // Button merges its primitive derivation underneath the consumer's own style prop.
            <Theme theme={selected ?? {}}>
                {/* Consumer-owned visuals: className + style are the only channels this component has. */}
                <ButtonUnit
                    label={label}
                    className="consumer-button"
                    style={{ display: 'inline-flex' }}
                    onClick={() => counter(counter() + 1)}
                />
            </Theme>
        );
    })
};

// Sample theme options for the control. Object form => configure.ts's default arm (lines 89-103):
// a select whose options are the map keys, labels map each key to itself, and `mapping` hands the
// selected ThemeConfig back to the story — hence the component above accepts key or object.
// The `as any` is a call-site type gap only: ControlList's plain-object arm is ReactNodeOptionList,
// and React 19 types make ThemeConfig's CSSProperties-valued `button` key not a ReactNode, while
// the runtime branch (typeSwitch default) accepts any plain map — configure.ts's ControlList and
// its member types are file-local, so there is no narrower export to cast to.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample is this (single) story's render; switch the control to 'none' to see the unstyled
// contract, to any other key to see that sample's primitives.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// The one Button story, on the default 'light' sample. The play pins the styling contract on that
// single node: the theme's primitives reach it through buttonStyle (themeUtils.ts) — base
// background/color, the border COMPOSED from borderColor + borderSize (R5), and base
// radius/padding/fontSize as rem numbers (0.5rem / 1rem / 1rem under the light sample) — while the
// consumer's own channels still land on top of that derivation: className verbatim, plus the one
// style property this story declares. (The precedence itself — consumer style beating a theme key
// of the same name — is pinned in config/theme.stories.tsx.) Then it clicks the button, which is
// the demo: the label is the accessible name, so each click re-queries the relabelled node.
export const Button = asStory({
    play: async () => {
        // Every storybook/test expect is declared async (Promise<void> matchers —
        // PromisifyObject in storybook/dist/test/index.d.ts), so each one is awaited
        // here: an unawaited assertion can settle after play() returns, which reads
        // as a false positive/negative in the runner.
        const styled = await $dom.button('Button').element();
        await expect(styled.className).toBe('consumer-button');

        // The six derived keys (background, color, border, borderRadius, padding, fontSize) with
        // the consumer's display on top. The padding is the MUI control pressure — half the base
        // token inline, half again block (0.25rem 0.5rem under the 1rem token). No exact
        // `style.length` pin here: happy-dom expands the composed `border` shorthand into its
        // longhands, so the count is meaningless — the unstyled-contract pin (length 1, no style
        // attribute) belongs to the stories that render with no theme keys at all (see
        // config/theme.stories.tsx).
        await expect(styled.style.display).toBe('inline-flex');
        await expect(styled.style.borderRadius).toBe('0.5rem');
        await expect(styled.style.fontSize).toBe('1rem');
        await expect(styled.style.padding).toBe('0.25rem 0.5rem');
        await expect(styled.style.border).toBe('0.0625rem solid #d1d5db');

        // Clicking drives the story's own counter, and the node re-renders under a new label —
        // which is why each click is queried by the name the button has AT THAT POINT.
        await $dom.button('Button').click();
        await expect((await $dom.button('Button (clicked 1)').element()).textContent).toBe(
            'Button (clicked 1)'
        );

        await $dom.button('Button (clicked 1)').click();
        await expect((await $dom.button('Button (clicked 2)').element()).textContent).toBe(
            'Button (clicked 2)'
        );

        // Still exactly one button on the page after the clicks.
        await expect(document.querySelectorAll('button').length).toBe(1);
    }
});
