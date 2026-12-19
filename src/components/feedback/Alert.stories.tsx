import { Meta } from '@storybook/react';
import React from 'react';
import { SampleThemes, Theme, useStateHook } from '@presource/react';
import { $dom, asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect, screen } from 'storybook/test';
import { Alert } from './Alert';

// Two alerts: an assertive dismissible one and a polite one carrying a CONSUMER style — the pair
// is what the ThemedAlert story uses to pin theme-vs-consumer precedence on the `alert` key.
const AlertStory = ({ theme }: { theme?: any }) => {
    const visible = useStateHook(true);

    // Dual resolution, same as Button.stories.tsx: the control's value is either a sample key
    // ('light') or an already-mapped ThemeConfig object.
    const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

    return (
        <Theme theme={selected ?? {}}>
            {visible() && (
                <Alert tone="warn" role="alert" onDismiss={() => visible(false)}>
                    Warning text
                </Alert>
            )}
            <Alert tone="ok" style={{ color: 'green' }}>
                Status text
            </Alert>
        </Theme>
    );
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Alert',
    component: React.memo(({ theme }: { theme?: any }) => <AlertStory theme={theme} />)
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — pins the UNSTYLED contract, hence the explicit 'none' arg over the 'light' default.
export const RolesAndTones = asStory({
    args: { theme: 'none' },
    play: async () => {
        // role defaults to 'status'; 'alert' renders when asked. Both carry data-tone.
        const assertive = screen.getByRole('alert');
        await expect(assertive.getAttribute('data-tone')).toBe('warn');
        const polite = screen.getByRole('status');
        await expect(polite.getAttribute('data-tone')).toBe('ok');

        // Unstyled-by-default: the alert without a consumer style has NO style attribute; the one with
        // `style={{ color: 'green' }}` carries exactly that one property.
        await expect(assertive.getAttribute('style')).toBe(null);
        await expect(polite.style.color).toBe('green');
        await expect(polite.style.length).toBe(1);
    }
});

// Dismiss: the onDismiss prop renders a Dismiss button; clicking it removes the alert (the story's
// own state), leaving the status alert untouched.
export const Dismiss = asTestStory(async () => {
    const dismissButton = await $dom.button('Dismiss Alert').element();
    await dismissButton.click();

    await expect(screen.queryByRole('alert')).toBeNull();
    await expect(screen.queryByText('Warning text')).toBeNull();
    await expect(screen.queryByText('Status text')).toBeDefined();
});

// ThemedAlert — primitive derivation, consumer wins: the theme's base tokens (color red + a
// borderColor/borderSize pair composing the border at render time, R5) style the unstyled alert,
// while the consumer's own style prop (green) overrides the same key on the second alert.
export const ThemedAlert = asStory({
    args: { theme: { color: 'red', borderColor: 'red', borderSize: 1 } },
    play: async () => {
        const themed = await $dom.text('Warning text').element();
        await expect(themed.style.color).toBe('red');
        await expect(themed.style.border).toBe('1rem solid red');

        const override = await $dom.text('Status text').element();
        await expect(override.style.color).toBe('green');
    }
});