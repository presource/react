// The overlay STACK: one module-level, ordered registry of open layers (bottom -> top across every
// host) plus one pair of document listeners and one ref-counted body scroll lock. This is the
// "stacking context" the family's contract asks for — internal to the package, no consumer wiring:
// Modal/Drawer/Popover push an entry while open, and the single Esc/focus-in channels act on the
// TOP entry only, so a stacked pair never double-reacts to one press. Mirrors the design of
// packages/loadscript/harness/src/frontend/ui/dialog.ts (layers array, attachListeners/detach,
// redirecting flag, scrollLockDepth) translated to this package's vocabulary.

import { focusFirst } from './focus';
import type { OverlayCloseReason } from './types';

export type OverlayLayerEntry = {
    // Assigned by pushOverlayLayer (module-global sequence); callers pass 0.
    id: number;
    // The node focus is pulled back into and restored to. Null for layers that never take focus
    // (Popover sets trapFocus false and leaves this informational).
    panel: HTMLElement | null;
    // True for Modal/Drawer: focus landing outside the top panel is dragged back in. Popover sets
    // false — its contract is click-outside/Escape, not containment.
    trapFocus: boolean;
    // False suppresses Escape (and, for Modal, the backdrop) — Modal's `dismissable` prop.
    dismissable: boolean;
    // Called by the Esc channel with 'escape'; each family maps it onto its own close prop.
    requestClose: (reason: OverlayCloseReason) => void;
};

let layerSequence = 0;
const layers: OverlayLayerEntry[] = [];

// `redirecting` breaks the focusin -> focus() -> focusin recursion when the trap pulls focus back
// inside the top layer (same guard as the reference).
let redirecting = false;

// One set of document listeners total, attached only while at least one layer is open. Capture
// phase wins over host-level Escape handling.
let listening = false;

const onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return;

    const top = layers[layers.length - 1];
    if (top === undefined || !top.dismissable) return;

    // Escape belongs to the topmost layer: one layer per press, and stopPropagation keeps host
    // handlers from also reacting to this same press.
    event.preventDefault();
    event.stopPropagation();
    top.requestClose('escape');
};

const onDocumentFocusIn = (event: FocusEvent): void => {
    if (redirecting) return;

    const top = layers[layers.length - 1];
    if (top === undefined || !top.trapFocus || top.panel === null) return;

    const target = event.target;
    if (!(target instanceof Node) || !target.isConnected) return;
    if (target === top.panel || top.panel.contains(target)) return;

    redirecting = true;
    focusFirst(top.panel);
    redirecting = false;
};

const attachListeners = (): void => {
    if (listening) return;
    listening = true;
    document.addEventListener('keydown', onDocumentKeyDown, true);
    document.addEventListener('focusin', onDocumentFocusIn, true);
};

const detachListeners = (): void => {
    if (!listening) return;
    listening = false;
    document.removeEventListener('keydown', onDocumentKeyDown, true);
    document.removeEventListener('focusin', onDocumentFocusIn, true);
};

// Registers an open layer and returns its id. The entry object is mutated (id assigned) so the
// caller keeps the SAME reference for live field sync (Modal's dismissable effect).
export const pushOverlayLayer = (entry: OverlayLayerEntry): number => {
    entry.id = ++layerSequence;
    layers.push(entry);
    attachListeners();
    return entry.id;
};

// Removes a layer by id. The return value is "was this the top layer at removal" — only then is it
// safe for the closing overlay to move focus (a lower-layer close must not steal focus from a
// higher one). Mirrors the reference's wasTop computation.
export const removeOverlayLayer = (id: number): boolean => {
    const index = layers.findIndex((layer) => layer.id === id);
    if (index < 0) return false;
    layers.splice(index, 1);
    const wasTop = index === layers.length;
    if (layers.length === 0) detachListeners();
    return wasTop;
};

export const topOverlayLayer = (): OverlayLayerEntry | undefined => layers[layers.length - 1];

// ---------------------------------------------------------------------------
// Balanced body scroll lock (module-wide, ref-counted across every host)
// ---------------------------------------------------------------------------
//
// A single counter is shared because stacked layers may come from different trees. The previous
// inline overflow value is captured on the first lock and restored on the last unlock, so a page
// that already styled body overflow keeps it afterwards. Same shape as the reference dialog.ts.
let scrollLockDepth = 0;
let scrollLockRestore = '';

export const lockBodyScroll = (): void => {
    if (typeof document === 'undefined' || document.body === null) return;
    if (scrollLockDepth === 0) scrollLockRestore = document.body.style.overflow;
    scrollLockDepth += 1;
    document.body.style.overflow = 'hidden';
};

export const unlockBodyScroll = (): void => {
    if (scrollLockDepth === 0) return;
    scrollLockDepth -= 1;
    if (scrollLockDepth > 0) return;
    if (typeof document !== 'undefined' && document.body !== null) {
        document.body.style.overflow = scrollLockRestore;
    }
    scrollLockRestore = '';
};
