import type React from 'react';

// One suggestion row. `value` is what commits (and what multiple mode collects); `label` is what
// renders and what the default filter matches on. `group` is informational — the grouping RENDER is
// driven by the `groupBy` prop (so any option field can drive headers), while `group` here keeps a
// conventional home for consumers coming from MUI-style { label, value, group } lists. Extra keys
// pass through for renderOption consumers (icon, description, ...).
export type AutosuggestOption<V = string> = {
    value: V;
    label: string;
    group?: string;
    disabled?: boolean;
    [key: string]: any;
};

// Payload handed to the renderStatus slot: the async load's live state plus the retry trigger the
// slot wires to its own error UI (comfy-dashboard's GenerateTextDialog error+Retry pattern).
export type AutosuggestStatus = {
    loading: boolean;
    error?: unknown;
    retry: () => void;
};

// Pinned public API (T3B drop-in contract). Superset of every combobox-family autosuggest in the
// repo: comfy-dashboard GenerateTextDialog (async fetch + loading/error/Retry, arrow-clamp
// keyboard, Escape-closes-list-then-dialog, freeSolo override), loadscript EditablePreview (sync
// options), MUI InputDropdown (multiple/freeSolo/grouping). Everything optional except nothing —
// the component renders usable with just `options` (or just `load`).
//
// Additive extras beyond the pinned block (all optional, so the pinned signatures hold verbatim):
// `multiple` (explicit single-vs-multiple switch; `values` alone also implies multiple),
// `debounceMs` (tunable, default 150), and the family's className/style channels.
export type AutosuggestProps<V = string> = {
    // Sync source. With `load` present, load results are the source instead.
    options?: AutosuggestOption<V>[];
    // Async source. Debounced (debounceMs, default 150) on query change; stale responses (a newer
    // request started after this one) are discarded; the prior in-flight request is aborted.
    load?: (query: string, signal?: AbortSignal) => AutosuggestOption<V>[] | Promise<AutosuggestOption<V>[]>;
    // Single-mode controlled value / multiple-mode controlled values / uncontrolled seed.
    value?: V;
    values?: V[];
    defaultValue?: V | V[];
    // Single: (value, option). Multiple: (values, options) — the union type carries both pinned
    // signatures; the component calls the matching arm based on the multiple flag.
    onChange?: ((value: V, option: AutosuggestOption<V>) => void) | ((values: V[], options: AutosuggestOption<V>[]) => void);
    // Default 'contains', case-insensitive on label (and on string value). 'startsWith' and the
    // custom predicate replace it. The predicate also receives the raw query.
    filter?: 'contains' | 'startsWith' | ((option: AutosuggestOption<V>, query: string) => boolean);
    // Enter with no active option commits the typed query as { value: query, label: query }.
    freeSolo?: boolean;
    // Returns the header an option sits under; consecutive equal groups collapse to one header.
    groupBy?: (option: AutosuggestOption<V>) => string | undefined;
    // Cap on rendered rows; a clipped remainder publishes a `+N more` note row (data-truncated).
    maxVisible?: number;
    renderOption?: (option: AutosuggestOption<V>) => React.ReactNode;
    // Optional empty-state row (rendered only when the list is open, not loading, and empty).
    renderEmpty?: () => React.ReactNode;
    // Optional status row (rendered while loading or errored when `load` is set).
    renderStatus?: (status: AutosuggestStatus) => React.ReactNode;
    placeholder?: string;
    disabled?: boolean;
    id?: string;
    name?: string;
    // Controlled open state: when `open` is provided the component follows it; onOpenChange fires
    // on every open/close intent regardless.
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    // Arrow navigation wraps at the ends instead of clamping (default clamp).
    wrapNavigation?: boolean;

    // --- Additive extras (not in the pinned block; optional, so the pinned contract holds) ---
    // Explicit multiple switch. When omitted, multiple is implied by the `values` prop.
    multiple?: boolean;
    // Debounce window for `load` (default 150ms). Retry re-enters it via the status slot.
    debounceMs?: number;
    // Family styling channels (Button/Input contract): className lands on the root div; style
    // merges under the theme's `suggest` key on the input — consumer wins.
    className?: string;
    style?: React.CSSProperties;
};
