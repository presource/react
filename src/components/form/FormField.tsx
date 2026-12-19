import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
import { useTheme } from '../config';

// Headless FormField: the label/hint/error wrapper around a control (children). Wiring is the
// standard htmlFor/id pairing — `htmlFor` lands on the <label> and `id` rides the container via
// the div rest props, so a consumer binds `<FormField htmlFor="email">` + `<Input id="email">`
// with plain DOM semantics; the field adds no context magic the siblings could not read anyway.
// Owned state published Ariakit-style: data-invalid ("true") while an error is present and
// data-required ("true") on the label when required. Render order is label, hint, children,
// error — the control sits between its description and its complaint.
//
// Theme channel: the `field` key of the nearest <Theme> ancestor merged under the consumer's
// `style` on the container (consumer wins). ThemeConfig is open JSON, so the label/hint/error
// nodes can be themed later through sibling keys (fieldLabel, fieldHint, fieldError) without
// this component changing shape.
export type FormFieldProps = React.ComponentPropsWithoutRef<'div'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    className?: string;
    style?: React.CSSProperties;
    label?: React.ReactNode;
    hint?: React.ReactNode;
    error?: React.ReactNode;
    required?: boolean;
    htmlFor?: string;
};

export const FormField = React.memo((props: FormFieldProps) => {
    const { className, style, label, hint, error, required, htmlFor, children, ...rest } = props;

    const themedStyle = useTheme().field;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    // Error presence drives data-invalid; an empty string/undefined/false error is "no error"
    // (React renders nothing for those nodes, and an attribute must not lie about it).
    const hasError = error !== undefined && error !== null && error !== false && error !== '';

    return (
        <div
            {...rest}
            className={className}
            style={mergedStyle}
            data-invalid={hasError ? 'true' : undefined}
        >
            {label !== undefined && (
                <label htmlFor={htmlFor} data-required={required ? 'true' : undefined}>{label}</label>
            )}
            {hint !== undefined && <div>{hint}</div>}
            {children}
            {hasError && <div>{error}</div>}
        </div>
    );
});