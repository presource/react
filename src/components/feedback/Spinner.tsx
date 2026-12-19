import React from 'react';
import { useTheme } from '../config';

export type SpinnerProps = React.ComponentPropsWithoutRef<'span'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the `spinner` key of the nearest <Theme> ancestor, merged under `style` — consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // Accessible name AND fallback text content. Kept simple on purpose: create-storyline bans
    // spinners, so this replaces only the generic `.sg-spinner` ring — the consumer's theme key
    // (or className animation) supplies whatever motion it wants; none is emitted here.
    label?: string;
};

// Headless Spinner: role="status" with aria-label from `label` (the label wins as accessible name
// even when children override the visible text). No CSS ring is emitted — unstyled by default.
export const Spinner = React.memo((props: SpinnerProps) => {
    const { label, children, style, ...rest } = props;

    const themedStyle = useTheme().spinner;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    return (
        <span {...rest} role="status" aria-label={label} style={mergedStyle}>
            {children ?? label}
        </span>
    );
});