import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
// Relative imports — see Modal.tsx for the cycle rule. The tip skin derives from the theme
// PRIMITIVES via tooltipStyle (no `tooltip` key, R1).
import { useStateHook } from '../../hooks';
import { tooltipStyle, useTheme } from '../config';
import { computeOverlayPosition } from './position';
import type { OverlayPlacement, ResolvedPosition } from './position';

// Tooltip — the unified replacement for the `title=` attributes scattered through the
// repo. Wraps children in a trigger span whose hover AND focus events schedule the surface after
// delayMs (default 300); leaving blurs hides it immediately. The surface portals to document.body,
// carries role="tooltip" + data-state, and positions against the wrapper with the same flip math
// as Popover. The tip skin derives from the theme primitives via tooltipStyle; className/style own
// the rest of every visual.
export type TooltipProps = {
    // The tooltip's content (rendered verbatim inside the role="tooltip" node).
    content: React.ReactNode;
    children?: React.ReactNode;
    placement?: OverlayPlacement;
    // Show delay in ms; 0 shows synchronously on enter/focus. Hide is immediate either way.
    delayMs?: number;
    className?: string;
    style?: React.CSSProperties;
};

export const Tooltip = React.memo((props: TooltipProps) => {
    const { content, children, placement = 'top', delayMs = 300, className, style } = props;

    const visibleHook = useStateHook(false);
    const visible = visibleHook();
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const anchorRef = useRef<HTMLSpanElement>(null);
    const tipRef = useRef<HTMLDivElement>(null);

    const clearTimer = () => {
        if (timerRef.current !== null) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    };

    // Enter/focus: (re)schedule the show. A pending timer is cleared first so flicking across
    // children never double-fires.
    const scheduleShow = () => {
        clearTimer();
        if (delayMs > 0) {
            timerRef.current = setTimeout(() => {
                timerRef.current = null;
                visibleHook(true);
            }, delayMs);
        } else {
            visibleHook(true);
        }
    };

    // Leave/blur: cancel any pending show and hide now.
    const hide = () => {
        clearTimer();
        visibleHook(false);
    };

    // Unmount cancels a pending show so a dead tooltip never setStates into a torn-down tree.
    useEffect(() => clearTimer, []);

    // Position recomputes whenever the spell opens (and on placement change while open); the tip
    // node exists from first render (hidden), so the measure read happens after the hidden flag
    // is removed — same rule as Popover.tsx.
    const [position, setPosition] = useState<ResolvedPosition | null>(null);
    useLayoutEffect(() => {
        const tip = tipRef.current;
        const anchorEl = anchorRef.current;
        if (!visible || anchorEl === null || tip === null) {
            setPosition(null);
            return;
        }
        setPosition(
            computeOverlayPosition(
                anchorEl.getBoundingClientRect(),
                { width: tip.offsetWidth, height: tip.offsetHeight },
                placement,
                { width: window.innerWidth, height: window.innerHeight }
            )
        );
    }, [visible, placement]);

    const theme = useTheme();
    const mergedStyle = { ...tooltipStyle(theme), ...style };
    // Computed position under theme/consumer style (same precedence rule as Popover.tsx).
    const positionStyle: React.CSSProperties | undefined = position
        ? { position: 'fixed', top: position.top, left: position.left }
        : undefined;
    const finalStyle = positionStyle !== undefined || mergedStyle !== undefined ? { ...positionStyle, ...mergedStyle } : undefined;

    const tip = (
        <div
            ref={tipRef}
            role="tooltip"
            data-overlay="tooltip"
            data-state={visible ? 'open' : 'closed'}
            data-placement={position?.placement}
            hidden={!visible}
            className={className}
            style={finalStyle}
        >
            {content}
        </div>
    );

    if (typeof document === 'undefined') return null;

    return (
        <>
            {/* React's onFocus/onBlur are the focusin/focusout (bubbling) variants, so the wrapper
                catches focus landing on ANY descendant trigger element. */}
            <span ref={anchorRef} onMouseEnter={scheduleShow} onMouseLeave={hide} onFocus={scheduleShow} onBlur={hide}>
                {children}
            </span>
            {createPortal(tip, document.body)}
        </>
    );
});
