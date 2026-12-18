import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
import { useTheme } from '../config';

// Headless Dropdown: select passthrough per the family contract (see Input.tsx for the shared
// contract); theme channel is the `dropdown` key. `options` renders <option> children from
// { label, value } pairs; explicit children win when both are given. A given `label` wraps the
// select (implicit association); without one the bare select renders.
export type HeadlessDropdownProps = React.ComponentPropsWithoutRef<'select'> & {
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    options?: { label: string; value: string | number }[];
};

export const HeadlessDropdown = React.memo((props: HeadlessDropdownProps) => {
    const { label, style, options, children, ...rest } = props;

    const themedStyle = useTheme().dropdown;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    const content = children ?? options?.map(({ label: optionLabel, value }) => (
        <option key={value} value={value}>{optionLabel}</option>
    ));

    return label !== undefined
        ? <label>{label}<select {...rest} style={mergedStyle}>{content}</select></label>
        : <select {...rest} style={mergedStyle}>{content}</select>;
});