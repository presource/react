import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The spinner's fontSize derives from the theme primitives via spinnerStyle (no `spinner` key, R1).
import { spinnerStyle, useTheme } from '../config';

export type SpinnerProps = React.ComponentPropsWithoutRef<'span'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the derived fontSize (spinnerStyle over the theme primitives), merged under `style` —
    // consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // Accessible name AND fallback text content. Kept simple on purpose: create-storyline bans
    // spinners, so this replaces only the generic `.sg-spinner` ring — the consumer's derivation
    // (or className animation) supplies whatever motion it wants; none is emitted here.
    label?: string;
};

// Spinner: role="status" with aria-label from `label` (the label wins as accessible name
// even when children override the visible text). No CSS ring is emitted — unstyled by default.
export const Spinner = React.memo((props: SpinnerProps) => {
    const { label, children, style, ...rest } = props;

    const mergedStyle = { ...spinnerStyle(useTheme()), ...style };

    return (
        <span {...rest} role="status" aria-label={label} style={mergedStyle}>
            {children ?? label}
        </span>
    );
});