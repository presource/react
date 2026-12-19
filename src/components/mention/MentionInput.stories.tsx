import { Meta } from '@storybook/react';
import React from 'react';
// Relative imports, not '@presource/react': MentionInput is not in the package barrel yet (the
// components barrel is owned elsewhere this task), and self-referencing the barrel would close an
// import cycle anyway — the same rationale as Button.tsx:2-3. Aliased like Button.stories.tsx
// aliases Button: this file's main story export takes the bare `MentionInput` name.
import { MentionInput as MentionInputUnit } from './MentionInput';
import type { MentionToken } from './types';
import { SampleThemes, Theme } from '../config';
import { asStory, asTestStory, configureStoryControls } from '@presource/test';
import { scriptPause } from '@presource/core';
import { expect } from 'storybook/test';

// ── Test harness helpers ────────────────────────────────────────────────────
// happy-dom has no layout engine: caret rects are all-zero, so the popup anchors element-wise
// (the documented fallback) and these helpers drive the editor with direct DOM manipulation plus
// dispatched events — the same technique the component's own caret code relies on.

// The canvas is the only attached subtree (Input.stories.tsx precedent), so document-level
// queries reach exactly this story's component.
const editorOf = (): HTMLElement => document.querySelector('[data-mention-input]') as HTMLElement;
const popupOf = (): HTMLElement => document.querySelector('[data-mention-popup]') as HTMLElement;

// Replaces the editor content and parks the caret at the end, then fires a native `input` event
// (React's onInput maps to it — verified in the T3C happy-dom probe). `settle` lets the act
// queue flush the resulting re-render before the caller asserts.
const type = async (editor: HTMLElement, text: string, settle = 15): Promise<void> => {
    editor.focus();
    editor.textContent = text;
    const node = editor.firstChild as Text;
    const range = document.createRange();
    range.setStart(node, text.length);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    await scriptPause(settle);
};

// Keydown with a settle pause after: the act queue does not guarantee a synchronous flush for
// every key path (Escape's close landed a tick late in the T3C probe), so callers await this.
const pressKey = async (editor: HTMLElement, key: string, settle = 15): Promise<void> => {
    editor.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await scriptPause(settle);
};

// onChange capture shared by the stories that assert payloads; each play resets it first.
const captured = { text: null as string | null, mentions: null as MentionToken[] | null };

// The sync source for the interaction stories.
const SYNC_SOURCE = ['Alice', 'Alicia', 'Bob'];

// Async source: every call parks a resolver so a play can answer lookups in a chosen order
// (the staleness story answers out of order on purpose).
const pending: Array<{ query: string; resolve: (labels: string[]) => void }> = [];
const asyncSource = (query: string) => new Promise<string[]>((resolve) => { pending.push({ query, resolve }); });

// This is configuration
const meta: Meta = {
    // Under 'Components/' like Button.stories.tsx.
    title: 'Presource/React/Components/MentionInput',
    // Setting the component
    component: React.memo(({ theme, ...rest }: any) => {
        // Dual resolution, same as Button.stories.tsx: control key or already-mapped object.
        const selected = typeof theme === 'string' ? SampleThemes[theme] : theme;
        return (
            <Theme theme={selected ?? {}}>
                <MentionInputUnit
                    {...rest}
                    onChange={(text: string, mentions: MentionToken[]) => { captured.text = text; captured.mentions = mentions; }}
                />
            </Theme>
        );
    }),
    // Meta-level args shared by every story: the sync source and a placeholder the first story
    // pins. Per-story args (AsyncSource, Truncation, DefaultTokens) override these.
    args: { source: SYNC_SOURCE, placeholder: 'Say hi' }
};

// Sample theme options for the control; same `as any` cast and rationale as Button.stories.tsx.
configureStoryControls(meta, { theme: SampleThemes } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render; the unstyled-contract story overrides it below.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook — trigger detection, popup open/close lifecycle, filtering, data-* publishing.
// Pins the UNSTYLED contract (editor style attribute null), hence the explicit 'none' arg over
// the 'light' default.
export const MentionInput = asStory({
    args: { theme: 'none' },
    play: async () => {
        captured.text = null;
        captured.mentions = null;
        const editor = editorOf();
        const popup = popupOf();

        // Closed by default: the popup node always exists and publishes data-state.
        await expect(popup.getAttribute('data-state')).toBe('closed');
        await expect(popup.style.display).toBe('none');
        // The editor publishes its contract attributes.
        await expect(editor.getAttribute('data-mention-input')).toBe('true');
        await expect(editor.getAttribute('data-placeholder')).toBe('Say hi');
        await expect(editor.getAttribute('aria-expanded')).toBe('false');
        // Un-themed: the editor carries no style attribute; the wrapper keeps its functional anchor.
        await expect(editor.getAttribute('style')).toBe(null);
        await expect((editor.parentElement as HTMLElement).style.position).toBe('relative');

        // Trigger detection: typing '@' opens the popup with the full list (empty query).
        await type(editor, '@');
        await expect(popup.getAttribute('data-state')).toBe('open');
        await expect(popup.style.display).toBe('');
        await expect(editor.getAttribute('aria-expanded')).toBe('true');
        // Caret rect is all-zero in happy-dom => element-anchored fallback (top/left 0).
        await expect(popup.style.top).toBe('0px');
        await expect(popup.style.left).toBe('0px');
        let options = popup.querySelectorAll('[data-mention-option]');
        await expect(options.length).toBe(3);
        await expect(options[0].getAttribute('data-index')).toBe('0');
        await expect(options[0].getAttribute('data-active')).toBe('true');
        await expect(options[0].getAttribute('aria-selected')).toBe('true');

        // Filter: case-insensitive contains on the label; index resets to 0 on query change.
        await type(editor, 'hello @al');
        options = popup.querySelectorAll('[data-mention-option]');
        await expect(options.length).toBe(2);
        await expect(options[0].textContent).toBe('Alice');
        await expect(options[1].textContent).toBe('Alicia');
        await expect(options[0].getAttribute('data-active')).toBe('true');
        await expect(options[1].getAttribute('data-active')).toBe(null);

        // Whitespace after the query ends the mention => closed.
        await type(editor, '@al ');
        await expect(popup.getAttribute('data-state')).toBe('closed');

        // Escape closes an open popup.
        await type(editor, '@al');
        await pressKey(editor, 'Escape');
        await expect(popup.getAttribute('data-state')).toBe('closed');

        // Caret leaves (blur) closes an open popup. Same act-flush settle as pressKey above.
        await type(editor, '@al');
        editor.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        await scriptPause(15);
        await expect(popup.getAttribute('data-state')).toBe('closed');
    }
});

// Storybook — Enter commits the highlighted row: chip insertion + exact onChange payload.
export const Commit = asTestStory(async () => {
    captured.text = null;
    captured.mentions = null;
    const editor = editorOf();
    const popup = popupOf();

    await type(editor, 'hi @al');
    await expect(popup.querySelectorAll('[data-mention-option]').length).toBe(2);

    // Enter commits the first row ('Alice'): '@al' becomes one atomic chip.
    await pressKey(editor, 'Enter');
    const chips = editor.querySelectorAll('[data-mention]');
    await expect(chips.length).toBe(1);
    await expect(chips[0].getAttribute('data-mention')).toBe('Alice');
    await expect(chips[0].getAttribute('data-mention-label')).toBe('Alice');
    await expect(chips[0].getAttribute('contenteditable')).toBe('false');
    await expect(chips[0].textContent).toBe('@Alice');
    await expect(editor.textContent).toBe('hi @Alice');
    await expect(popup.getAttribute('data-state')).toBe('closed');

    // The caret is parked immediately after the chip (commit's contract).
    const selection = window.getSelection();
    const caret = selection?.getRangeAt(0);
    await expect(caret?.startContainer).toBe(editor);
    await expect(editor.childNodes[(caret?.startOffset ?? 0) - 1]).toBe(chips[0]);

    // onChange: plain-text projection + token list, exact.
    await expect(captured.text).toBe('hi @Alice');
    await expect(captured.mentions).toEqual([{ id: 'Alice', label: 'Alice' }]);
});

// Storybook — Backspace with the caret immediately after a chip removes the whole chip.
export const Backspace = asTestStory(async () => {
    captured.text = null;
    captured.mentions = null;
    const editor = editorOf();

    await type(editor, '@al');
    await pressKey(editor, 'Enter'); // commit 'Alice'; caret parks after the chip
    await expect(editor.querySelectorAll('[data-mention]').length).toBe(1);

    await pressKey(editor, 'Backspace');
    await expect(editor.querySelectorAll('[data-mention]').length).toBe(0);
    await expect(editor.textContent).toBe('');
    await expect(captured.text).toBe('');
    await expect(captured.mentions).toEqual([]);
});

// Storybook — defaultValue decodes `trigger+label` runs against a SYNC source; unknown runs stay text.
export const DefaultTokens = asStory({
    args: { defaultValue: 'hi @Alice and @unknown' },
    play: async () => {
        const editor = editorOf();
        await expect(editor.textContent).toBe('hi @Alice and @unknown');
        const chips = editor.querySelectorAll('[data-mention]');
        await expect(chips.length).toBe(1);
        await expect(chips[0].getAttribute('data-mention')).toBe('Alice');
        await expect(chips[0].getAttribute('data-mention-label')).toBe('Alice');
        await expect(chips[0].textContent).toBe('@Alice');
    }
});

// Storybook — function source: debounce, loading note, and the staleness guard (answers resolved
// out of order; only the newest lookup may paint).
export const AsyncSource = asStory({
    args: { source: asyncSource, debounceMs: 10 },
    play: async () => {
        pending.length = 0;
        const editor = editorOf();
        const popup = popupOf();

        // Typing the trigger opens the popup immediately; the lookup is debounced.
        await type(editor, '@a', 5);
        await expect(pending.length).toBe(0);
        const loading = popup.querySelector('[data-mention-note="loading"]');
        await expect(loading?.textContent).toBe('Loading…');

        // After the debounce the lookup fires with the typed query.
        await scriptPause(30);
        await expect(pending.length).toBe(1);
        await expect(pending[0].query).toBe('a');

        // A second query supersedes the first lookup (same in-flight slot).
        await type(editor, '@b', 5);
        await scriptPause(30);
        await expect(pending.length).toBe(2);
        await expect(pending[1].query).toBe('b');

        // Resolve OUT of order: the stale 'Adam' answer must be dropped by the sequence guard,
        // the fresh 'Bob' answer must paint.
        pending[0].resolve(['Adam']);
        pending[1].resolve(['Bob']);
        await scriptPause(30);
        const options = popup.querySelectorAll('[data-mention-option]');
        await expect(options.length).toBe(1);
        await expect(options[0].textContent).toBe('Bob');
        await expect(popup.querySelector('[data-mention-note="loading"]')).toBe(null);
    }
});

// Storybook — maxVisible caps the rows and appends the truncation note.
export const Truncation = asStory({
    args: { source: ['Alpha', 'Alfred', 'Alex', 'Albert'], maxVisible: 2 },
    play: async () => {
        const editor = editorOf();
        const popup = popupOf();
        await type(editor, '@al');
        const options = popup.querySelectorAll('[data-mention-option]');
        await expect(options.length).toBe(2);
        await expect(options[0].textContent).toBe('Alpha');
        await expect(options[1].textContent).toBe('Alfred');
        const note = popup.querySelector('[data-mention-note="truncated"]');
        await expect(note?.textContent).toBe('Showing the first matches — type to narrow.');
    }
});

// Storybook — primitive derivation: the base borderColor/borderSize compose the editor's border
// (R5), the base background themes the popup (listStyle).
export const ThemeMerge = asStory({
    args: {
        // Individual properties (not shorthand) so the CSSOM round-trip is exact.
        theme: { borderColor: 'rgb(255, 0, 0)', borderSize: 0.125, background: 'rgb(0, 0, 128)' }
    },
    play: async () => {
        const editor = editorOf();
        await expect(editor.style.borderColor).toBe('rgb(255, 0, 0)');
        await expect(editor.style.borderWidth).toBe('0.125rem');
        await type(editor, '@');
        const popup = popupOf();
        await expect(popup.style.background).toBe('rgb(0, 0, 128)');
        // The functional anchor survives the merge.
        await expect(popup.style.position).toBe('absolute');
    }
});
