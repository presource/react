import { Meta } from '@storybook/react';
import React from 'react';
// MessageUnit alias: this file's single story export takes the name `Message` (file-name
// convention), which would shadow the component import (same rule as Button.stories.tsx).
import { SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';
import { Message as MessageUnit } from './Message';

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Message',
    // ONE message on the page, driven entirely by the two controls: `theme` picks the primitives,
    // `variant` picks the tint. Every other combination is a control change, not a second render
    // (the same single-node convention Button.stories.tsx uses).
    component: React.memo(({ theme, variant }: { theme?: any; variant?: any }) => {
        // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
        // ('light') or an already-mapped ThemeConfig object.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // The component owns no state, so the dismiss visibility lives in the story — the same
        // useStateHook shape Button.stories.tsx uses for its click counter.
        const visible = useStateHook(true);

        return (
            <Theme theme={selected ?? {}}>
                {/* role='alert' is the assertive live region a warning is; the consumer's own
                    channels (className + one style property) ride on top of the derivation. */}
                {visible() && (
                    <MessageUnit
                        variant={variant}
                        role="alert"
                        className="consumer-message"
                        style={{ fontWeight: 'bold' }}
                        onDismiss={() => visible(false)}
                    >
                        Message text
                    </MessageUnit>
                )}
            </Theme>
        );
    })
};

// Controls. `theme` is the shared sample map: object form => configure.ts's default arm (a select
// whose options are the map keys, `mapping` handing the ThemeConfig back to the story), hence the
// component above accepts key or object. The `as any` is the same call-site type gap as
// Button.stories.tsx. `variant` is the five-value select, written in the already-normalised form
// so it can carry its own default — the array arm would take the FIRST entry as default, and
// 'neutral' (the untinted surface) demos less than a tinted variant does.
configureStoryControls(meta, {
    theme: SampleThemes,
    variant: { default: 'warning', options: ['neutral', 'info', 'success', 'warning', 'error'], control: 'select' }
} as any);

// The object-map theme arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles the default render; switch the control to 'none' to see the unstyled
// contract, to any other key to see that sample's primitives.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// The one Message story, on the default 'light' sample with the 'warning' variant. The play pins
// both halves of the skin: the theme's primitives through messageStyle's surface (background, the
// border COMPOSED from borderColor + borderSize, radius/padding/fontSize as rem — R4/R5), and the
// variant's OWN style on top (colors.warning as the text color and as a leading borderLeft at the
// base border width). The consumer's channels land last (className verbatim, the one style
// property this story declares; consumer-over-theme precedence itself belongs to
// config/theme.stories.tsx). No exact `style.length` pin anywhere: happy-dom expands the composed
// `border` shorthand into longhands, so the count is meaningless — and the unstyled-contract pin
// (a bare node carrying no style attribute) belongs to config/theme.stories.tsx too — Message owns
// structural layout, so its node always carries the row defaults. The story ends by clicking the ×
// marker, which unmounts the message through the story's own render guard.
export const Message = asStory({
    play: async () => {
        // Every storybook/test expect is declared async, so each one is awaited here (an
        // unawaited assertion can settle after play() returns — Button.stories.tsx's note).
        // getByRole doubles as the role='alert' pin and the node handle.
        const node = screen.getByRole('alert');
        await expect(node.getAttribute('data-variant')).toBe('warning');
        await expect(node.className).toBe('consumer-message');
        await expect(node.style.fontWeight).toBe('bold');

        // The theme surface.
        await expect(node.style.background).toBe('#ffffff');
        await expect(node.style.borderRadius).toBe('0.5rem');
        await expect(node.style.padding).toBe('1rem');
        await expect(node.style.fontSize).toBe('1rem');

        // The variant's own style, composed from the light sample's colors.warning: tinted text and
        // a leading edge at the BASE borderSize, over the surface's own grey border.
        await expect(node.style.color).toBe('#b45309');
        await expect(node.style.borderLeft).toBe('0.0625rem solid #b45309');

        // The dismiss marker: the bare × glyph (its accessible name is the aria-label, not the
        // text) carrying the data-message-dismiss hook, LAST in the row and pushed to the trailing
        // edge by the structural layout, which holds under every theme including 'none'.
        const dismiss = await $dom.button('Dismiss Message').element();
        await expect(dismiss.getAttribute('data-message-dismiss')).toBe('true');
        await expect(dismiss.textContent).toBe('\u00d7');
        await expect(node.style.display).toBe('flex');
        await expect(dismiss.style.marginLeft).toBe('auto');
        // No edge, on every theme: the reset zeroes the border WIDTH (never a `border`/'none'
        // string, R5), so the UA button box never paints — no theme key reaches this node.
        await expect(dismiss.style.borderWidth).toBe('0rem');
        await expect(node.lastElementChild).toBe(dismiss);

        // Dismiss: clicking the marker drops the message (the click is LAST — the node is gone
        // after it, and with it the story's demo state).
        await dismiss.click();
        await expect(screen.queryByRole('alert')).toBeNull();
    }
});
