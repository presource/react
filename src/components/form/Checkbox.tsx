import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle
// (src/index.ts -> components -> form -> Checkbox.tsx -> src/index.ts). Same rule as Input.tsx.
// accentStyle derives the tint from the theme primitives (accentColor ?? colors.primary) — no
// `checkbox` key (R1).
import { accentStyle, useTheme } from '../config';

// Checkbox: the family contract of Input.tsx (consumer owns every visual, no emotion, no
// CSS, no class names of its own). The accent derives from the theme primitives via accentStyle,
// merged under the consumer's `style` prop — consumer wins; with no tokens the derivation yields
// undefined-valued keys and no style attr lands. Owned state is published the
// Ariakit way as data-* attributes: data-checked ("true"|"false"), data-indeterminate and
// data-disabled (boolean attributes, present only when true). A given `label` wraps the input
// (implicit association => accessible name); without one the bare input renders.
//
// `indeterminate` is a DOM PROPERTY, not an attribute — it cannot ride the JSX spread, so it is
// applied through a ref in a layout effect (ref-set), which is also why it is not a pinned prop
// of the native input type.
export type CheckboxProps = Omit<React.ComponentPropsWithoutRef<'input'>, 'onChange'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'input'>; the declarations are identical.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    // Set through the component's ref (see Checkbox above) and mirrored as
    // data-indeterminate; never forwarded to the input's attribute list.
    indeterminate?: boolean;
    // The family signature: the next checked value FIRST, then the native event (the native
    // React.ChangeEvent still rides along for event-level needs). Hence the Omit on 'onChange'.
    onChange?: (checked: boolean, event: React.ChangeEvent<HTMLInputElement>) => void;
};

export const Checkbox = React.memo((props: CheckboxProps) => {
    const { label, style, className, indeterminate, onChange, ...rest } = props;

    // Theme grab per the family contract: a <Theme theme={{ accentColor: ... }}> ancestor tints
    // every checkbox beneath it; the consumer's own style prop wins the merge.
    const mergedStyle = { ...accentStyle(useTheme()), ...style };

    // Controlled when `checked` is defined, uncontrolled otherwise — the standard React split.
    // Uncontrolled state lives here (seeded from `defaultChecked`) so data-checked keeps
    // tracking the truth after a click, which a pure defaultChecked pass-through could not:
    // the DOM would change without a re-render and the published data-* would go stale.
    const controlled = props.checked !== undefined;
    const [internalChecked, setInternalChecked] = React.useState(() => Boolean(props.defaultChecked));
    const isChecked = controlled ? props.checked : internalChecked;
    const disabled = props.disabled === true;

    // indeterminate is ref-set (see the type comment above): the layout effect runs before the
    // browser paints, so the property is never briefly out of sync with the rendered frame.
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    React.useLayoutEffect(() => {
        if (inputRef.current) {
            inputRef.current.indeterminate = Boolean(indeterminate);
        }
    }, [indeterminate]);

    // One handler for both regimes: the native event carries the post-click checked value, the
    // internal state only moves in the uncontrolled regime (controlled inputs are driven by
    // the consumer's re-render of the `checked` prop).
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const next = event.target.checked;
        if (!controlled) {
            setInternalChecked(next);
        }
        onChange?.(next, event);
    };

    // `type` is forced to 'checkbox' after the spread (RadioBox.tsx rule — the component's name
    // is the promise); the explicit checked/disabled/data-* likewise sit after the spread so the
    // published contract wins over anything the rest carries.
    const input = (
        <input
            {...rest}
            ref={inputRef}
            type="checkbox"
            className={className}
            style={mergedStyle}
            checked={isChecked}
            disabled={disabled}
            data-checked={String(isChecked)}
            data-indeterminate={indeterminate ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
            onChange={handleChange}
        />
    );

    return label !== undefined ? <label>{label}{input}</label> : input;
});