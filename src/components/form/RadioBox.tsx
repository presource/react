import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
import { useTheme } from '../config';

// Headless RadioBox: a single radio input per the family contract (see Input.tsx); theme channel
// is the `radio` key. `type` is forced to 'radio' after the spread — the component's name is the
// promise; grouping is the consumer's (name/value/checked flow through props). A given `label`
// wraps the input (implicit association); without one the bare input renders.
export type HeadlessRadioBoxProps = React.ComponentPropsWithoutRef<'input'> & {
    className?: string;
    style?: React.CSSProperties;
    label?: string;
};

export const HeadlessRadioBox = React.memo((props: HeadlessRadioBoxProps) => {
    const { label, style, ...rest } = props;

    const themedStyle = useTheme().radio;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    return label !== undefined
        ? <label>{label}<input {...rest} type="radio" style={mergedStyle} /></label>
        : <input {...rest} type="radio" style={mergedStyle} />;
});