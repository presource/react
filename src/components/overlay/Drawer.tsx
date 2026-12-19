import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
// Relative imports — see Modal.tsx for the cycle rule. The panel skin derives from the theme
// PRIMITIVES via drawerStyle (inner-side border from borderColor+borderSize) and the scrim via
// scrimStyle (the `backdrop` primitive; aliased because the component destructures a
// `backdropStyle` PROP) — no drawer/drawerBackdrop keys (R1). overlayLayerStyle is the structural
// fixed layer (see themeUtils).
import { useTheme } from '../config';
import { backdropStyle as scrimStyle, drawerStyle, overlayLayerStyle } from '../config';
import { cycleTabFocus } from './focus';
import { lockBodyScroll, pushOverlayLayer, removeOverlayLayer, topOverlayLayer, unlockBodyScroll } from './stack';
import type { OverlayLayerEntry } from './stack';

// Drawer — the overlay+panel side sheet. Same lifecycle machinery as Modal (stack entry,
// ref-counted scroll lock, focus trap + restore, portal to document.body, data-state), pinned API:
// open / onClose / side ('left' | 'right', default 'right'). The side is published as data-side.
// STRUCTURE (MUI Drawer anatomy, the Modal carve-out): the portal wrapper is the fixed
// full-viewport layer; the panel anchors to its SIDE — inset-block 0 + the side edge 0 + maxWidth
// so wide content scrolls instead of swallowing the viewport — and the scrim covers everything
// behind. Token-derived styles (drawerStyle: inner-side composed border) skin it; the consumer's
// className/style own the rest.
export type DrawerSide = 'left' | 'right';

export type DrawerProps = {
    open: boolean;
    onClose: () => void;
    side?: DrawerSide;
    children?: React.ReactNode;
    // Panel styling channels (consumer wins over the derived panel surface).
    className?: string;
    style?: React.CSSProperties;
    // Backdrop styling channels (consumer wins over the derived scrim).
    backdropClassName?: string;
    backdropStyle?: React.CSSProperties;
};

// Side-anchored panel geometry: full height, hugging the named edge, capped width (MUI's drawer
// never exceeds most of the viewport), scrolling oversized content internally.
const sidePanel = (side: DrawerSide): React.CSSProperties => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    [side]: 0,
    maxWidth: '80vw',
    maxHeight: '100dvh',
    overflow: 'auto',
    zIndex: 1
});

export const Drawer = React.memo((props: DrawerProps) => {
    const { open, onClose, side = 'right', children, className, style, backdropClassName, backdropStyle } = props;

    const panelRef = useRef<HTMLDivElement>(null);
    const entryRef = useRef<OverlayLayerEntry | null>(null);
    const capturedFocusRef = useRef<HTMLElement | null>(null);
    // Stash for the deferred focus restore (see the passive effect below).
    const pendingRestoreRef = useRef<HTMLElement | null>(null);

    // Latest onClose for the stack entry's requestClose closure.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Same open/close lifecycle shape as Modal.tsx; the delta is that Drawer has no dismissable /
    // returnFocus knobs (pinned contract), so Esc and backdrop always close and restore always
    // targets the captured element (falling back to the previous top panel).
    useLayoutEffect(() => {
        const panel = panelRef.current;
        if (panel === null || !open) return undefined;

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
            dismissable: true,
            requestClose: () => onCloseRef.current()
        };
        entryRef.current = entry;
        pushOverlayLayer(entry);

        panel.focus({ preventScroll: true });

        return () => {
            entryRef.current = null;
            const wasTop = removeOverlayLayer(entry.id);
            unlockBodyScroll();

            if (wasTop) {
                // Stashed, not performed here — react-dom's resetAfterCommit re-focuses the
                // render-start element (the panel) after layout-effect cleanups; the passive
                // effect below runs after that pass and wins. Same mechanism as Modal.tsx.
                const target = capturedFocusRef.current;
                pendingRestoreRef.current =
                    target !== null && target.isConnected && target !== document.body
                        ? target
                        : (topOverlayLayer()?.panel ?? null);
            }
            capturedFocusRef.current = null;
        };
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

    const handlePanelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        const panel = panelRef.current;
        if (panel !== null) cycleTabFocus(event, panel);
    };

    const theme = useTheme();
    // Theme derivations under consumer style — consumer wins. The panel border lands on the INNER
    // side only (a left drawer's visible edge is borderLeft), composed from borderColor+borderSize.
    const panelStyle = { ...drawerStyle(theme, side), ...style };
    const backdropStyleMerged = { ...scrimStyle(theme), ...backdropStyle };

    if (typeof document === 'undefined') return null;

    // Always-mounted wrapper (hidden when closed) so data-state expresses both contract values.
    // The layer is the fixed viewport-covering context; the scrim and the side-anchored panel are
    // its children (MUI Drawer anatomy — Modal.tsx's carve-out).
    return createPortal(
        <div data-overlay="drawer" data-side={side} data-state={open ? 'open' : 'closed'} hidden={!open} style={overlayLayerStyle}>
            <div
                data-backdrop="drawer"
                className={backdropClassName}
                style={{ position: 'absolute', inset: 0, ...backdropStyleMerged }}
                onClick={() => onCloseRef.current()}
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                tabIndex={-1}
                data-state={open ? 'open' : 'closed'}
                data-side={side}
                className={className}
                style={{ ...sidePanel(side), ...panelStyle }}
                onKeyDown={handlePanelKeyDown}
            >
                {children}
            </div>
        </div>,
        document.body
    );
});
