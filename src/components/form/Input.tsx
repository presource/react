import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// controlStyle derives the control visuals from the ThemeConfig PRIMITIVES (R1/R2): base
// background/color, border composed from borderColor+borderSize (R5), control radius = base radius
// minus border width, HALF base padding, base fontSize — all in rem (R3/R4), no `input` key.
import { controlStyle, useTheme } from '../config';

// Input: same family contract as Button — the consumer owns every visual. The theme channel is the
// base primitives of the nearest <Theme> ancestor (../config/theme), derived via controlStyle and
// merged under the consumer's `style` prop (consumer wins). A given `label` wraps the input (implicit
// association => accessible name); without one the bare input renders.
export type InputProps = React.ComponentPropsWithoutRef<'input'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'input'>; the declarations are identical.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
};

export const Input = React.memo((props: InputProps) => {
    const { label, style, ...rest } = props;

    const mergedStyle = { ...controlStyle(useTheme()), ...style };

    return label !== undefined
        ? <label>{label}<input {...rest} style={mergedStyle} /></label>
        : <input {...rest} style={mergedStyle} />;
});