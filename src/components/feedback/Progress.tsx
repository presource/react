import React from 'react';
import { useTheme } from '../config';

export type ProgressProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the `progress` key of the nearest <Theme> ancestor, merged under `style` — consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // 0-100 scale against `max`; OMITTED means indeterminate (no aria-valuenow, data-indeterminate
    // present) — e.g. an upload whose total is unknown.
    value?: number;
    max?: number;
};

// Headless Progress replaces the hand-rolled range/progressbar reads (userfiction registry):
// role="progressbar" with the aria value contract, data-indeterminate as the styling hook for the
// indeterminate state, themed through the `progress` key.
export const Progress = React.memo((props: ProgressProps) => {
    const { value, max = 100, style, ...rest } = props;

    // Indeterminate is exactly "value omitted" — 0 is a determinate value and keeps aria-valuenow.
    const indeterminate = value === undefined;

    const themedStyle = useTheme().progress;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    return (
        <div
            {...rest}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={indeterminate ? undefined : value}
            data-indeterminate={indeterminate ? '' : undefined}
            style={mergedStyle}
        />
    );
});