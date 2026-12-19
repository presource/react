// components/mention/MentionInput.tsx — the unified rich-text mention input for @presource/react.
//
// Unifies the repo's two mention-in-editor variants (the loadscript harness composer's @/# caret
// popup and underload/react's UniversalTextBox "@" file chips) into one unstyled component. The
// combobox family (plain-input dropdown suggestions) is a DIFFERENT component (Autosuggest) and is
// deliberately not merged here.
//
// INTERNAL MODEL (the encoding contract)
// --------------------------------------
// The editor is a contentEditable div whose children the BROWSER mutates, so React never owns its
// children: content is text nodes plus atomic chip spans built with raw DOM APIs. A chip is
//   <span contenteditable="false" data-mention="<id>" data-mention-label="<label>">…</span>
// whose body defaults to the plain text `trigger+label`; with `renderMention` the returned React
// node is flattened through react-dom/server's renderToStaticMarkup into chip.innerHTML.
//
// Serialization (every onChange): walk the editor in document order — text nodes contribute their
// text, <br> contributes "\n", a chip contributes `trigger+label`. So `text` is the plain-text
// projection where mentions read as `@Alice`, and `mentions` is the committed tokens in DOM order.
// Tokens come from plain-string sources, so a token is { id: label, label }; only id+label survive
// the DOM round trip (chip attributes), and `data` is consumer-side rehydration territory.
//
// defaultValue decodes at mount: each `trigger+non-whitespace-run` whose run exactly matches a
// label in a SYNC string[] source becomes a chip; unmatched runs (and everything under an async
// source, where no label set is known at mount) stay plain text. onChange's `text` projection
// therefore round-trips back through defaultValue.
//
// STYLING CONTRACT
// ---------------
// No emotion/CSS files/classes. Visuals arrive via the Theme: the editor derives from the theme
// PRIMITIVES via controlStyle and the popup via listStyle (no mention/mentionList keys, R1).
// Functional layout the component must own (popup anchoring) is inline: wrapper position:relative,
// popup position:absolute at caret-anchored top/left, popup display:none while closed. State is published as data attributes: the popup
// always exists with data-state="open|closed"; rows are data-mention-option with data-index and
// data-active="true" on the highlighted row; notes are data-mention-note="loading|empty|error|
// truncated". The editor publishes data-mention-input, data-placeholder, aria-expanded.
//
// BEHAVIOR (mirrors the accepted family contract)
// -----------------------------------------------
// Typing `trigger` opens the popup anchored under the caret — falling back to element-anchored
// (top/left 0) when the caret rect is all-zero, which is what happy-dom/jsdom report. Filter is
// case-insensitive contains on the label; any query change resets the highlighted index to 0.
// FUNCTION sources resolve through `debounceMs` (default 150) with a sequence guard that drops
// stale answers and an AbortController that aborts the previous lookup on re-arm and close; sync
// arrays resolve immediately. ArrowUp/Down CLAMP (no wrap — the harness variant wraps; this is the
// pinned contract), Enter/Tab commits the highlighted row, Escape closes, whitespace inside the
// query or a blur closes. Commit replaces `trigger+query` with the atomic chip and parks the caret
// after it. Backspace with the caret immediately after a chip removes the whole chip.
// maxVisible (default 100) caps the rows and appends the truncation note.
//
// FOLLOW-UP (out of scope, noted): UniversalTextBox's image-paste chips (blob URLs + preview
// modal) are not part of this component.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useReferenceHook, useStateHook } from '../../hooks';
import { controlStyle, listStyle, useTheme } from '../config';
import type { MentionInputProps, MentionToken } from './types';

// Defaults pinned by the public contract.
const DEFAULT_TRIGGER = '@';
const DEFAULT_DEBOUNCE_MS = 150;
const DEFAULT_MAX_VISIBLE = 100;

// Note-row copy. Kept as constants so the stories can assert the exact strings.
const LOADING_NOTE = 'Loading…';
const EMPTY_NOTE = 'No matches';
const TRUNCATED_NOTE = 'Showing the first matches — type to narrow.';

// The active mention: where the `trigger` sits in the DOM plus the query typed after it, and the
// popup's wrapper-relative caret-anchored position.
type MentionPopupState = {
    anchor: { container: Node; offset: number };
    query: string;
    top: number;
    left: number;
};

// Current caret range when it is inside `editor`, else null. Shared shape with the UniversalTextBox
// seed (packages/underload/react/src/components/input/UniversalTextBox.tsx getCaretRange).
const caretRangeIn = (editor: HTMLElement | null): Range | null => {
    const selection = window.getSelection();
    if (!editor || selection === null || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.startContainer)) return null;
    return range;
};

// Escapes the trigger for interpolation into the decode RegExp ('@', '#', '.', etc. all safe).
const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Builds the atomic chip. contenteditable=false makes caret and Backspace treat the span as one
// character. data-mention carries the id, data-mention-label the label — the serialization pair.
const createChip = (trigger: string, token: MentionToken<any>, renderMention?: (token: MentionToken<any>) => React.ReactNode): HTMLSpanElement => {
    const chip = document.createElement('span');
    chip.setAttribute('data-mention', String(token.id));
    chip.setAttribute('data-mention-label', token.label);
    chip.setAttribute('contenteditable', 'false');
    if (renderMention) {
        // The chip lives in raw DOM land; the consumer's React node is flattened to markup once,
        // at creation. Consumers own whatever markup comes out (same trust level as the rest of
        // their render output).
        chip.innerHTML = renderToStaticMarkup(<>{renderMention(token)}</>);
    } else {
        chip.textContent = `${trigger}${token.label}`;
    }
    return chip;
};

// Walks the editor and produces the onChange projection: text with chips as `trigger+label`, plus
// the committed tokens in DOM order. Plain index loops everywhere — this package's tsconfig lib
// list omits es2015.core, so forEach/includes-style helpers on NodeList are not type-safe here.
const serialize = (
    root: HTMLElement,
    trigger: string
): { text: string; mentions: MentionToken<any>[] } => {
    const parts: string[] = [];
    const mentions: MentionToken<any>[] = [];
    const walk = (node: Node): void => {
        for (let i = 0; i < node.childNodes.length; i++) {
            const child = node.childNodes[i];
            if (child.nodeType === Node.TEXT_NODE) {
                parts.push(child.textContent ?? '');
                continue;
            }
            if (!(child instanceof HTMLElement)) continue;
            if (child.hasAttribute('data-mention')) {
                parts.push(`${trigger}${child.getAttribute('data-mention-label') ?? ''}`);
                mentions.push({
                    id: child.getAttribute('data-mention') as any,
                    label: child.getAttribute('data-mention-label') ?? ''
                });
                continue;
            }
            if (child.tagName === 'BR') {
                parts.push('\n');
            }
            // Block elements (browsers wrap lines in <div>/<p>) contribute a newline boundary.
            if (child.tagName === 'DIV' || child.tagName === 'P') parts.push('\n');
            walk(child);
        }
    };
    walk(root);
    return { text: parts.join(''), mentions };
};

// The generic component body. Exported through React.memo below with a cast that restores the
// generic signature (React.memo's typing erases it to the constraint).
const MentionInputUnit = <V = string,>(props: MentionInputProps<V>): React.ReactElement => {
    const {
        source,
        trigger = DEFAULT_TRIGGER,
        defaultValue = '',
        onChange,
        renderMention,
        placeholder,
        disabled,
        id,
        debounceMs = DEFAULT_DEBOUNCE_MS,
        maxVisible = DEFAULT_MAX_VISIBLE
    } = props;

    // ── Reactive state (accessor style per @presource/react) ──
    // The active mention + popup anchor, or null when closed. null (not undefined) is the write
    // value — useStateHook keys its read/write dispatch off `undefined`.
    const popup = useStateHook<MentionPopupState | null>(null);
    // Highlighted row index within the FILTERED list; reset to 0 on every query change.
    const index = useStateHook(0);
    // Resolved labels (the source's answer, pre-filter). Sync arrays land here immediately.
    const items = useStateHook<string[]>([]);
    const loading = useStateHook(false);
    // '' means no error — undefined cannot be stored (read/write key collision, see popup).
    const error = useStateHook('');

    // ── Mutable refs (no re-render) ──
    const editorRef = useReferenceHook<HTMLDivElement | null>(null);
    const wrapperRef = useReferenceHook<HTMLDivElement | null>(null);
    const popupRef = useReferenceHook<HTMLDivElement | null>(null);
    // Monotonic lookup sequence: every resolve() bumps it, every answer checks it before painting,
    // so a slower earlier query can never overwrite a newer one (the harness's lookupSeq pattern).
    const seq = useReferenceHook(0);
    // null is the clear value — useReferenceHook reads `undefined` as "no write".
    const timer = useReferenceHook<ReturnType<typeof setTimeout> | null>(null);
    const controller = useReferenceHook<AbortController | null>(null);

    // ── Serialization to the consumer ──
    const emit = (): void => {
        const editor = editorRef();
        if (!editor) return;
        const value = serialize(editor, trigger);
        onChange?.(value.text, value.mentions as MentionToken<V>[]);
    };

    // ── Source resolution ──
    // Filters the resolved items by the active query (case-insensitive contains), then caps at
    // maxVisible. Empty query shows everything.
    const visibleOptions = (): string[] => {
        const query = popup()?.query ?? '';
        const lower = query.toLowerCase();
        const filtered = items().filter((label) => label.toLowerCase().indexOf(lower) !== -1);
        return filtered.slice(0, maxVisible);
    };

    const resolve = (query: string): void => {
        // One lookup slot: bump the sequence (invalidating any in-flight answer), abort the
        // previous controller so a well-behaved source stops its request, clear the timer.
        seq(seq() + 1);
        controller()?.abort();
        controller(null);
        if (timer() !== null) {
            clearTimeout(timer() as ReturnType<typeof setTimeout>);
            timer(null);
        }

        if (Array.isArray(source)) {
            // Sync list: no debounce, no staleness machinery — the answer is already here.
            items(source);
            loading(false);
            error('');
            return;
        }
        if (typeof source !== 'function') {
            // No source at all: the trigger still opens the popup, showing the empty note.
            items([]);
            loading(false);
            error('');
            return;
        }

        // Function source: keep the previous rows visible until this query's answer arrives
        // (the harness pattern — loading only renders when there is nothing to show), then debounce.
        error('');
        loading(true);
        const mySeq = seq();
        const fn = source;
        timer(setTimeout(() => {
            timer(null);
            const current = new AbortController();
            controller(current);
            void (async () => {
                try {
                    const result = await fn(query, current.signal);
                    // Staleness guard: a newer keystroke (or a close) bumped the sequence — drop.
                    if (mySeq !== seq()) return;
                    items(result);
                    loading(false);
                    index(0);
                } catch (err) {
                    if (mySeq !== seq()) return;
                    items([]);
                    loading(false);
                    error(err instanceof Error ? err.message : String(err));
                }
            })();
        }, debounceMs));
    };

    const closePopup = (): void => {
        if (timer() !== null) {
            clearTimeout(timer() as ReturnType<typeof setTimeout>);
            timer(null);
        }
        controller()?.abort();
        controller(null);
        // Invalidate any in-flight lookup so its answer cannot repaint a closed popup.
        seq(seq() + 1);
        popup(null);
    };

    // ── Trigger detection (UniversalTextBox detectMention technique) ──
    // Reads the text before the caret within its text node; the last `trigger` in that text opens
    // the popup with everything after it as the query. Whitespace inside the query ends the
    // mention; a caret outside a text node closes it.
    const detectMention = (): void => {
        const range = caretRangeIn(editorRef());
        if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) {
            if (popup() !== null) closePopup();
            return;
        }

        const node = range.startContainer as Text;
        const probe = document.createRange();
        probe.setStart(node, 0);
        probe.setEnd(node, range.startOffset);
        const before = probe.toString();
        const atIndex = before.lastIndexOf(trigger);
        if (atIndex < 0 || /\s/.test(before.slice(atIndex + trigger.length))) {
            if (popup() !== null) closePopup();
            return;
        }

        const query = before.slice(atIndex + trigger.length);

        // Caret-anchored placement under the caret. happy-dom/jsdom report all-zero rects (no
        // layout), which is the documented fallback trigger: element-anchored top/left 0. The
        // horizontal clamp keeps the popup inside the field when real measurements exist.
        const caretRect = range.getBoundingClientRect();
        const wrapperRect = wrapperRef()?.getBoundingClientRect();
        const wrapperTop = wrapperRect?.top ?? 0;
        const wrapperLeft = wrapperRect?.left ?? 0;
        const caretZero = caretRect.bottom === 0 && caretRect.left === 0 && caretRect.width === 0 && caretRect.height === 0;
        let top = 0;
        let left = 0;
        if (!caretZero) {
            top = caretRect.bottom - wrapperTop + 4;
            left = caretRect.left - wrapperLeft;
            const fieldWidth = wrapperRect?.width ?? 0;
            const popupWidth = popupRef()?.offsetWidth ?? 0;
            if (popupWidth > 0 && fieldWidth > 0 && left + popupWidth > fieldWidth) {
                left = Math.max(0, fieldWidth - popupWidth);
            }
        }

        // Same anchor + same query (e.g. a stray arrow key) keeps the list and index untouched;
        // anything else resets the index and re-resolves.
        const prior = popup();
        const sameQuery = prior !== null
            && prior.anchor.container === node
            && prior.anchor.offset === atIndex
            && prior.query === query;
        popup({ anchor: { container: node, offset: atIndex }, query, top, left });
        if (!sameQuery) {
            index(0);
            resolve(query);
        }
    };

    // ── Commit / removal ──
    // Replaces `trigger+query` (anchor .. caret) with the atomic chip, parks the caret after it,
    // closes the popup and emits. A missing anchor/editor/caret simply closes — nothing to commit.
    const commit = (label: string): void => {
        const editor = editorRef();
        const state = popup();
        const range = caretRangeIn(editor);
        if (!editor || state === null || range === null || !editor.contains(state.anchor.container)) {
            closePopup();
            return;
        }

        const replace = document.createRange();
        replace.setStart(state.anchor.container, state.anchor.offset);
        replace.setEnd(range.startContainer, range.startOffset);
        replace.deleteContents();
        const chip = createChip(trigger, { id: label, label }, renderMention as ((token: MentionToken<any>) => React.ReactNode) | undefined);
        replace.insertNode(chip);

        // Park the caret after the chip so typing continues past the atomic token (the chip's
        // trailing context belongs to the text after it).
        const selection = window.getSelection();
        if (selection) {
            const caret = document.createRange();
            caret.setStartAfter(chip);
            caret.collapse(true);
            selection.removeAllRanges();
            selection.addRange(caret);
        }

        closePopup();
        emit();
    };

    // Backspace with the caret immediately after a chip deletes the whole chip. Two caret shapes
    // count as "immediately after": a text node at offset 0 (previousSibling is the chip) and the
    // editor element itself at offset n (childNodes[n-1] is the chip — where commit parks it).
    const removeChipAtCaret = (event: React.KeyboardEvent<HTMLDivElement>): void => {
        const editor = editorRef();
        const range = caretRangeIn(editor);
        if (!editor || !range) return;
        if (range.startContainer !== range.endContainer || range.startOffset !== range.endOffset) return;

        const container = range.startContainer;
        let previous: Node | null = null;
        if (container.nodeType === Node.TEXT_NODE) {
            if (range.startOffset !== 0) return;
            previous = container.previousSibling;
        } else if (container === editor) {
            if (range.startOffset === 0) return;
            previous = editor.childNodes[range.startOffset - 1];
        } else {
            return;
        }

        if (!(previous instanceof HTMLElement) || !previous.hasAttribute('data-mention')) return;
        event.preventDefault();
        previous.remove();
        emit();
    };

    // ── Event handlers ──
    const handleInput = (): void => {
        detectMention();
        emit();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
        const state = popup();
        if (state !== null) {
            const visible = visibleOptions();
            // Clamp on read: items may have shrunk under the stored index.
            const active = visible.length === 0 ? 0 : Math.min(index(), visible.length - 1);

            if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (visible.length > 0) index(Math.min(visible.length - 1, active + 1));
                return;
            }
            if (event.key === 'ArrowUp') {
                event.preventDefault();
                if (visible.length > 0) index(Math.max(0, active - 1));
                return;
            }
            // Enter/Tab commit only when there is something to pick; otherwise they fall through
            // (Enter = newline in the contentEditable, Tab = focus move).
            if ((event.key === 'Enter' || event.key === 'Tab') && visible.length > 0) {
                event.preventDefault();
                commit(visible[active]);
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                closePopup();
                return;
            }
        }

        if (event.key === 'Backspace') removeChipAtCaret(event);
    };

    // Caret moves can leave a mention mid-flight; re-detect without emitting (DOM unchanged).
    const handleKeyUp = (event: React.KeyboardEvent<HTMLDivElement>): void => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
            detectMention();
        }
    };

    // ── Effects ──
    // Mount-only: seed defaultValue once (uncontrolled after mount, matching the seed component)
    // and tear the lookup slot down on unmount. The accessors are stable, so closing over them
    // here is safe.
    React.useEffect(() => {
        const editor = editorRef();
        if (editor && defaultValue !== '' && !editor.textContent) {
            // Decode `trigger+run` against the SYNC label set; unmatched runs stay text. Under an
            // async source nothing decodes — no label set exists at mount (header contract).
            editor.replaceChildren();
            let cursor = 0;
            if (Array.isArray(source)) {
                const pattern = new RegExp(`${escapeRegExp(trigger)}(\\S+)`, 'g');
                let match = pattern.exec(defaultValue);
                while (match !== null) {
                    const label = match[1];
                    if (source.indexOf(label) !== -1) {
                        if (match.index > cursor) editor.appendChild(document.createTextNode(defaultValue.slice(cursor, match.index)));
                        editor.appendChild(createChip(trigger, { id: label, label }, renderMention as ((token: MentionToken<any>) => React.ReactNode) | undefined));
                        cursor = match.index + match[0].length;
                    }
                    match = pattern.exec(defaultValue);
                }
            }
            if (cursor < defaultValue.length) editor.appendChild(document.createTextNode(defaultValue.slice(cursor)));
        }
        return () => {
            if (timer() !== null) clearTimeout(timer() as ReturnType<typeof setTimeout>);
            controller()?.abort();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps — mount-only by contract.
    }, []);

    // ── Render ──
    // Theme derivations from the primitives: controlStyle skins the editor, listStyle the popup.
    const themed = useTheme();
    const editorStyle = controlStyle(themed);
    const popupTheme = listStyle(themed);
    const state = popup();
    const open = state !== null;
    const visible = open ? visibleOptions() : [];
    const query = state?.query ?? '';
    const filteredCount = open ? items().filter((label) => label.toLowerCase().indexOf(query.toLowerCase()) !== -1).length : 0;
    const truncated = filteredCount > maxVisible;
    // Clamp on read so a shrinking list never highlights past its end.
    const active = visible.length === 0 ? 0 : Math.min(index(), visible.length - 1);

    return (
        // Functional anchor for the absolutely-positioned popup — the only inline style the
        // component insists on; every decorative pixel comes from the Theme.
        <div ref={wrapperRef} data-mention-root style={{ position: 'relative' }}>
            <div
                ref={editorRef}
                id={id}
                data-mention-input
                data-placeholder={placeholder ?? ''}
                contentEditable={!disabled}
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                aria-autocomplete="list"
                aria-expanded={open}
                aria-disabled={disabled}
                style={editorStyle}
                onInput={handleInput}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                onClick={detectMention}
                onBlur={closePopup}
            />
            {/* The popup always exists so data-state is a single observable: "open" while an
                anchor is active, "closed" otherwise (rows unmount and display none while closed). */}
            <div
                ref={popupRef}
                data-mention-popup
                data-state={open ? 'open' : 'closed'}
                role="listbox"
                style={{
                    ...popupTheme,
                    position: 'absolute',
                    top: `${state?.top ?? 0}px`,
                    left: `${state?.left ?? 0}px`,
                    display: open ? undefined : 'none'
                }}
            >
                {open && (error() !== '' ? (
                    <div data-mention-note="error">{error()}</div>
                ) : visible.length === 0 ? (
                    <div data-mention-note={loading() ? 'loading' : 'empty'}>{loading() ? LOADING_NOTE : EMPTY_NOTE}</div>
                ) : (
                    <React.Fragment>
                        {visible.map((label, position) => (
                            <div
                                key={`${position}-${label}`}
                                data-mention-option
                                data-index={position}
                                data-active={position === active ? 'true' : undefined}
                                role="option"
                                aria-selected={position === active}
                                // Mouse down must not blur the editor before the click commits.
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => commit(label)}
                            >
                                {label}
                            </div>
                        ))}
                        {truncated && <div data-mention-note="truncated">{TRUNCATED_NOTE}</div>}
                    </React.Fragment>
                ))}
            </div>
        </div>
    );
};

// Generic-through-memo: React.memo's typing erases the component's generic parameter, so the
// exported handle re-declares the exact generic call signature the consumer sees.
export const MentionInput = React.memo(MentionInputUnit) as unknown as <V = string>(props: MentionInputProps<V>) => React.ReactElement;
