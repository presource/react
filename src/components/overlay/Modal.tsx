import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
// Relative imports, not '@presource/react': a self-referencing barrel import would close an import
// cycle (same rule as clickable/Button.tsx). ../config never reaches back into components.
import { useTheme } from '../config';
// Aliased: the component destructures a `backdropStyle` PROP, so the backdrop DERIVATION takes the
// scrimStyle name (themeUtils.backdropStyle derives the scrim tint from the `backdrop` primitive).
import { backdropStyle as scrimStyle, surfaceStyle } from '../config';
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
    // BOTH contract values; `hidden` keeps the closed spell inert without any CSS.
    return createPortal(
        <div data-overlay="modal" data-state={open ? 'open' : 'closed'} hidden={!open}>
            <div
                data-backdrop="modal"
                className={backdropClassName}
                style={backdropStyleMerged}
                onClick={handleBackdropClick}
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title !== undefined ? titleId : undefined}
                tabIndex={-1}
                data-state={open ? 'open' : 'closed'}
                className={className}
                style={panelStyle}
                onKeyDown={handlePanelKeyDown}
            >
                {title !== undefined && <h2 id={titleId}>{title}</h2>}
                <button type="button" aria-label="Close" onClick={() => onCloseRef.current('button')}>
                    {'\u00d7'}
                </button>
                {children}
            </div>
        </div>,
        document.body
    );
});
