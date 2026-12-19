import React from 'react';

// One committed mention. The id is the source string itself (the component's source is a list of
// plain strings — see MentionInputProps.source), so a committed token is { id: label, label }.
// `data` exists for consumers that rehydrate richer records from the id; serialization keeps only
// id+label on the DOM (chips carry them as data attributes), so `data` never survives a round trip
// through the editor DOM.
export type MentionToken<V = string> = { id: V; label: string; data?: Record<string, any> };

export type MentionInputProps<V = string> = {
    // Candidate labels: a sync string[] (filtered client-side, resolved immediately) or an async
    // function (debounced by `debounceMs`, staleness-guarded, aborted on re-arm/close). Whatever
    // the source resolves to, the popup then filters case-insensitive-contains on the label.
    source?: string[] | ((query: string, signal?: AbortSignal) => Promise<string[]> | string[]);
    // The character that opens the popup; default '@'.
    trigger?: string;
    // Initial editor text. `trigger+run` runs whose run matches a label in a SYNC string[] source
    // decode into atomic chips at mount; every other `trigger+run` (and all text under an async
    // source — no label set is known at mount) stays plain text. See the file header of
    // MentionInput.tsx for the full encoding contract.
    defaultValue?: string;
    // Fired on every content change. `text` is the plain-text projection of the editor: chips
    // serialize back to `trigger+label`, so `text` round-trips through defaultValue. `mentions`
    // lists the committed tokens in DOM order.
    onChange?: (text: string, mentions: MentionToken<V>[]) => void;
    // Custom chip body. Chips are created with raw DOM APIs (the browser mutates contentEditable
    // children, so React cannot own them), so the returned node is flattened via
    // react-dom/server's renderToStaticMarkup into the chip's innerHTML. Without this prop the
    // chip body is the plain `trigger+label` text.
    placeholder?: string;
    disabled?: boolean;
    id?: string;
    // Debounce for FUNCTION sources only (sync arrays resolve immediately); default 150ms.
    debounceMs?: number;
    // Rows shown before the truncation note; default 100.
    maxVisible?: number;
    renderMention?: (token: MentionToken<V>) => React.ReactNode;
};
