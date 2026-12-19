import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The bar's height/radius derive from the theme primitives via progressStyle (no `progress` key, R1).
import { progressStyle, useTheme } from '../config';

export type ProgressProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the derived bar surface (progressStyle over the theme primitives), merged under `style` —
    // consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // 0-100 scale against `max`; OMITTED means indeterminate (no aria-valuenow, data-indeterminate
    // present) — e.g. an upload whose total is unknown.
    value?: number;
    max?: number;
};

// Progress replaces the hand-rolled range/progressbar reads (userfiction registry):
// role="progressbar" with the aria value contract, data-indeterminate as the styling hook for the
// indeterminate state, skinned through progressStyle's derivation.
export const Progress = React.memo((props: ProgressProps) => {
    const { value, max = 100, style, ...rest } = props;

    // Indeterminate is exactly "value omitted" — 0 is a determinate value and keeps aria-valuenow.
    const indeterminate = value === undefined;

    const mergedStyle = { ...progressStyle(useTheme()), ...style };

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