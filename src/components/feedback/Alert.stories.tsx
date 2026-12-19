import { Meta } from '@storybook/react';
import React from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, asStory, asTestStory } from '@presource/test';
import { expect, screen } from 'storybook/test';
import { Alert } from './Alert';

// Two alerts: an assertive dismissible one and a polite one carrying a CONSUMER style — the pair
// is what the ThemedAlert story uses to pin theme-vs-consumer precedence on the `alert` key.
const AlertStory = ({ theme }: { theme?: any }) => {
    const visible = useStateHook(true);

    return (
        <Theme theme={theme ?? {}}>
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

export default meta;

// Storybook
export const RolesAndTones = asTestStory(async () => {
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

// ThemedAlert — theme merge, consumer wins: the theme's `alert` key styles the unstyled alert
// (red), while the consumer's own style prop (green) overrides the same key on the second alert.
export const ThemedAlert = asStory({
    args: { theme: { alert: { color: 'red', border: '1px solid red' } } },
    play: async () => {
        const themed = await $dom.text('Warning text').element();
        await expect(themed.style.color).toBe('red');
        await expect(themed.style.border).toBe('1px solid red');

        const override = await $dom.text('Status text').element();
        await expect(override.style.color).toBe('green');
    }
});