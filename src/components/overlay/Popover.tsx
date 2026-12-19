import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
// Relative imports — see Modal.tsx for the cycle rule. useStateHook is this package's own local
// state hook (hooks/local/state.ts), used here for the uncontrolled open spell. The surface skin
// derives from the theme PRIMITIVES via surfaceStyle (no `popover` key, R1).
import { useStateHook } from '../../hooks';
import { surfaceStyle, useTheme } from '../config';
import { computeOverlayPosition } from './position';
import type { OverlayPlacement, ResolvedPosition } from './position';
import { pushOverlayLayer, removeOverlayLayer } from './stack';

// Popover — the unified anchor-positioned surface replacing the hand-rolled menus the
// inventory found. Pinned API: open?/onOpenChange? (controlled when `open` is provided, otherwise
// uncontrolled via defaultOpen + the trigger), anchor?: HTMLElement | null positioning with a
// top|bottom|left|right placement that FLIPS when the preferred side does not fit, click-outside +
// Escape close, portal to document.body, data-state. With no anchor the surface renders INLINE
// (no portal, no positioning math) — the fallback the contract pins. The surface skin derives from
// the theme primitives via surfaceStyle; className/style own the rest of every visual;
// data-placement exposes the resolved side for consumers.
export type PopoverProps = {
    // Surface content.
    children?: React.ReactNode;
    // Node rendered as the trigger; clicking it toggles (and always notifies onOpenChange).
    trigger?: React.ReactNode;
    // The element the surface positions against and click-outside spares. Null/omitted => inline.
    anchor?: HTMLElement | null;
    placement?: OverlayPlacement;
    // Controlled visibility: provided => the parent owns it; omitted => internal defaultOpen state.
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
    style?: React.CSSProperties;
};

export const Popover = React.memo((props: PopoverProps) => {
    const { children, trigger, anchor, placement = 'bottom', open: openProp, defaultOpen, onOpenChange, className, style } =
        props;

    // Uncontrolled spell; ignored whenever the controlled prop is present.
    const openHook = useStateHook(defaultOpen ?? false);
    const open = openProp !== undefined ? openProp : openHook();

    const surfaceRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLSpanElement>(null);
    const onOpenChangeRef = useRef(onOpenChange);
    onOpenChangeRef.current = onOpenChange;

    const setOpen = (next: boolean) => {
        // Controlled mode notifies only; the parent decides. Uncontrolled writes its own state.
        if (openProp === undefined) openHook(next);
        onOpenChangeRef.current?.(next);
    };

    // Resolved side + coordinates, recomputed when the spell opens or the inputs change. Null =>
    // unpositioned (inline fallback or closed spell).
    const [position, setPosition] = useState<ResolvedPosition | null>(null);

    useLayoutEffect(() => {
        const surface = surfaceRef.current;
        if (!open || anchor == null || surface === null) {
            setPosition(null);
            return;
        }
        setPosition(
            computeOverlayPosition(
                anchor.getBoundingClientRect(),
                // offsetWidth/Height force a synchronous layout read AFTER the hidden flag is
                // removed, so a real browser measures the mounted content; happy-dom reads 0
                // unless a test stubs it.
                { width: surface.offsetWidth, height: surface.offsetHeight },
                placement,
                { width: window.innerWidth, height: window.innerHeight }
            )
        );
    }, [open, anchor, placement]);

    // Join the shared stack while open so Escape rides the top-layer channel (and a popover under
    // an open modal does not steal the press). No focus trap: the contract asks for click-outside
    // and Escape only.
    useLayoutEffect(() => {
        if (!open) return undefined;
        const id = pushOverlayLayer({
            id: 0,
            panel: surfaceRef.current,
            trapFocus: false,
            dismissable: true,
            requestClose: (reason) => {
                if (reason === 'escape') setOpen(false);
            }
        });
        // Block body: EffectCallback's destructor must return void, and removeOverlayLayer's
        // wasTop answer is meaningless for a layer that simply closed.
        return () => {
            removeOverlayLayer(id);
        };
        // setOpen closes over this render's props; the effect re-runs on every open spell, which
        // is the only window the listener matters in.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Click-outside: mousedown anywhere outside the surface, the trigger and the anchor closes.
    useEffect(() => {
        if (!open) return undefined;
        const onDocumentMouseDown = (event: MouseEvent) => {
            const target = event.target as Node | null;
            if (target === null || !target.isConnected) return;
            if (surfaceRef.current?.contains(target)) return;
            if (triggerRef.current?.contains(target)) return;
            if (anchor?.contains(target)) return;
            setOpen(false);
        };
        document.addEventListener('mousedown', onDocumentMouseDown);
        return () => document.removeEventListener('mousedown', onDocumentMouseDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, anchor]);

    const theme = useTheme();
    const mergedStyle = { ...surfaceStyle(theme), ...style };

    // Computed position rides UNDER theme/consumer style: an unstyled popover gets fixed+top+left,
    // and a themed one can override any of those keys deliberately.
    const positionStyle: React.CSSProperties | undefined = position
        ? { position: 'fixed', top: position.top, left: position.left }
        : undefined;
    const finalStyle = positionStyle !== undefined || mergedStyle !== undefined ? { ...positionStyle, ...mergedStyle } : undefined;

    const surface = (
        <div
            ref={surfaceRef}
            data-overlay="popover"
            data-state={open ? 'open' : 'closed'}
            data-placement={position?.placement}
            hidden={!open}
            className={className}
            style={finalStyle}
        >
            {children}
        </div>
    );

    // The trigger wrapper owns the toggle click and the click-outside containment check.
    const triggerNode =
        trigger !== undefined ? (
            <span ref={triggerRef} onClick={() => setOpen(!open)}>
                {trigger}
            </span>
        ) : null;

    if (typeof document === 'undefined') return null;

    // No anchor => inline fallback: the surface stays in the parent tree (no portal, no position).
    if (anchor == null) {
        return (
            <>
                {triggerNode}
                {surface}
            </>
        );
    }

    return (
        <>
            {triggerNode}
            {createPortal(surface, document.body)}
        </>
    );
});

// Menu is this family's list-surface name — a trivial alias of Popover per the pinned contract
// ("export Menu as an alias/re-export if trivial"). Consumers may import either name.
export const Menu = Popover;
export type MenuProps = PopoverProps;
