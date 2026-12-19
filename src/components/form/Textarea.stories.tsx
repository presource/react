import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, NOT the '@presource/react' barrel like the sibling stories: this worker does
// not own the barrels (integration wiring is a later task), so the unit and the theme pieces come
// straight from their source files. Same components, same runtime — only the specifier differs.
import { SampleThemes, Theme } from '../config';
import { Textarea as TextareaUnit } from './Textarea';
import { $user, asStory, asTestStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
import { useStateHook } from '../../hooks/local/state';

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Input.stories.tsx.
    title: 'Presource/React/Components/Textarea',
    // Setting the component
    component: React.memo(({ theme, autoGrow, maxRows, lineHeight }: {
        theme?: any;
        autoGrow?: boolean;
        maxRows?: number;
        lineHeight?: string;
    }) => {
        // Dual resolution, same as Input.stories.tsx: sample key ('light') or mapped ThemeConfig.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;

        // Controlled value so the refit-on-external-value effect has something to chase.
        const value = useStateHook('');

        return (
            <Theme theme={selected ?? {}}>
                <TextareaUnit
                    label="Notes"
                    className="consumer-textarea"
                    autoGrow={autoGrow}
                    maxRows={maxRows}
                    style={lineHeight !== undefined ? { lineHeight } : undefined}
                    value={value()}
                    onChange={(event) => value(event.target.value)}
                />
            </Theme>
        );
    })
};

// Controls: theme map (same `as any` cast rationale as Input.stories.tsx) plus the autoGrow
// boolean, defaulted ON so the default story exercises the height math; maxRows/lineHeight are
// picked per-story through args without registering their own controls. The theme default is set
// right below (the object-map arm carries no `default`).
configureStoryControls(meta, { theme: SampleThemes, autoGrow: true } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the Plain variant below overrides it to pin the
// unstyled contract.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// happy-dom never lays out, so scrollHeight is always 0 (Element.js keeps it at 0). Stub it on
// the element instance for the height assertions — the component reads el.scrollHeight on every
// refit, so the instance property is exactly the "content height" the browser would report.
const stubScrollHeight = (el: HTMLTextAreaElement, height: number) => {
    Object.defineProperty(el, 'scrollHeight', { value: height, configurable: true });
};

// Storybook
export const Textarea = asTestStory(async () => {
    // No textarea selector in $dom (selector/dom.ts exposes button/node/text) — plain query; the
    // canvas is the only subtree attached. The label wraps the field (family convention).
    const el = document.querySelector('textarea') as HTMLTextAreaElement;
    await expect(el.parentElement?.tagName).toBe('LABEL');
    await expect(el.getAttribute('data-autosize')).toBe('true');
    await expect(el.className).toBe('consumer-textarea');

    // Height math on input: with content height stubbed to 240px, typing drives style.height to
    // '240px' (collapse-to-auto then scrollHeight write-back, the AutoGrowTextarea concept).
    stubScrollHeight(el, 240);
    await $user.type(el, 'hello');
    await expect(el.style.height).toBe('240px');
});

// Clamped variant: maxRows caps the grown height at maxRows * lineHeight. The line height rides
// the consumer's inline style ('20px'), which the clamp reads inline-first — 300px of content
// clamps to 2 * 20 = 40px.
export const Clamped = asStory({
    args: { maxRows: 2, lineHeight: '20px' },
    play: async () => {
        const el = document.querySelector('textarea') as HTMLTextAreaElement;
        stubScrollHeight(el, 300);
        await $user.type(el, 'x');
        await expect(el.style.height).toBe('40px');
    }
});

// Passthrough variant: autoGrow off => no data-autosize and no component-written style at all
// (explicit 'none' over the 'light' default, no lineHeight arg => style attribute stays null).
export const Plain = asStory({
    args: { autoGrow: false, theme: 'none' },
    play: async () => {
        const el = document.querySelector('textarea') as HTMLTextAreaElement;
        await expect(el.getAttribute('data-autosize')).toBe(null);
        await expect(el.getAttribute('style')).toBe(null);
    }
});