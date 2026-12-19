import React from 'react';
import { useTheme } from '../config';

// One tab: id keys selection and the tab/panel wiring, label is the button content (and its
// accessible name), disabled opts the tab out of clicks and keyboard traversal.
export type TabItem = {
    id: string;
    label: React.ReactNode;
    disabled?: boolean;
};

// Omit 'onChange' from the div base: the controlled selection callback below shadows the DOM
// form-event onChange, and the intersection would poison the parameter type at call sites.
export type TabsProps = Omit<React.ComponentPropsWithoutRef<'div'>, 'onChange'> & {
    // Restated styling channels (identical declarations to the base type): className/style on the
    // tablist root merge under the `tabs` theme key — consumer wins. Per-tab buttons merge `tab`
    // then `tabActive` (active last, so tabActive overrides tab); they own no consumer style prop.
    className?: string;
    style?: React.CSSProperties;
    // Controlled contract: the parent owns `value` and hears every selection through onChange.
    value: string;
    onChange: (id: string) => void;
    tabs: TabItem[];
    // When given, a role="tabpanel" region renders beside the tablist for the active id.
    renderPanel?: (id: string) => React.ReactNode;
};

// Find the nearest selectable tab index from `from`, walking `direction` (+1/-1) with wraparound.
// Disabled tabs are skipped; if every tab is disabled (or only `from` exists), `from` is returned
// so the caller's equality guard turns the keypress into a no-op.
const findSelectable = (tabs: TabItem[], from: number, direction: number): number => {
    const count = tabs.length;
    // +count*step keeps the modulo argument positive for direction -1.
    for (let step = 1; step <= count; step++) {
        const index = (from + direction * step + count * step) % count;
        if (!tabs[index].disabled) return index;
    }
    return from;
};

// First/last selectable indices for Home/End (both end at `from` when everything is disabled).
const findFirstSelectable = (tabs: TabItem[]): number => tabs.findIndex((tab) => !tab.disabled);
const findLastSelectable = (tabs: TabItem[]): number => {
    for (let index = tabs.length - 1; index >= 0; index--) {
        if (!tabs[index].disabled) return index;
    }
    return -1;
};

// Headless Tabs replaces the ~5 hand-rolled role="tablist" sites (create-storyline HomeDesk,
// comfy ContentTabStrip, userfiction registry). Fully controlled; keyboard traversal follows the
// ARIA tabs pattern (ArrowLeft/Right with wrap, Home/End) and skips disabled tabs. Focus is NOT
// moved by traversal (the caller's value prop drives selection; roving focus would fight
// controlled parents). data-selected marks the active tab — the styling hook.
export const Tabs = React.memo((props: TabsProps) => {
    const { value, onChange, tabs, renderPanel, style, ...rest } = props;
    const theme = useTheme();

    // Keyboard: each key resolves a target index. Arrows traverse from the PRESSED tab (ARIA
    // pattern, wrap + disabled skip); Home/End are absolute. The change guard compares against the
    // current `value` — not the pressed index — so End on a non-active tab still selects.
    const handleKeyDown = (event: React.KeyboardEvent, index: number) => {
        let target = index;
        if (event.key === 'ArrowRight') target = findSelectable(tabs, index, 1);
        else if (event.key === 'ArrowLeft') target = findSelectable(tabs, index, -1);
        else if (event.key === 'Home') target = findFirstSelectable(tabs);
        else if (event.key === 'End') target = findLastSelectable(tabs);
        else return;

        event.preventDefault();
        if (target >= 0 && tabs[target].id !== value) onChange(tabs[target].id);
    };

    const listStyle = theme.tabs;
    const mergedListStyle = listStyle ? { ...listStyle, ...style } : style;

    return (
        <div {...rest} role="tablist" style={mergedListStyle}>
            {tabs.map((tab, index) => {
                const active = tab.id === value;

                // tab, then tabActive over it: the active variant wins on shared keys.
                const tabStyle = active ? { ...(theme.tab ?? {}), ...(theme.tabActive ?? {}) } : theme.tab;

                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        id={`presource-tab-${tab.id}`}
                        aria-selected={active}
                        aria-controls={`presource-panel-${tab.id}`}
                        // data-selected rides ONLY the active tab (absent otherwise), so consumers
                        // can style [data-selected] without an attribute-equality selector.
                        data-selected={active || undefined}
                        disabled={tab.disabled}
                        // Roving tabindex: one stop for the whole tablist, on the active tab.
                        tabIndex={active ? 0 : -1}
                        style={tabStyle}
                        // The disabled guard mirrors the browser: a programmatic click on a disabled
                        // tab must never select.
                        onClick={() => {
                            if (!tab.disabled) onChange(tab.id);
                        }}
                        onKeyDown={(event) => handleKeyDown(event, index)}
                    >
                        {tab.label}
                    </button>
                );
            })}
            {renderPanel && (
                <div
                    id={`presource-panel-${value}`}
                    role="tabpanel"
                    aria-labelledby={`presource-tab-${value}`}
                >
                    {renderPanel(value)}
                </div>
            )}
        </div>
    );
});