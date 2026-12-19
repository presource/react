import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The switch surface derives from the theme primitives: buttonStyle (base background/color, border
// composed from borderColor+borderSize, base radius/padding/fontSize) plus accentStyle's tint —
// no `switch` key (R1).
import { accentStyle, buttonStyle, useTheme } from '../config';

// Switch: a <button type="button"> carrying role="switch" + aria-checked, so keyboard
// and form semantics come free from the native element while every visual stays the consumer's
// (family contract, Input.tsx). The component is fully controlled — `checked` is required and
// onChange publishes the NEXT value (!checked) plus the native click event; there is no internal
// state to drift. Owned state is published the Ariakit way: aria-checked ("true"|"false") and
// data-checked ("true"|"false"). The theme channel derives from the primitives (buttonStyle +
// accentStyle), merged under the consumer's `style` prop — consumer wins.
//
// `role`/`aria-checked`/`data-checked` are placed AFTER the spread (RadioBox.tsx rule): the
// component's name is the promise, so a stray rest value cannot demote it to a plain button.
// A given `label` renders as the button's content (the accessible name); without one the button
// is empty and the consumer supplies content via children.
// 'onChange' is omitted from the button base because DOMAttributes carries a FormEventHandler
// onChange — intersecting the two would poison the switch's (checked, event) signature.
export type SwitchProps = Omit<React.ComponentPropsWithoutRef<'button'>, 'onChange'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    checked: boolean;
    onChange?: (checked: boolean, event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const Switch = React.memo((props: SwitchProps) => {
    const { label, style, className, checked, onChange, onClick, children, ...rest } = props;

    const mergedStyle = { ...buttonStyle(useTheme()), ...accentStyle(useTheme()), ...style };

    // Every click flips: the published next value is the mirror of the current one. A consumer
    // onClick (if any) is invoked first so the switch contract never swallows it.
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        onChange?.(!checked, event);
    };

    return (
        <button
            {...rest}
            type="button"
            className={className}
            style={mergedStyle}
            role="switch"
            aria-checked={checked}
            data-checked={String(checked)}
            onClick={handleClick}
        >
            {label ?? children}
        </button>
    );
});