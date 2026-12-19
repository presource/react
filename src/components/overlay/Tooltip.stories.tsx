import { Meta } from '@storybook/react';
import React from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, $user, asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
// Direct sibling import — the overlay family is not in the package barrel yet.
import { Tooltip as TooltipUnit } from './Tooltip';
import { OverlaySampleThemes } from './overlay.samples';

// The tooltip node portals to document.body, outside the canvas-scoped $dom/$screen queries.
const tooltipNode = () => document.querySelector('[role="tooltip"]') as HTMLElement;

// Poll until `check` holds (real timers — the runner's 30s per-story timeout covers the waits).
// Used for the hide transitions, where there is no findBy-style poller for "gone".
const pollUntil = async (check: () => boolean, timeoutMs = 3000) => {
    const start = Date.now();
    while (!check()) {
        if (Date.now() - start > timeoutMs) throw new Error('pollUntil timed out');
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Tooltip',
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                {/* delayMs 20 keeps the delay observable (synchronous hidden check) without making
                    the story slow; the default 300 is pinned by the contract, not the runtime. */}
                <TooltipUnit content="Tooltip content" delayMs={20}>
                    <button>Hover me</button>
                </TooltipUnit>
            </Theme>
        );
    })
};

configureStoryControls(meta, { theme: OverlaySampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook
export const Tooltip = asTestStory(async () => {
    // Closed at mount: role="tooltip" node exists via the portal with data-state="closed" + hidden.
    await expect(tooltipNode().getAttribute('data-state')).toBe('closed');
    await expect(tooltipNode().hidden).toBe(true);

    // Hover schedules the show after delayMs — synchronously after the hover it is still hidden.
    const trigger = await $dom.button('Hover me').element();
    await $user.hover(trigger);
    await expect(tooltipNode().hidden).toBe(true);

    // ...and appears once the delay elapses, with the exact content.
    await pollUntil(() => !tooltipNode().hidden);
    await expect(tooltipNode().getAttribute('data-state')).toBe('open');
    await expect(tooltipNode().textContent).toBe('Tooltip content');

    // Leaving hides immediately (no hide delay in the contract). A manual mouseout with an
    // outside relatedTarget is the deterministic way to synthesize React's onMouseLeave: every
    // $user property access builds a FRESH userEvent instance (verification/constant/user.ts), so
    // a second $user.hover(body) carries no pointer history and dispatches no mouseout on the
    // previously hovered trigger.
    trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
    await pollUntil(() => tooltipNode().hidden === true);
    await expect(tooltipNode().getAttribute('data-state')).toBe('closed');

    // The focus path shows it too (focus+hover are both trigger events per the contract).
    trigger.focus();
    await pollUntil(() => !tooltipNode().hidden);
    await expect(tooltipNode().getAttribute('data-state')).toBe('open');

    // Blur hides.
    trigger.blur();
    await pollUntil(() => tooltipNode().hidden === true);
    await expect(tooltipNode().getAttribute('data-state')).toBe('closed');
});

// Primitive derivation: the light sample's base tokens land through tooltipStyle; the consumer's
// style prop wins conflicts.
export const ThemeMerge = asStory({
    args: { theme: 'light' },
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                <TooltipUnit content="Themed tooltip" delayMs={0} style={{ fontSize: 20 }}>
                    <button>Hover me</button>
                </TooltipUnit>
            </Theme>
        );
    }),
    play: async () => {
        // delayMs 0 shows synchronously — no polling needed.
        await $user.hover(await $dom.button('Hover me').element());
        await expect(tooltipNode().hidden).toBe(false);

        const tip = tooltipNode();
        // Derived keys land (the tooltip's fontSize is the small-font step under the base 1rem);
        // the consumer's fontSize 20 wins over the derivation.
        await expect(tip.style.background).toBe('#ffffff');
        await expect(tip.style.color).toBe('#111827');
        await expect(tip.style.padding).toBe('0.5rem');
        await expect(tip.style.fontSize).toBe('20px');
        await expect(tip.textContent).toBe('Themed tooltip');
    }
});
