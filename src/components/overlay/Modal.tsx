import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
// Relative imports, not '@presource/react': a self-referencing barrel import would close an import
// cycle (same rule as clickable/Button.tsx). ../config never reaches back into components.
import { useTheme } from '../config';
// Aliased: the component destructures a `backdropStyle` PROP, so the backdrop DERIVATION takes the
// scrimStyle name (themeUtils.backdropStyle derives the scrim tint from the `backdrop` primitive).
// overlayLayerStyle is the structural fixed layer that turns the portal into an actual overlay.
import { backdropStyle as scrimStyle, overlayLayerStyle, surfaceStyle } from '../config';
import { cycleTabFocus } from './focus';
import { lockBodyScroll, pushOverlayLayer, removeOverlayLayer, topOverlayLayer, unlockBodyScroll } from './stack';
import type { OverlayLayerEntry } from './stack';
import type { OverlayCloseReason } from './types';

// Modal — the unified replacement for the ~15 hand-rolled dialogs the repo inventory found
// (best-in-repo reference: packages/loadscript/harness/src/frontend/ui/dialog.ts). Behaviour ported
// from that reference: stacked layers with Esc/backdrop acting on the TOP layer only, focus trap +
// focus restore, ref-counted scroll lock, portal to document.body. Styling contract is this
// package's unstyled one (see components/clickable/Button.tsx): no emotion, no CSS, no class
// strings — visuals arrive via className/style plus theme PRIMITIVE derivations (surfaceStyle for
// the panel, backdropStyle for the scrim — no modal/modalBackdrop keys, R1), and
// `state` is published as data-state ("open" | "closed") so consumers can target it unstyled.
//
// STRUCTURE (MUI Modal anatomy, component-owned — the Tabs/Message carve-out): the portal wrapper
// is the fixed full-viewport LAYER (overlayLayerStyle), the backdrop is the inset:0 scrim child,
// and the panel sits in a centered flex cell BETWEEN them (z-index 1) so any theme's surfaceStyle
// lands on a panel that already reads as a modal under 'none' too: it covers the viewport, dims the
// page, centers the dialog, and grows/shrinks the header row from the content.
export type ModalProps = {
    // Controlled visibility. The component never owns this — onClose notifies, the parent flips.
    open: boolean;
    // Why the close happened: 'escape' (document Esc on the top layer), 'backdrop' (click on the
    // overlay outside the panel), 'button' (the header close button).
    onClose: (reason: OverlayCloseReason) => void;
    // Optional heading; rendered as an h2 and wired to the panel via aria-labelledby.
    title?: React.ReactNode;
    children?: React.ReactNode;
    // false suppresses Escape AND backdrop dismissal (the header close button still works).
    dismissable?: boolean;
    // Default true: on close, focus returns to whatever was focused when the modal opened.
    returnFocus?: boolean;
    // Panel styling channels (consumer wins over the derived panel surface).
    className?: string;
    style?: React.CSSProperties;
    // Backdrop styling channels (consumer wins over the derived scrim).
    backdropClassName?: string;
    backdropStyle?: React.CSSProperties;
};

// The centered cell between scrim and panel: flex centering (works in every browser happy-dom
// included, unlike margin auto inside grid), and padding from the viewport so the panel never
// kisses the screen edge. Pointer events pass through to the scrim behind for backdrop clicks.
const CENTER_CELL: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    pointerEvents: 'none'
};

// The panel re-enables pointer events (the cell passes them through for backdrop clicks) and lifts
// itself above the scrim.
const PANEL_BASE: React.CSSProperties = {
    pointerEvents: 'auto',
    zIndex: 1
};

// Header row: title grows, close button pins to the trailing edge — the MUI Dialog title bar. The
// gap is the rem floor (4px) so the header stays laid out even under 'none'.
const HEADER_ROW: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.25rem' };

// The close glyph reset: a bare × that reads identically under every theme (Message.tsx's
// DISMISS_DEFAULT pattern — appearance:none + borderWidth 0 removes the UA chrome, no `border`
// shorthand or 'none' string, R5).
const CLOSE_RESET: React.CSSProperties = {
    marginLeft: 'auto',
    appearance: 'none',
    background: 'none',
    borderWidth: 0,
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit',
    lineHeight: 1
};

export const Modal = React.memo((props: ModalProps) => {
    const {
        open,
        onClose,
        title,
        children,
        dismissable = true,
        returnFocus = true,
        className,
        style,
        backdropClassName,
        backdropStyle
    } = props;

    const panelRef = useRef<HTMLDivElement>(null);
    // The live stack entry for the current open spell, kept so the dismissable sync effect can
    // mutate it in place (pushOverlayLayer stores the same object reference).
    const entryRef = useRef<OverlayLayerEntry | null>(null);
    // What was focused at open time — the restore target. null when body/html had focus.
    const capturedFocusRef = useRef<HTMLElement | null>(null);
    // Stash for the deferred focus restore (see the passive effect below).
    const pendingRestoreRef = useRef<HTMLElement | null>(null);

    // Latest onClose for closures captured at open time (the stack entry and the React handlers).
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Keep the pushed entry's dismissable flag live so a mid-open flip is honoured by the Esc
    // channel without a re-push.
    useLayoutEffect(() => {
        if (entryRef.current) entryRef.current.dismissable = dismissable;
    }, [dismissable]);

    // The open/close lifecycle. Runs on the open transition and its cleanup on the close
    // transition OR unmount — exactly the two teardown points the contract needs (capture focus,
    // lock scroll, join the stack top; then leave the stack, unlock, restore focus if we were top).
    useLayoutEffect(() => {
        const panel = panelRef.current;
        if (panel === null || !open) return undefined;

        // Capture BEFORE focus moves into the dialog; body/html mean "nothing meaningful".
        const active = document.activeElement;
        capturedFocusRef.current =
            active instanceof HTMLElement && active !== document.body && active !== document.documentElement
                ? active
                : null;

        lockBodyScroll();

        const entry: OverlayLayerEntry = {
            id: 0,
            panel,
            trapFocus: true,
            dismissable,
            requestClose: (reason: OverlayCloseReason) => onCloseRef.current(reason)
        };
        entryRef.current = entry;
        pushOverlayLayer(entry);

        // Initial focus lands on the panel itself (tabindex -1), so Escape/Tab work immediately
        // without aiming Enter/Space at the close button — the reference's choice.
        panel.focus({ preventScroll: true });

        return () => {
            entryRef.current = null;
            // removeOverlayLayer answers "was this the top layer" — only a top-layer close may
            // move focus; a lower one closes silently under the still-open higher layer.
            const wasTop = removeOverlayLayer(entry.id);
            unlockBodyScroll();

            if (returnFocus && wasTop) {
                // The restore is STASHED, not performed here: react-dom's resetAfterCommit runs
                // after layout-effect cleanups and re-focuses the element it recorded at render
                // start (the panel), clobbering a focus() made in this cleanup. The passive effect
                // below runs after that pass and wins.
                const target = capturedFocusRef.current;
                pendingRestoreRef.current =
                    target !== null && target.isConnected && target !== document.body
                        ? target
                        : (topOverlayLayer()?.panel ?? null);
            }
            capturedFocusRef.current = null;
        };
        // dismissable/returnFocus are read at the transition boundary on purpose: re-running the
        // effect on either flip would churn the stack entry and displace focus mid-open. The
        // dismissable sync effect above covers the live case.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Passive pass: runs after every commit (and its cleanup on unmount) — after react-dom's
    // resetAfterCommit — so a stashed restore lands last and sticks.
    useEffect(() => {
        const flush = () => {
            const target = pendingRestoreRef.current;
            if (target === null) return;
            pendingRestoreRef.current = null;
            target.focus({ preventScroll: true });
        };
        flush();
        return flush;
    });

    const handleBackdropClick = () => {
        // Only the backdrop node itself closes; anything inside the panel is a sibling subtree, so
        // a panel click never reaches this handler.
        if (dismissable) onCloseRef.current('backdrop');
    };

    const handlePanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const panel = panelRef.current;
        if (panel !== null) cycleTabFocus(event, panel);
    };

    const theme = useTheme();
    // Theme derivations under consumer style — consumer wins (Button.tsx merge rule).
    const panelStyle = { ...surfaceStyle(theme), ...style };
    const backdropStyleMerged = { ...scrimStyle(theme), ...backdropStyle };

    const titleId = useId();

    // SSR guard: the portal target only exists in the document.
    if (typeof document === 'undefined') return null;

    // The wrapper is always in the DOM (portal target document.body) so `data-state` can express
    // BOTH contract values; `hidden` keeps the closed spell inert without any CSS. The layer is
    // the fixed viewport-covering context for scrim + centered panel (MUI Modal anatomy).
    return createPortal(
        <div data-overlay="modal" data-state={open ? 'open' : 'closed'} hidden={!open} style={overlayLayerStyle}>
            <div
                data-backdrop="modal"
                className={backdropClassName}
                style={{ position: 'absolute', inset: 0, ...backdropStyleMerged }}
                onClick={handleBackdropClick}
            />
            <div style={CENTER_CELL}>
                <div
                    ref={panelRef}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={title !== undefined ? titleId : undefined}
                    tabIndex={-1}
                    data-state={open ? 'open' : 'closed'}
                    className={className}
                    style={{ ...PANEL_BASE, ...panelStyle }}
                    onKeyDown={handlePanelKeyDown}
                >
                    {/* The header row: h2 grows (flex 1), the close glyph pins trailing — the MUI
                        Dialog title bar. Always rendered (the pinned contract: the close button
                        is buttons[0] in every story), the title slot filling only when given. */}
                    <div style={HEADER_ROW}>
                        {title !== undefined && <h2 id={titleId} style={{ flex: 1, margin: 0 }}>{title}</h2>}
                        <button type="button" aria-label="Close" style={CLOSE_RESET} onClick={() => onCloseRef.current('button')}>
                            {'\u00d7'}
                        </button>
                    </div>
                    {children}
                </div>
            </div>
        </div>,
        document.body
    );
});
