import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// groupStyle derives the group's layout intent from the theme primitives (flex strip, gap = base
// padding / 2) — no `checkboxGroup` key (R1).
import { groupStyle, useTheme } from '../config';
import { Checkbox } from './Checkbox';

// CheckboxGroup: renders one Checkbox per option and keeps the checked set in the
// consumer's `values` array — the group is fully controlled (no internal state), so `values` is
// the single source of truth and onChange hands back the COMPLETE next array. Toggling an option
// removes its value when present or appends it when absent (existing order is preserved on
// removal; additions land at the end).
//
// The container publishes its layout intent as data-orientation (Ariakit convention), the theme
// channel derives from the base primitives via groupStyle merged under the consumer's style
// (consumer wins), and className/style pass through to the container div. Per-option visuals stay
// the consumers': each Checkbox receives the consumer's className/style channels untouched, and the
// group adds no styling of its own.
export type CheckboxGroupOption = {
    label: string;
    value: string | number;
    disabled?: boolean;
};

// 'onChange' is omitted from the div base because DOMAttributes carries a FormEventHandler
// onChange — intersecting the two would poison the group's (values) signature at call sites.
export type CheckboxGroupProps = Omit<React.ComponentPropsWithoutRef<'div'>, 'onChange'> & {
    className?: string;
    style?: React.CSSProperties;
    options: CheckboxGroupOption[];
    values: (string | number)[];
    onChange?: (values: (string | number)[]) => void;
    orientation?: 'horizontal' | 'vertical';
};

export const CheckboxGroup = React.memo((props: CheckboxGroupProps) => {
    const { className, style, options, values, onChange, orientation, children, ...rest } = props;

    const mergedStyle = { ...groupStyle(useTheme()), ...style };

    // Toggle one value against the consumer's array: present => filtered out, absent => appended.
    // The full next array is what onChange publishes — the consumer never patches one slot.
    const toggle = (value: string | number) => {
        if (!onChange) return;
        onChange(values.includes(value)
            ? values.filter((existing) => existing !== value)
            : [...values, value]);
    };

    return (
        <div
            {...rest}
            className={className}
            style={mergedStyle}
            data-orientation={orientation}
        >
            {/* children win when given (escape hatch for bespoke layouts); otherwise the options
                render as checkboxes. Each checkbox is controlled by `values`, so data-checked on
                every option tracks the consumer's array on the very next render. */}
            {children ?? options.map(({ label, value, disabled }) => (
                <Checkbox
                    key={value}
                    label={label}
                    value={value}
                    disabled={disabled}
                    checked={values.includes(value)}
                    onChange={() => toggle(value)}
                />
            ))}
        </div>
    );
});