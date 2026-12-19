import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle
// (src/index.ts -> components -> suggest -> Autosuggest.tsx -> src/index.ts). Same rule as Button.tsx.
import { useReferenceHook, useStateHook } from '../../hooks';
import { controlStyle, listStyle, optionStyle, useTheme } from '../config';
import type { AutosuggestOption, AutosuggestProps } from './types';

// Unified combobox superset (T3B). Family contract (see Button.tsx / Input.tsx): no
// emotion, no CSS files, no classes of its own — visuals arrive via className/style + theme
// PRIMITIVE derivations (controlStyle for the input, listStyle for the popup, optionStyle for the
// rows — no suggest/suggestList/suggestOption keys, R1), each merged under the consumer's style
// (consumer wins), and state is published as data-* attributes
// (data-state="open|closed", data-loading, data-error, data-active, data-selected, data-disabled,
// data-group, data-truncated) so consumers style off them without any component-owned CSS.
//
// Unification map — every repo combobox variant this must cover:
//  - comfy-dashboard GenerateTextDialog: `load` (async + AbortSignal), loading/error on the root,
//    renderStatus for the error+Retry row, arrow CLAMP default, Escape stops propagation ONLY
//    while open (list closes first, dialog second), freeSolo typed-text override.
//  - loadscript/workspace nexus-flow-node EditablePreview: sync `options`, Enter commits the
//    active listed option only.
//  - MUI InputDropdown: `multiple`/`values` toggle selection, `freeSolo`, `groupBy` headers.
//  - The ~20 native selects: plain `options` + Enter/click commit with filter 'contains'.

// Stable empty source so `options ?? EMPTY` keeps a constant identity across renders (deps lists
// and the controlled-value text-sync effect rely on it).
const EMPTY_OPTIONS: AutosuggestOption<any>[] = [];

const AutosuggestImpl = <V,>(props: AutosuggestProps<V>): React.ReactElement => {
    const {
        options,
        load,
        value,
        values,
        multiple,
        defaultValue,
        onChange,
        filter = 'contains',
        freeSolo,
        groupBy,
        maxVisible = 100,
        renderOption,
        renderEmpty,
        renderStatus,
        placeholder,
        disabled,
        id,
        name,
        open: openProp,
        onOpenChange,
        wrapNavigation,
        debounceMs = 150,
        className,
        style,
    } = props;

    // Multiple mode: the explicit flag wins; otherwise the `values` prop implies it (MUI shape).
    const multipleMode = multiple ?? values !== undefined;

    // Theme channels: the input/popup/rows each derive from the theme PRIMITIVES via
    // controlStyle/listStyle/optionStyle, the input's derivation merging under the consumer's own
    // style the way Button.tsx merges its derivation under `style`. `style` is the input's consumer
    // channel (the root gets className; popup/rows are themed-only — consumers reach them via
    // data-* selectors).
    const theme = useTheme();
    const mergedInputStyle = { ...controlStyle(theme), ...style };

    const rootRef = useReferenceHook<HTMLDivElement | null>(null);

    // --- State ---------------------------------------------------------------------------
    // useStateHook's undefined-is-read convention (hooks/local/state.ts) shapes a few choices:
    // the error sentinel is `null` (so `errorState(null)` clears instead of reading), and
    // defaultValue is normalized once here because the hook cannot store `undefined` writes.
    const openState = useStateHook(false);
    const activeIndex = useStateHook(-1);
    const singleValue = useStateHook<V | undefined>(
        !multipleMode && defaultValue !== undefined && !Array.isArray(defaultValue) ? (defaultValue as V) : undefined
    );
    const multipleValues = useStateHook<V[]>(
        multipleMode && Array.isArray(defaultValue) ? (defaultValue as V[]) : []
    );

    // Initial query text: seed from defaultValue's label (loadscript EditablePreview shows the
    // committed value in the field); multiple mode starts empty (its text is a filter query).
    const findOptionIn = (list: AutosuggestOption<V>[], target: V): AutosuggestOption<V> | undefined => {
        for (const option of list) if (option.value === target) return option;
        return undefined;
    };
    // Computed eagerly (useStateHook stores the value, never calls an initializer): seed text is
    // '' for multiple mode, for array seeds, and for no seed.
    const initialText = (() => {
        if (multipleMode || defaultValue === undefined || Array.isArray(defaultValue)) return '';
        const match = findOptionIn(options ?? EMPTY_OPTIONS, defaultValue as V);
        return match ? match.label : String(defaultValue);
    })();
    const text = useStateHook<string>(initialText);

    // Controlled open wins when the prop is provided; every intent still notifies onOpenChange.
    const isOpen = openProp !== undefined ? openProp : openState();
    const requestOpen = (next: boolean) => {
        openState(next);
        if (!next) activeIndex(-1);
        onOpenChange?.(next);
    };

    // --- Source + filtering ---------------------------------------------------------------
    const loadedOptions = useStateHook<AutosuggestOption<V>[]>([]);
    const source = load ? loadedOptions() : options ?? EMPTY_OPTIONS;

    // Default matcher: case-insensitive contains on label, and on value when the value is a
    // string (comfy's model ids are typed into the field). 'startsWith' narrows to label prefix.
    const defaultMatch = (option: AutosuggestOption<V>, needle: string): boolean => {
        const label = option.label.toLowerCase();
        if (filter === 'startsWith') return label.slice(0, needle.length) === needle;
        if (label.indexOf(needle) !== -1) return true;
        return typeof option.value === 'string' && option.value.toLowerCase().indexOf(needle) !== -1;
    };

    // The filter applies to BOTH sources: sync `options` always, and async load results too
    // (cheap client-side re-narrow; async consumers opt out with `filter={() => true}`).
    const filterSource = (list: AutosuggestOption<V>[], query: string): AutosuggestOption<V>[] => {
        if (!query) return list;
        const predicate = typeof filter === 'function' ? filter : null;
        const needle = query.toLowerCase();
        const out: AutosuggestOption<V>[] = [];
        for (const option of list) {
            if (predicate ? predicate(option, query) : defaultMatch(option, needle)) out.push(option);
        }
        return out;
    };

    const filtered = filterSource(source, text());
    const visible = filtered.slice(0, maxVisible);
    const clippedCount = filtered.length - visible.length;

    // --- Selection -------------------------------------------------------------------------
    const selectedList: V[] = multipleMode
        ? values ?? multipleValues()
        : value !== undefined
            ? [value]
            : singleValue() !== undefined
                ? [singleValue() as V]
                : [];
    const isSelected = (option: AutosuggestOption<V>): boolean => selectedList.some(selected => selected === option.value);

    // --- Async load (debounce + staleness + abort) ------------------------------------------
    // One effect re-arms on query/open/debounce changes; each fired request stamps a sequence
    // number, so a late response from a superseded request is discarded even if it resolves
    // after the newest one. The previous in-flight request is aborted (comfy's AbortSignal), and
    // cleanup aborts on unmount too.
    const requestSeq = useReferenceHook(0);
    const abortController = useReferenceHook<AbortController | null>(null);
    const loadingState = useStateHook(false);
    const errorState = useStateHook<unknown>(null);
    const retryTick = useStateHook(0);
    const hasError = errorState() !== null;

    React.useEffect(() => {
        const loadFn = load;
        if (!loadFn || !isOpen) return;
        const query = text();
        const timer = setTimeout(() => {
            const seq = requestSeq() + 1;
            requestSeq(seq);
            abortController()?.abort?.();
            const controller = new AbortController();
            abortController(controller);
            loadingState(true);
            errorState(null);
            // Promise.resolve wraps SYNC load results so loading/error handling stays one path.
            Promise.resolve()
                .then(() => loadFn(query, controller.signal))
                .then((result) => {
                    // Stale guard: a newer request (higher seq) owns the list now.
                    if (requestSeq() !== seq) return;
                    loadedOptions(result);
                    loadingState(false);
                })
                .catch((error) => {
                    // Aborted requests are expected churn (debounce supersede / unmount) — ignore.
                    if (controller.signal.aborted || requestSeq() !== seq) return;
                    errorState(error);
                    loadingState(false);
                });
        }, debounceMs);
        return () => {
            clearTimeout(timer);
            abortController()?.abort?.();
        };
        // text() reads the live query — listing it re-arms the debounce on every keystroke.
        // retryTick() is the VALUE (the accessor itself is stable and would never re-fire).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, isOpen, text(), debounceMs, retryTick()]);

    // Retry from the status slot: bumps the tick, which re-runs the effect immediately (the
    // debounce window still applies — tests advance past it).
    const retry = () => retryTick(retryTick() + 1);

    // Controlled `value` drives the field text (the option's label), so a consumer-driven commit
    // shows up in the input without the component owning the echo.
    React.useEffect(() => {
        if (value === undefined || multipleMode) return;
        const match = findOptionIn(options ?? EMPTY_OPTIONS, value) ?? findOptionIn(loadedOptions(), value);
        text(match ? match.label : String(value));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    // --- Open/close intents -------------------------------------------------------------------
    // "Typing/click opens the list when non-empty": sync mode opens only when the query keeps a
    // candidate (no empty popup on a dead-end query); async mode always opens — the loading/status
    // slot is the empty-state there (comfy opens on focus while its fetch is in flight).
    const handleTextChange = (next: string) => {
        text(next);
        if (load) {
            requestOpen(true);
            return;
        }
        requestOpen(filterSource(options ?? EMPTY_OPTIONS, next).length > 0);
    };

    const handleOpenIntent = () => {
        if (disabled) return;
        if (load) {
            requestOpen(true);
            return;
        }
        requestOpen(filterSource(options ?? EMPTY_OPTIONS, text()).length > 0);
    };

    // Blur closes, but a relatedTarget inside the root is focus moving within (option rows also
    // preventDefault their mousedown, so an option click never blurs before it commits — the
    // mousedown race guard from the behavior contract).
    const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
        if (event.relatedTarget instanceof Node && rootRef()?.contains(event.relatedTarget)) return;
        requestOpen(false);
    };

    // Click-outside close while open; the option-row mousedown guard above is the other half of
    // the race protection.
    React.useEffect(() => {
        if (!isOpen) return;
        const handleDocumentMouseDown = (event: MouseEvent) => {
            const root = rootRef();
            if (root && !root.contains(event.target as Node)) requestOpen(false);
        };
        document.addEventListener('mousedown', handleDocumentMouseDown);
        return () => document.removeEventListener('mousedown', handleDocumentMouseDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    // --- Commit -------------------------------------------------------------------------------
    const commitOption = (option: AutosuggestOption<V>) => {
        if (option.disabled) return;
        if (multipleMode) {
            // Toggle semantics (MUI InputDropdown multiple): present => removed, absent =>
            // appended; the list STAYS open for further toggling; onChange hands back the
            // complete next array plus the resolved options for it.
            const current = values ?? multipleValues();
            const has = current.some(existing => existing === option.value);
            const next = has ? current.filter(existing => existing !== option.value) : [...current, option.value];
            if (values === undefined) multipleValues(next);
            const nextOptions = next
                .map(target => findOptionIn(source, target))
                .filter(Boolean) as AutosuggestOption<V>[];
            (onChange as (nextValues: V[], nextOptions: AutosuggestOption<V>[]) => void)?.(next, nextOptions);
            return;
        }
        if (value === undefined) singleValue(option.value);
        text(option.label);
        requestOpen(false);
        (onChange as (nextValue: V, nextOption: AutosuggestOption<V>) => void)?.(option.value, option);
    };

    // freeSolo commit: the typed query becomes { value: query, label: query } (comfy's typed
    // override — whatever is in the field wins when no active option takes Enter). The double cast
    // is deliberate: under freeSolo the contract is that the raw string IS the value even when the
    // generic V is unrelated to string (e.g. numeric ids), so V wins here, not the compiler.
    const commitText = (query: string) => {
        const committedValue = query as unknown as V;
        if (value === undefined) singleValue(committedValue);
        requestOpen(false);
        (onChange as (nextValue: V, nextOption: AutosuggestOption<V>) => void)?.(committedValue, { value: committedValue, label: query });
    };

    // --- Keyboard -------------------------------------------------------------------------------
    // Arrow stepping over the VISIBLE rows, skipping disabled ones. Wrap cycles; clamp (default)
    // stops at the boundary. From a closed/no-active state ArrowDown lands on the first enabled
    // row (index -1 + 1 === 0).
    const stepActive = (dir: 1 | -1) => {
        const count = visible.length;
        if (!count) return;
        let index = activeIndex() + dir;
        if (wrapNavigation) {
            index = (index + count) % count;
        } else if (index < 0 || index >= count) {
            return;
        }
        for (let guard = 0; guard < count && visible[index].disabled; guard++) {
            index += dir;
            if (wrapNavigation) index = (index + count) % count;
            else if (index < 0 || index >= count) return;
        }
        activeIndex(index);
    };

    const firstEnabled = (): number => {
        for (let index = 0; index < visible.length; index++) if (!visible[index].disabled) return index;
        return -1;
    };
    const lastEnabled = (): number => {
        for (let index = visible.length - 1; index >= 0; index--) if (!visible[index].disabled) return index;
        return -1;
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (disabled) return;
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                handleOpenIntent();
                stepActive(1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                handleOpenIntent();
                stepActive(-1);
                break;
            case 'Home':
                if (!visible.length) break;
                event.preventDefault();
                handleOpenIntent();
                activeIndex(firstEnabled());
                break;
            case 'End':
                if (!visible.length) break;
                event.preventDefault();
                handleOpenIntent();
                activeIndex(lastEnabled());
                break;
            case 'Enter': {
                // Active option wins; with none active, freeSolo commits the query.
                const active = activeIndex();
                if (isOpen && active >= 0 && visible[active]) {
                    event.preventDefault();
                    commitOption(visible[active]);
                } else if (freeSolo && text()) {
                    event.preventDefault();
                    commitText(text());
                }
                break;
            }
            case 'Escape':
                // ONLY while open: stopPropagation keeps a wrapping dialog (comfy's dialog) from
                // closing in the same keystroke — list closes first, dialog second. While closed
                // the event must bubble untouched.
                if (isOpen) {
                    event.stopPropagation();
                    event.preventDefault();
                    requestOpen(false);
                }
                break;
            case 'Tab':
                requestOpen(false);
                break;
        }
    };

    // --- Render -----------------------------------------------------------------------------------
    const baseId = React.useId();
    const listId = id !== undefined ? `${id}-list` : `${baseId}-list`;
    const optionDomId = (index: number) => `${baseId}-option-${index}`;
    const active = activeIndex();
    const activeDescendant = isOpen && active >= 0 && visible[active] ? optionDomId(active) : undefined;

    // Rows: group headers interleave the option rows when groupBy is set (consecutive equal
    // groups collapse; ungrouped options emit no header).
    const rows: React.ReactNode[] = [];
    let lastGroup: string | undefined = undefined;
    visible.forEach((option, index) => {
        const group = groupBy ? groupBy(option) : undefined;
        if (group !== undefined && group !== lastGroup) {
            rows.push(
                <div key={`group-${group}-${index}`} data-group={group} role="presentation">
                    {group}
                </div>
            );
            lastGroup = group;
        }
        rows.push(
            <div
                key={`option-${String(option.value)}-${index}`}
                id={optionDomId(index)}
                role="option"
                aria-selected={isSelected(option)}
                data-active={index === active ? 'true' : undefined}
                data-selected={isSelected(option) ? 'true' : undefined}
                data-disabled={option.disabled ? 'true' : undefined}
                data-group={group}
                style={optionStyle(theme)}
                // Race guard: preventDefault on mousedown keeps focus on the input, so blur never
                // beats the click that commits the row.
                onMouseDown={event => event.preventDefault()}
                onClick={() => commitOption(option)}
            >
                {renderOption ? renderOption(option) : option.label}
            </div>
        );
    });

    return (
        <div
            // Callback-ref semantics: rootRef(el) writes the node; React's null call clears it.
            ref={rootRef as any}
            className={className}
            data-state={isOpen ? 'open' : 'closed'}
            data-loading={loadingState() ? 'true' : undefined}
            data-error={hasError ? 'true' : undefined}
        >
            <input
                role="combobox"
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={activeDescendant}
                autoComplete="off"
                id={id}
                name={name}
                placeholder={placeholder}
                disabled={disabled}
                value={text()}
                style={mergedInputStyle}
                onChange={event => handleTextChange(event.target.value)}
                onKeyDown={handleKeyDown}
                onClick={handleOpenIntent}
                onFocus={handleOpenIntent}
                onBlur={handleBlur}
            />
            {isOpen && (
                <div role="listbox" id={listId} style={listStyle(theme)}>
                    {rows}
                    {/* Truncated-note row: only when maxVisible clipped the filtered list. */}
                    {clippedCount > 0 && <div data-truncated="true">{`+${clippedCount} more`}</div>}
                    {/* Status slot: async loading/error surface (error+Retry lives here). */}
                    {renderStatus && (loadingState() || hasError) && (
                        <div data-status="true">
                            {renderStatus({ loading: loadingState(), error: errorState(), retry })}
                        </div>
                    )}
                    {/* Empty-state slot: open, settled, nothing to show. */}
                    {!loadingState() && !hasError && visible.length === 0 && renderEmpty && (
                        <div data-empty="true">{renderEmpty()}</div>
                    )}
                </div>
            )}
        </div>
    );
};

// React.memo over the generic impl: the memo type strips the generic, so cast it back — the
// exported component keeps <V> inference for consumers.
export const Autosuggest = React.memo(AutosuggestImpl) as typeof AutosuggestImpl;
