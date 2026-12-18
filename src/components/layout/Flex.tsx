import React from 'react';

// Headless layout containers replacing packages/react/headless/components/layout/flex.tsx
// (@reloaded/headless). That reference builds FlexRow/FlexColumn through styledComponent, baking in
// `display: flex`, direction, gap/padding/margin scaling and justify/align/wrap defaults. Those
// `justify`/`align`/`wrap`/`spacing`/`isGrid` props are deliberately NOT carried over: the visual is
// the consumer's, supplied as `style`/`className`. This file imports no emotion, no styledComponent
// and emits no CSS — the components are semantically named, unstyled <div>s.
//
// Unlike the button, containers take native children rather than a `label`: a layout box's content is
// its subtree, and a `label` string inside one would be ambiguous with the accessible-name convention
// the button uses.
export type FlexRowProps = React.ComponentPropsWithoutRef<'div'> & {
    // The two styling-in channels, restated so the contract is readable without opening the base type.
    className?: string;
    style?: React.CSSProperties;
};

export type FlexColumnProps = React.ComponentPropsWithoutRef<'div'> & {
    // The two styling-in channels, restated so the contract is readable without opening the base type.
    className?: string;
    style?: React.CSSProperties;
};

// The only state a container owns is its intended axis, published as data-orientation (the
// Radix/Ariakit/React-Aria convention) so a consumer can target it with an attribute selector without
// the component knowing anything about their styling. Nothing else is invented: no data-state, no
// computed layout attributes.
export const FlexRow = React.memo((props: FlexRowProps) => {
    const { children, ...rest } = props;

    return (
        <div {...rest} data-orientation="row">
            {children}
        </div>
    );
});

export const FlexColumn = React.memo((props: FlexColumnProps) => {
    const { children, ...rest } = props;

    return (
        <div {...rest} data-orientation="column">
            {children}
        </div>
    );
});
