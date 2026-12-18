import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
import { useTheme } from '../config';

// Headless Input: same family contract as HeadlessButton — the consumer owns every visual. The
// theme channel is the `input` key of the nearest <Theme> ancestor (../config/theme), merged under
// the consumer's `style` prop (consumer wins). A given `label` wraps the input (implicit
// association => accessible name); without one the bare input renders.
export type HeadlessInputProps = React.ComponentPropsWithoutRef<'input'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'input'>; the declarations are identical.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
};

export const HeadlessInput = React.memo((props: HeadlessInputProps) => {
    const { label, style, ...rest } = props;

    const themedStyle = useTheme().input;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    return label !== undefined
        ? <label>{label}<input {...rest} style={mergedStyle} /></label>
        : <input {...rest} style={mergedStyle} />;
});