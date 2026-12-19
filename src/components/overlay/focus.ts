// Focus helpers for the overlay family: the tabbable-descendant query, initial focus, and the
// Tab cycle. Mirrors packages/loadscript/harness/src/frontend/ui/dialog.ts (FOCUSABLE_SELECTOR +
// focusablesWithin + the Tab branch of its keydown handler) so the repo's one modal vocabulary
// stays consistent; the React-side cycle takes a minimal event shape so both DOM and React
// keyboard events satisfy it.

// Same selector list as the harness reference. `[tabindex]` is filtered below: -1 is
// programmatic-only and must not join the cycle.
export const FOCUSABLE_SELECTOR = [
    'a[href]',
    'area[href]',
    'button',
    'input',
    'select',
    'textarea',
    'iframe',
    'object',
    'embed',
    'summary',
    '[contenteditable="true"]',
    '[tabindex]'
].join(',');

// Minimal event shape the Tab cycle needs — React.KeyboardEvent satisfies it structurally.
export type TabKeyEvent = {
    key: string;
    shiftKey: boolean;
    preventDefault: () => void;
};

// Tabbable descendants in DOM order. No layout engine is assumed, so visibility is decided from
// attributes (`hidden`, `inert`) rather than client rects.
export const focusablesWithin = (panel: HTMLElement): HTMLElement[] =>
    Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
        if (element.hasAttribute('disabled')) return false;
        if (element.tabIndex < 0) return false;
        if (element.closest('[hidden]') !== null) return false;
        if (element.closest('[inert]') !== null) return false;
        return true;
    });

// Focus the first tabbable descendant, falling back to the panel itself (an overlay with only
// static text still needs a focus holder for Escape/Tab handling).
export const focusFirst = (panel: HTMLElement): void => {
    const first = focusablesWithin(panel)[0];
    (first ?? panel).focus({ preventScroll: true });
};

// Tab/Shift+Tab wrap inside the panel: last->first on forward Tab, first->last on Shift+Tab, and
// focus landing outside the cycle enters at the appropriate end. Matches the reference's cycle.
export const cycleTabFocus = (event: TabKeyEvent, panel: HTMLElement): void => {
    if (event.key !== 'Tab') return;

    const focusables = focusablesWithin(panel);
    if (focusables.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    const index = active instanceof HTMLElement ? focusables.indexOf(active) : -1;

    if (index === -1) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
        return;
    }

    if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
        return;
    }

    if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
    }
};
