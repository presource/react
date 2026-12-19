// Placement math shared by Popover and Tooltip: given an anchor rect, the surface's measured size,
// a preferred placement and the viewport, resolve where the surface goes — flipping to the opposite
// side when the preferred one does not fit. Pure arithmetic (no DOM reads) so callers decide what
// counts as the anchor/surface/viewport and tests can pin exact numbers. happy-dom computes no
// layout (every rect/offset is zero unless stubbed), which makes the flip branches deterministic.

export type OverlayPlacement = 'top' | 'bottom' | 'left' | 'right';

// Gap (px) between anchor edge and surface edge. Not part of the pinned contract; one constant so
// Popover and Tooltip agree on what "anchored" spacing means by default.
export const OVERLAY_GAP = 8;

export type OverlayRect = {
    top: number;
    bottom: number;
    left: number;
    right: number;
    width: number;
    height: number;
};

export type ResolvedPosition = {
    top: number;
    left: number;
    // The side actually used after the fit check — may differ from the requested placement.
    placement: OverlayPlacement;
};

const OPPOSITE: Record<OverlayPlacement, OverlayPlacement> = {
    top: 'bottom',
    bottom: 'top',
    left: 'right',
    right: 'left'
};

// Does the surface fit on `placement` given the anchor rect, its own size and the viewport?
const fits = (
    placement: OverlayPlacement,
    anchor: OverlayRect,
    size: { width: number; height: number },
    viewport: { width: number; height: number }
): boolean => {
    switch (placement) {
        case 'bottom':
            return anchor.bottom + OVERLAY_GAP + size.height <= viewport.height;
        case 'top':
            return anchor.top - OVERLAY_GAP - size.height >= 0;
        case 'right':
            return anchor.right + OVERLAY_GAP + size.width <= viewport.width;
        case 'left':
            return anchor.left - OVERLAY_GAP - size.width >= 0;
    }
};

export const computeOverlayPosition = (
    anchor: OverlayRect,
    size: { width: number; height: number },
    placement: OverlayPlacement,
    viewport: { width: number; height: number }
): ResolvedPosition => {
    // Flip only on the requested side failing to fit; the opposite side is taken unconditionally
    // (a second fit check on the flipped side would add a third state nobody asked for).
    const resolved = fits(placement, anchor, size, viewport) ? placement : OPPOSITE[placement];

    // Vertical placements centre horizontally on the anchor; horizontal placements centre
    // vertically. Edge offsets come from the anchor side the surface sits against.
    const centeredLeft = anchor.left + (anchor.width - size.width) / 2;
    const centeredTop = anchor.top + (anchor.height - size.height) / 2;

    switch (resolved) {
        case 'bottom':
            return { top: anchor.bottom + OVERLAY_GAP, left: centeredLeft, placement: resolved };
        case 'top':
            return { top: anchor.top - size.height - OVERLAY_GAP, left: centeredLeft, placement: resolved };
        case 'right':
            return { top: centeredTop, left: anchor.right + OVERLAY_GAP, placement: resolved };
        case 'left':
            return { top: centeredTop, left: anchor.left - size.width - OVERLAY_GAP, placement: resolved };
    }
};
