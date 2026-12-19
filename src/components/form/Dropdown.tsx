import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// controlStyle derives the select visuals from the ThemeConfig PRIMITIVES (R1/R2), same derivation
// as Input.tsx — no `dropdown` key.
import { controlStyle, useTheme } from '../config';

// Dropdown: select passthrough per the family contract (see Input.tsx for the shared contract);
// visuals derive from the theme primitives via controlStyle. `options` renders <option> children from
// { label, value } pairs; explicit children win when both are given. A given `label` wraps the
// select (implicit association); without one the bare select renders.
export type DropdownProps = React.ComponentPropsWithoutRef<'select'> & {
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    options?: { label: string; value: string | number }[];
};

export const Dropdown = React.memo((props: DropdownProps) => {
    const { label, style, options, children, ...rest } = props;

    const mergedStyle = { ...controlStyle(useTheme()), ...style };

    const content = children ?? options?.map(({ label: optionLabel, value }) => (
        <option key={value} value={value}>{optionLabel}</option>
    ));

    return label !== undefined
        ? <label>{label}<select {...rest} style={mergedStyle}>{content}</select></label>
        : <select {...rest} style={mergedStyle}>{content}</select>;
});