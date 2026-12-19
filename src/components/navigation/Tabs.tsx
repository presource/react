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
    // When given, a role="tabpanel" region renders BELOW the tablist for the active id (sibling
    // of the tablist root, not a child — see the fragment in the render below).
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

// Shared transition string for the tab buttons: background/color skin swaps through the motion
// tokens, so every theme animates hover/selection at the configured speed without shipping CSS.
const TAB_TRANSITION =
    'background var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1)), color var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))';

// Component-owned STRUCTURAL defaults (R1) — merged FIRST, so theme tabs/tab/tabsPanel keys
// override them and the consumer `style` prop wins over everything (merge order everywhere:
// default < theme < consumer). With zero theme these values are what make a <Tabs> look like
// tabs: horizontal strip + reset buttons + a padded panel with an enter animation. The
// animation NAME references the @keyframes in src/styles/presource.css; without that opt-in
// import the animation-name simply resolves to nothing (no error, no animation).
const TAB_STRIP_DEFAULT: React.CSSProperties = { display: 'flex', gap: 4 };
const TAB_BUTTON_DEFAULT: React.CSSProperties = {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit',
    padding: '8px 12px',
    transition: TAB_TRANSITION
};
const PANEL_DEFAULT: React.CSSProperties = {
    padding: '12px 4px',
    animation:
        'presource-panel-enter var(--presource-motion-normal, 200ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
};

// Tabs replaces the ~5 hand-rolled role="tablist" sites (create-storyline HomeDesk,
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

    // default < theme.tabs < consumer style (the ThemedTabs play pins consumer-wins on the root).
    const mergedListStyle = { ...TAB_STRIP_DEFAULT, ...theme.tabs, ...style };

    return (
        // Fragment, NOT a nested wrapper: the tabpanel is a SIBLING of the tablist root so a
        // theme `tabs { display: flex }` can never pull the panel into the strip (the pre-T2
        // one-row layout bug). Both land in the consumer's DOM slot via {...rest} above.
        <>
            <div {...rest} role="tablist" style={mergedListStyle}>
                {tabs.map((tab, index) => {
                    const active = tab.id === value;

                    // default < theme.tab < active accent default < theme.tabActive (last wins).
                    // The accent is an INLINE default (var() chain: provider var > :root >
                    // fallback) — a sheet rule with !important here would also stomp inline
                    // THEME colors like highContrast's inverted active tab.
                    const tabStyle = {
                        ...TAB_BUTTON_DEFAULT,
                        ...(theme.tab ?? {}),
                        ...(active ? { color: 'var(--presource-accent, #2563eb)' } : {}),
                        ...(active ? theme.tabActive ?? {} : {})
                    };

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
            </div>
            {renderPanel && (
                // key={value} REMOUNTS the panel on every tab change, replaying the enter
                // keyframe per selection — the cheap re-trigger the design direction asked for.
                <div
                    key={value}
                    id={`presource-panel-${value}`}
                    role="tabpanel"
                    aria-labelledby={`presource-tab-${value}`}
                    style={{ ...PANEL_DEFAULT, ...theme.tabsPanel }}
                >
                    {renderPanel(value)}
                </div>
            )}
        </>
    );
});
