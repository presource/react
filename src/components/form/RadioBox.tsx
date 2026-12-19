import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// accentStyle derives the tint from the theme primitives (accentColor, falling back to
// colors.primary) — no `radio` key (R1).
import { accentStyle, useTheme } from '../config';

// RadioBox: a single radio input per the family contract (see Input.tsx); the accent tint derives
// from the theme primitives via accentStyle. `type` is forced to 'radio' after the spread — the
// component's name is the promise; grouping is the consumer's (name/value/checked flow through
// props). A given `label` wraps the input (implicit association); without one the bare input renders.
export type RadioBoxProps = React.ComponentPropsWithoutRef<'input'> & {
    className?: string;
    style?: React.CSSProperties;
    label?: string;
};

export const RadioBox = React.memo((props: RadioBoxProps) => {
    const { label, style, ...rest } = props;

    const mergedStyle = { ...accentStyle(useTheme()), ...style };

    return label !== undefined
        ? <label>{label}<input {...rest} type="radio" style={mergedStyle} /></label>
        : <input {...rest} type="radio" style={mergedStyle} />;
});