import { Meta } from '@storybook/react';
import React from 'react';
// HeadlessButton is aliased because this file's story export takes that name (the sibling stories
// name their story after the file: PrototypeButton.stories.tsx exports PrototypeButton).
import { headlessButton, HeadlessButton as HeadlessButtonUnit, SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';

// Prototype factory bound with the reference's default label, exactly as @reloaded/headless's
// headlessButton is. Called with no overrides, so the bound label is what renders.
const PrototypeHeadlessButton = headlessButton();

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Flex.stories.tsx; collision-free if @reloaded/headless ever grows a
    // Button story — its button story owns 'React/Headless/Components/Clickable/Button', a different tree.
    title: 'Presource/React/Components/Button',
    // Setting the component
    component: React.memo(({ theme }: { theme?: any }) => {
        // The control's value resolves through the shared sample map (../config/theme.samples);
        // 'none' or an absent theme keeps the unstyled headless contract the HeadlessButton play
        // pins. Tolerates both a select key ('light') and an already-mapped ThemeConfig object,
        // so any configureStoryControls control form works.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // The headless node owns no state, so the click counter lives in the story — the same shape
        // @reloaded/headless consumers use useStateHook for (see hooks/local/state.stories.tsx).
        const counter = useStateHook(0);

        return (
            // Theme provides the selected sample json down the local context (../config/theme):
            // HeadlessButton merges its `button` key underneath the consumer's own style prop.
            <Theme theme={selected ?? {}}>
                {/* Consumer-owned visuals: className + style are the only channels this component has. */}
                <HeadlessButtonUnit
                    label={`Clicked ${counter()}`}
                    className="consumer-button"
                    style={{ display: 'inline-flex' }}
                    onClick={() => counter(counter() + 1)}
                />
                <PrototypeHeadlessButton />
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

export default meta;

// Storybook
export const HeadlessButton = asTestStory(async () => {
    // The consumer's class and style land on the node verbatim, and nothing else is added: exactly
    // one declared style property (display), which is the story's, not the component's.
    // Every storybook/test expect is declared async (Promise<void> matchers —
    // PromisifyObject in storybook/dist/test/index.d.ts), so each one is awaited
    // here: an unawaited assertion can settle after play() returns, which reads
    // as a false positive/negative in the runner.
    const styled = await $dom.button('Clicked 0').element();
    await expect(styled.className).toBe('consumer-button');
    await expect(styled.style.display).toBe('inline-flex');
    await expect(styled.style.length).toBe(1);

    // The prototype-bound button renders the bound default label and carries no class or style at all.
    const prototype = await $dom.button('Headless Button').element();
    await expect(prototype.className).toBe('');
    await expect(prototype.getAttribute('style')).toBe(null);

    // The label is the accessible name, so clicking drives the story's own counter and re-renders.
    await $dom.button('Clicked 0').click();
    await $dom.button('Clicked 1').click();
});

// Light-theme variant: per-story args pick the 'light' sample by key (the same resolution path the
// control takes), and the play pins what the themed render must show — React turns the numeric
// borderRadius/fontSize into px on the DOM, and the consumer's display still rides on top because
// HeadlessButton merges the theme's `button` key underneath its own style prop (Button.tsx:35-36).
export const LightTheme = asStory({
    args: { theme: 'light' },
    play: async () => {
        // Same async-expect rule as the HeadlessButton story above.
        const styled = await $dom.button('Clicked 0').element();
        // The consumer's own display survives (it wins the merge) and the theme's keys land.
        await expect(styled.style.display).toBe('inline-flex');
        await expect(styled.style.borderRadius).toBe('6px');
        await expect(styled.style.fontSize).toBe('14px');
        await expect(styled.style.padding).toBe('6px 12px');
    }
});
