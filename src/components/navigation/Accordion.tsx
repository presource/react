import React from 'react';
import { useStateHook } from '../../hooks';
import { useTheme } from '../config';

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
    // container merge under the `accordion` theme key — consumer wins. Each item wrapper merges
    // the `accordionItem` key (no per-item consumer prop).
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

// Headless Accordion replaces the hand-rolled Collapsible/<details> patterns (story-generator
// Collapsible, provider <details>): button + region wiring (aria-expanded/controls, labelled
// region), data-open per item wrapper as the styling hook. Hybrid controlled/uncontrolled: the
// openIds prop wins when present, otherwise useStateHook state seeded from defaultOpenIds.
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
    const containerStyle = theme.accordion;
    const mergedContainerStyle = containerStyle ? { ...containerStyle, ...style } : style;

    return (
        <div {...rest} style={mergedContainerStyle}>
            {items.map((item) => {
                const isOpen = open.includes(item.id);

                return (
                    <div key={item.id} data-open={isOpen ? 'true' : 'false'} style={theme.accordionItem}>
                        <button
                            type="button"
                            id={`presource-accordion-header-${item.id}`}
                            aria-expanded={isOpen}
                            aria-controls={`presource-accordion-panel-${item.id}`}
                            onClick={() => toggle(item.id)}
                        >
                            {item.header}
                        </button>
                        {isOpen && (
                            <div
                                id={`presource-accordion-panel-${item.id}`}
                                role="region"
                                aria-labelledby={`presource-accordion-header-${item.id}`}
                            >
                                {item.content}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
});