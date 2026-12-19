// Shared vocabulary for the overlay family (Modal/Popover/Tooltip/Drawer). Placement lives in
// ./position next to the math that consumes it; the side union lives in Drawer.tsx. Keeping the
// close-reason union here lets stack.ts (the shared Esc channel) type its requestClose without
// importing any component.

// Why a close happened. Modal surfaces it to onClose; the stack emits 'escape' and the backdrop
// click emits 'backdrop'; the header close button emits 'button'. Popover/Tooltip/Drawer treat it
// as informational (Drawer's onClose takes no argument per its pinned contract).
export type OverlayCloseReason = 'escape' | 'backdrop' | 'button';
