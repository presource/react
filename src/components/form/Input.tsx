import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// controlStyle derives the control visuals from the ThemeConfig PRIMITIVES (R1/R2): base
// background/color, border composed from borderColor+borderSize (R5), control radius = base radius
// minus border width, HALF base padding, base fontSize — all in rem (R3/R4), no `input` key.
// fieldStyle is the static label's stacked column and floatingLabelStyle the floating one's two
// states; both read the SAME primitives, no `input`/`label` key anywhere.
import { controlFocusStyle, controlStyle, fieldStyle, floatingLabelStyle, rem, useTheme } from '../config';
import { useStateHook } from '../../hooks';

// The label lift animates on the same custom-property chain as the tab/accordion transitions (R5):
// <Theme theme={{ motion: { fast } }}> or the opt-in sheet retime it, and the inline fallback keeps
// it moving with no sheet loaded.
const LABEL_TRANSITION =
    'transform var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1)), ' +
    'color var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1)), ' +
    'font-size var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))';

// Component-owned STRUCTURAL defaults (the Tabs/Accordion/Message carve-out) — merged FIRST so the
// token-derived styles override them and the consumer `style` wins over everything (default <
// derived < consumer). With zero theme tokens these are what make a labelled <Input> lay out
// correctly: the control fills its container (width 100%, so a field takes the maximum size its
// parent gives it instead of the browser's ~20-character default); `staticLabel` stacks the label
// ABOVE it, the default (false) overlays the label on the field's text line so it can lift onto the
// top edge — and that host is a block-level flex row for the same reason, so the field's percentage
// width has something to resolve against. The gap floor is a rem number (R4) — a bare number would
// render as px. The border transition animates the focus ring swap at the theme's configured speed.
const INPUT_DEFAULT: React.CSSProperties = {
    width: '100%',
    transition: 'border-color var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
};
const STATIC_LABEL_DEFAULT: React.CSSProperties = { display: 'flex', flexDirection: 'column' };
const STATIC_LABEL_GAP_FLOOR = rem(0.25);
const FLOATING_HOST_DEFAULT: React.CSSProperties = { display: 'flex', position: 'relative' };
// Resting position: centred on the field's own line, from the left edge (floatingLabelStyle adds
// the control's inline padding so the glyph lines up with the value). pointerEvents 'none' keeps
// clicks landing on the field, and the `<label>` wrapper already carries the a11y association.
const FLOATING_LABEL_DEFAULT: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: '50%',
    margin: 0,
    transform: 'translateY(-50%)',
    pointerEvents: 'none',
    transition: LABEL_TRANSITION
};
// Lifted position: the label's own vertical centre sitting ON the top border line (the background
// chip floatingLabelStyle adds is what breaks the line, Material's notch).
const FLOATING_LABEL_LIFTED: React.CSSProperties = { top: 0 };

// Input: same family contract as Button — the consumer owns every visual. The theme channel is the
// base primitives of the nearest <Theme> ancestor (../config/theme), derived via controlStyle and
// merged under the consumer's `style` prop (consumer wins). A given `label` wraps the input
// (implicit association => accessible name) and `staticLabel` picks its layout; without one the bare
// input renders.
export type InputProps = React.ComponentPropsWithoutRef<'input'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'input'>; the declarations are identical.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    // true puts the label in its normal place — a plain block ABOVE the control. Left false (the
    // default) the label is the Material one: it rests on the control's own text line and lifts
    // onto the top border edge while the field is focused or filled.
    staticLabel?: boolean;
};

export const Input = React.memo((props: InputProps) => {
    const { label, staticLabel = false, style, onFocus, onBlur, onChange, ...rest } = props;

    const theme = useTheme();

    // The floating label distinguishes FOCUSED (lifted + accent) from merely FILLED (lifted, base
    // color), so focus is tracked locally and the value read from `value` when the consumer controls
    // it — otherwise from the last typed event, seeded by `defaultValue`.
    const focusedHook = useStateHook(false);
    const typedHook = useStateHook(props.defaultValue !== undefined ? String(props.defaultValue) : '');
    const focused = focusedHook();
    const filled = (props.value !== undefined ? String(props.value) : typedHook()) !== '';

    // Structural width first, then the theme's control skin, then the FOCUSED accent skin while
    // the field holds focus, then the consumer — a consumer `style={{ width }}` still wins over
    // the 100% default, and over the focus ring where it names a key.
    const mergedStyle = focused
        ? { ...INPUT_DEFAULT, ...controlStyle(theme), ...controlFocusStyle(theme), ...style }
        : { ...INPUT_DEFAULT, ...controlStyle(theme), ...style };

    // The consumer's own handlers run after the local bookkeeping, never instead of it.
    const controlProps = {
        ...rest,
        onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
            focusedHook(true);
            onFocus?.(event);
        },
        onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
            focusedHook(false);
            onBlur?.(event);
        },
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
            if (props.value === undefined) typedHook(event.target.value);
            onChange?.(event);
        }
    };

    if (label === undefined) return <input {...controlProps} style={mergedStyle} />;

    if (staticLabel) {
        const derived = fieldStyle(theme);
        // fieldStyle's gap (base padding/4) with a structural floor: an undefined-valued derivation
        // would otherwise erase the default and stack the label flush onto the field.
        const labelStyle = { ...STATIC_LABEL_DEFAULT, ...derived, gap: derived.gap ?? STATIC_LABEL_GAP_FLOOR };

        return (
            <label style={labelStyle}>
                {label}
                <input {...controlProps} style={mergedStyle} />
            </label>
        );
    }

    const floated = focused || filled;
    const labelStyle = {
        ...FLOATING_LABEL_DEFAULT,
        ...(floated && FLOATING_LABEL_LIFTED),
        ...floatingLabelStyle(theme, floated ? 'floated' : 'resting', focused)
    };

    return (
        <label style={FLOATING_HOST_DEFAULT}>
            {/* The placeholder would collide with the resting label, so it waits for the lift —
                the Material rule. data-floating-label + data-state are the styling hooks. */}
            <input {...controlProps} placeholder={floated ? props.placeholder : undefined} style={mergedStyle} />
            <span data-floating-label data-state={floated ? 'floated' : 'resting'} style={labelStyle}>
                {label}
            </span>
        </label>
    );
});
