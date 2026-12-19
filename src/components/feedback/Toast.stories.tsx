import { Meta } from '@storybook/react';
import React, { act } from 'react';
import { SampleThemes, Theme, useStateHook } from '@presource/react';
import { asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect, fireEvent, screen } from 'storybook/test';
import { ToastProvider, ToastViewport, useToast } from './Toast';

// The story body lives BELOW the provider so useToast() reads it: three trigger buttons
// (sticky / timed / manual+dismiss) plus a log probe that records the onDismiss callback.
const ToastStory = () => {
    const toast = useToast();
    const manualId = useStateHook('');
    const log = useStateHook('');

    return (
        <>
            <button onClick={() => toast.show({ message: 'Sticky saved', tone: 'ok', durationMs: 0 })}>
                ShowSticky
            </button>
            <button
                onClick={() =>
                    toast.show({
                        message: 'Timed note',
                        tone: 'info',
                        durationMs: 1000,
                        onDismiss: () => log('dismissed:Timed note')
                    })
                }
            >
                ShowTimed
            </button>
            <button onClick={() => manualId(toast.show({ message: 'Manual note', tone: 'warn', durationMs: 0 }))}>
                ShowManual
            </button>
            <button onClick={() => toast.dismiss(manualId())}>DismissManual</button>
            <div>Log:{log()}</div>
            <ToastViewport />
        </>
    );
};

// This is configuration. `theme` args feed <Theme> (dual resolution, same as Button.stories.tsx:
// sample key or mapped ThemeConfig object) so the control styles every toast node by default and
// the ThemedToast story can still pin the `toast` key with its own inline config.
const meta: Meta = {
    title: 'Presource/React/Components/Toast',
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        return (
            <Theme theme={selected ?? {}}>
                <ToastProvider>
                    <ToastStory />
                </ToastProvider>
            </Theme>
        );
    })
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Resolve a toast's wrapper by its message text: the message renders directly inside the toast
// div, so closest('[data-state]') from any text node lands on that toast. Coerced to null so a
// missing toast asserts toBeNull() (the `?.` chain would otherwise yield undefined).
const toastOf = (message: string) =>
    (screen.queryByText(message)?.closest('[data-state]') as HTMLElement | null) ?? null;

// Force the act environment around act() calls: storybook forces IS_REACT_ACT_ENVIRONMENT on
// during its own render/unmount, but play() runs with it off, and act() without it only warns
// while still working. Same trick the runner uses (interaction-test.tsx unmountStoryCanvas).
const inAct = async (fn: () => void | Promise<void>) => {
    const previous = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    try {
        await act(async () => {
            await fn();
        });
    } finally {
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = previous;
    }
};

// Run fake timers under act so timer-driven setState (auto-dismiss, removal) flushes before the
// next synchronous query. Every timer step in these plays goes through here.
const advance = async (ms: number) => {
    // Async arrow so inAct's callback is typed Promise<void>: advanceTimersByTimeAsync itself
    // resolves VitestUtils, which the void-returning slot rejects (TS2322).
    await inAct(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });
};

// Click a trigger button under act: the click's setState flushes synchronously, so the toast is
// in the DOM by the time the click resolves.
const click = async (name: string) => {
    await inAct(() => {
        fireEvent.click(screen.getByRole('button', { name }));
    });
};

// Storybook
export const ToastFlow = asTestStory(async () => {
    vi.useFakeTimers();
    try {
        // Sticky toast: data-state/data-tone on the node, and the viewport is portaled to
        // document.body — its parentElement IS body (outside the story canvas).
        await click('ShowSticky');
        const viewport = document.querySelector('[data-toast-viewport]') as HTMLElement;
        await expect(viewport.parentElement).toBe(document.body);
        await expect(toastOf('Sticky saved')?.getAttribute('data-state')).toBe('open');
        await expect(toastOf('Sticky saved')?.getAttribute('data-tone')).toBe('ok');

        // Timed toast (durationMs 1000): open at 999ms, closed at exactly 1000ms — onDismiss has
        // fired by then (the log probe proves it) — and removed after the 200ms exit window.
        await click('ShowTimed');
        await advance(999);
        await expect(toastOf('Timed note')?.getAttribute('data-state')).toBe('open');
        await advance(1);
        await expect(toastOf('Timed note')?.getAttribute('data-state')).toBe('closed');
        await expect(screen.queryByText('Log:dismissed:Timed note')).toBeDefined();
        await advance(200);
        await expect(toastOf('Timed note')).toBeNull();

        // Manual dismiss path: show returns an id the story captured; dismiss flips it to closed
        // immediately (no timer wait), then the exit window drops it.
        await click('ShowManual');
        await expect(toastOf('Manual note')?.getAttribute('data-tone')).toBe('warn');
        await click('DismissManual');
        await expect(toastOf('Manual note')?.getAttribute('data-state')).toBe('closed');
        await advance(200);
        await expect(toastOf('Manual note')).toBeNull();

        // Viewport rendering: the sticky toast is still the only survivor, rendered in the same
        // portal container the timed/manual ones passed through.
        await expect(viewport.querySelectorAll('[data-state]').length).toBe(1);
    } finally {
        vi.useRealTimers();
    }
});

// StickyStays: durationMs 0 means NO auto-dismiss timer exists — 60s of fake time changes nothing.
export const StickyStays = asTestStory(async () => {
    vi.useFakeTimers();
    try {
        await click('ShowSticky');
        await advance(60_000);
        await expect(toastOf('Sticky saved')?.getAttribute('data-state')).toBe('open');
    } finally {
        vi.useRealTimers();
    }
});

// ThemedToast: the derived surface lands on every toast node (the theme styling channel), with
// an inline primitive config (borderColor + borderSize compose the border at render time, R5) so
// the pinned border is distinct from every sample's. The toned toast also carries its hue as a
// leading edge (the ok tone maps to colors.success): the left edge takes the hue while the other
// three keep the base border — assert the edges individually because the differing left edge
// makes the `border` shorthand read empty.
export const ThemedToast = asStory({
    args: { theme: { borderColor: 'red', borderSize: 0.125, colors: { success: '#15803d' } } },
    play: async () => {
        await click('ShowSticky');
        const toast = toastOf('Sticky saved');
        await expect(toast?.style.borderTop).toBe('0.125rem solid red');
        await expect(toast?.style.borderRight).toBe('0.125rem solid red');
        await expect(toast?.style.borderBottom).toBe('0.125rem solid red');
        // The 'ok' tone's success hue composes the leading edge at 4× the base border width.
        await expect(toast?.style.borderLeft).toBe('0.5rem solid #15803d');
    }
});