import React from 'react';
import { useStateHook } from '../../hooks';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The item skin derives from the theme PRIMITIVES via borderStyle (composed border, R5) + the base
// radius/padding (rem, R3/R4) — no accordion/accordionItem keys (R1).
import { borderStyle, rem, useTheme } from '../config';

// One accordion entry: id keys open state and the header/region wiring, header is the button
// content, content the region body.
export type AccordionItem = {
    id: string;
    header: React.ReactNode;
    content: React.ReactNode;
};

// Omit 'onChange' from the div base: the ids callback below shadows the DOM form-event onChange,
// and the intersection would poison the parameter type at call sites.
export type AccordionProps = Omit<React.ComponentPropsWithoutRef<'div'>, 'onChange'> & {
    // Restated styling channels (identical declarations to the base type): className/style on the
    // container merge under the derived container skin — consumer wins. Each item wrapper derives
    // its border/radius from the primitives (no per-item consumer prop).
    className?: string;
    style?: React.CSSProperties;
    items: AccordionItem[];
    // Controlled open list; when omitted the component keeps its own state seeded from
    // defaultOpenIds. onChange reports the FULL next open-id list on every toggle.
    openIds?: string[];
    defaultOpenIds?: string[];
    onChange?: (ids: string[]) => void;
    // false (default): one open at a time — opening replaces, clicking the open item closes it.
    // true: toggling adds/removes ids independently.
    multiple?: boolean;
};

// Shared transition string for the header hover tint — motion tokens with inline fallbacks so
// the package animates at the configured speed even without the opt-in stylesheet.
const HEADER_TRANSITION =
    'background var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))';

// Component-owned STRUCTURAL defaults (R2) — merged FIRST (default < derived < consumer, same
// order as Tabs). Stacked container + reset header button make an <Accordion> an accordion with
// zero theme; the opt-in stylesheet skins hover/focus on the [data-open] > button hook. Structural
// gap goes through rem() so it renders as '0.25rem' (= 4px) — a BARE number would render as px.
// The reset carries NO border:'none' string (R5): edges arrive only through the derived
// item border (borderColor+borderSize composed at render time).
const CONTAINER_DEFAULT: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: rem(0.25) };
const HEADER_DEFAULT: React.CSSProperties = {
    background: 'none',
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit',
    textAlign: 'left',
    width: '100%',
    transition: HEADER_TRANSITION
};

// Region wrapper animation (R2): a grid-template-rows 0fr→1fr transition animates the region's
// height WITHOUT measuring it and WITHOUT unmounting content. The inner region div clips via
// overflow:hidden; the closed state is hidden from AT via aria-hidden on the region itself
// (display:none would kill the transition, so visibility rides the collapse + aria-hidden).
const regionWrapperStyle = (isOpen: boolean): React.CSSProperties => ({
    display: 'grid',
    gridTemplateRows: isOpen ? '1fr' : '0fr',
    transition:
        'grid-template-rows var(--presource-motion-normal, 200ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
});
const REGION_DEFAULT: React.CSSProperties = { overflow: 'hidden' };

// Accordion replaces the hand-rolled Collapsible/<details> patterns (story-generator
// Collapsible, provider <details>): button + region wiring (aria-expanded/controls, labelled
// region), data-open per item wrapper as the styling hook. Hybrid controlled/uncontrolled: the
// openIds prop wins when present, otherwise useStateHook state seeded from defaultOpenIds.
// Regions stay MOUNTED (unlike the pre-T2 conditional unmount) so open/close animates; closed
// regions carry aria-hidden so screen readers agree with the visual collapse.
export const Accordion = React.memo((props: AccordionProps) => {
    const { items, openIds, defaultOpenIds, onChange, multiple = false, style, ...rest } = props;

    // Uncontrolled state; undefined can never be STORED by useStateHook, and every write below is
    // an array, so the accessor's argument-driven read/write contract is safe here.
    const uncontrolledHook = useStateHook<string[]>(defaultOpenIds ?? []);

    // Controlled value wins; the uncontrolled read is the fallback.
    const open = openIds ?? uncontrolledHook();

    const toggle = (id: string) => {
        const isOpen = open.includes(id);

        // Single mode: opening replaces the list (and re-clicking the open item collapses it).
        // Multiple mode: plain add/remove membership.
        const next = multiple
            ? isOpen
                ? open.filter((candidate) => candidate !== id)
                : [...open, id]
            : isOpen
              ? []
              : [id];

        // Controlled parents re-render with their own openIds; only write the local state when
        // uncontrolled, so a controlled accordion never fights its parent.
        if (openIds === undefined) uncontrolledHook(next);
        onChange?.(next);
    };

    const theme = useTheme();
    // default < derived < consumer style. The container keeps its structural stacking; the gap
    // derives from the base padding (quarter of it — the FormField rhythm).
    const mergedContainerStyle = {
        ...CONTAINER_DEFAULT,
        ...(theme.padding !== undefined && { gap: rem(theme.padding / 4) }),
        ...style
    };
    // The item skin: composed border (R5) + base radius, and the header's padding is the base
    // padding token — all derived per item, no accordionItem key.
    const itemSkin = borderStyle(theme);
    const itemRadius = theme.borderRadius !== undefined ? rem(theme.borderRadius) : undefined;
    const headerPadding = theme.padding !== undefined ? rem(theme.padding) : undefined;

    return (
        <div {...rest} style={mergedContainerStyle}>
            {items.map((item) => {
                const isOpen = open.includes(item.id);

                return (
                    <div key={item.id} data-open={isOpen ? 'true' : 'false'} style={{ ...itemSkin, borderRadius: itemRadius }}>
                        <button
                            type="button"
                            id={`presource-accordion-header-${item.id}`}
                            aria-expanded={isOpen}
                            aria-controls={`presource-accordion-panel-${item.id}`}
                            style={{ ...HEADER_DEFAULT, ...(headerPadding !== undefined && { padding: headerPadding }) }}
                            onClick={() => toggle(item.id)}
                        >
                            {item.header}
                        </button>
                        <div style={regionWrapperStyle(isOpen)}>
                            <div
                                id={`presource-accordion-panel-${item.id}`}
                                role="region"
                                aria-labelledby={`presource-accordion-header-${item.id}`}
                                aria-hidden={!isOpen}
                                style={REGION_DEFAULT}
                            >
                                {item.content}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
});