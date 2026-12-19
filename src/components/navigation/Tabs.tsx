import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The tab skins derive from the theme PRIMITIVES (rem numbers, borders composed from
// borderColor+borderSize — no tabs/tab/tabActive/tabsPanel keys, R1); the accent for the active tab
// is accentColor ?? the --presource-accent var chain (colors family).
import { borderSideStyle, rem, useTheme } from '../config';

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
    // tablist root merge under the derived strip skin (structural default < token-derived <
    // consumer style) — consumer wins. Per-tab buttons derive their own skin (reset default <
    // token-derived < active accent); they own no consumer style prop.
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

// Component-owned STRUCTURAL defaults (R1) — merged FIRST, so the token-derived styles override
// them and the consumer `style` prop wins over everything (merge order everywhere:
// default < derived < consumer). With zero theme these values are what make a <Tabs> look like
// tabs: horizontal strip + reset buttons + a padded panel with an enter animation. Numeric values
// are rem numbers (0.25 = 4px) so the structural defaults share the theme's rem contract (R4). The
// animation NAME references the @keyframes in src/styles/presource.css; without that opt-in
// import the animation-name simply resolves to nothing (no error, no animation). Structural gap
// goes through rem() so it renders as '0.25rem' (= 4px) — a BARE number would render as px.
const TAB_STRIP_DEFAULT: React.CSSProperties = { display: 'flex', gap: rem(0.25) };
// The reset keeps the visual-neutral keys (background/cursor/font/color) but NO border:'none'
// string (R5): edges arrive only through the token-derived borderBottom on the strip and the
// active tab's composed borderBottom.
const TAB_BUTTON_DEFAULT: React.CSSProperties = {
    background: 'none',
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit',
    transition: TAB_TRANSITION
};
const PANEL_DEFAULT: React.CSSProperties = {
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

    // default < derived (borderBottom from borderColor+borderSize, R5) < consumer style (the
    // ThemedTabs play pins consumer-wins on the root).
    const mergedListStyle = { ...TAB_STRIP_DEFAULT, ...borderSideStyle(theme, 'Bottom'), ...style };

    // The accent for the active tab: accentColor when given, else the --presource-accent var chain
    // (provider var > :root > fallback) — happy-dom keeps the var() string verbatim, a real browser
    // resolves it. Both the active color and the active underline compose from this one value.
    const accent = theme.accentColor ?? 'var(--presource-accent, #2563eb)';

    return (
        // Fragment, NOT a nested wrapper: the tabpanel is a SIBLING of the tablist root so a
        // derived `display: flex` can never pull the panel into the strip (the pre-T2
        // one-row layout bug). Both land in the consumer's DOM slot via {...rest} above.
        <>
            <div {...rest} role="tablist" style={mergedListStyle}>
                {tabs.map((tab, index) => {
                    const active = tab.id === value;

                    // default < derived < active accent (active last). Padding is the base padding
                    // token; inactive color is the base color token; the active tab's color AND
                    // composed borderBottom (accent-colored, borderSize width — R5) win when active.
                    const tabStyle: React.CSSProperties = {
                        ...TAB_BUTTON_DEFAULT,
                        ...(theme.padding !== undefined && { padding: rem(theme.padding) }),
                        ...(theme.color !== undefined && { color: theme.color }),
                        ...(active
                            ? {
                                color: accent,
                                ...(theme.borderSize !== undefined && {
                                    borderBottom: `${rem(theme.borderSize)} solid ${accent}`
                                })
                            }
                            : {})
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
                // Padding derives from the base padding token (half of it, like the popup surfaces).
                <div
                    key={value}
                    id={`presource-panel-${value}`}
                    role="tabpanel"
                    aria-labelledby={`presource-tab-${value}`}
                    style={{
                        ...PANEL_DEFAULT,
                        ...(theme.padding !== undefined && { padding: rem(theme.padding / 2) })
                    }}
                >
                    {renderPanel(value)}
                </div>
            )}
        </>
    );
});
