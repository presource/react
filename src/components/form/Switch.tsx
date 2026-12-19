import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The switch surface derives from the theme primitives: buttonStyle (base background/color, border
// composed from borderColor+borderSize, base radius/padding/fontSize) plus accentStyle's tint —
// no `switch` key (R1).
import { accentStyle, useTheme } from '../config';
import type { ThemeConfig } from '../config';
import { rem } from '../config';

// Switch: a <button type="button"> carrying role="switch" + aria-checked, so keyboard
// and form semantics come free from the native element while every visual stays the consumer's
// (family contract, Input.tsx). The component is fully controlled — `checked` is required and
// onChange publishes the NEXT value (!checked) plus the native click event; there is no internal
// state to drift. Owned state is published the Ariakit way: aria-checked ("true"|"false") and
// data-checked ("true"|"false").
//
// ANATOMY (the Tabs/Message structural carve-out): a switch is a TRACK with a KNOB that slides —
// the un-heightened base-HTML rendering cannot express it, so the component owns the geometry
// (track pill, knob circle, knob translate on check) under every theme including 'none', and the
// theme tokens only skin it (track fill/knob color from the accent when checked, base colors when
// not). The knob is a span (not a button) so it adds no extra tab stop and no extra AT target:
// the button IS the switch.
//
// `role`/`aria-checked`/`data-checked` are placed AFTER the spread (RadioBox.tsx rule): the
// component's name is the promise, so a stray rest value cannot demote it to a plain button.
// A given `label` renders as the button's accessible name (aria-label) — the visible row is
// track + optional label text, the MUI Switch with edge label. 'onChange' is omitted from the
// button base because DOMAttributes carries a FormEventHandler onChange — intersecting the two
// would poison the switch's (checked, event) signature.
export type SwitchProps = Omit<React.ComponentPropsWithoutRef<'button'>, 'onChange'> & {
    // The styling-in channels, restated so the contract is readable without the base type.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    checked: boolean;
    onChange?: (checked: boolean, event: React.MouseEvent<HTMLButtonElement>) => void;
};

// Structural geometry, all rem numbers (R4): a 2×1 track pill (32×16px at base font) with a knob
// circle at 1× (16px) that translates the knob to the trailing edge when checked. These are the
// switch's SHAPE, not its skin — they hold under 'none' so the control reads as a switch even
// unthemed.
const TRACK: React.CSSProperties = {
    position: 'relative',
    width: rem(2),
    height: rem(1),
    borderRadius: rem(1),
    flexShrink: 0,
    transition: 'background var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
};
const KNOB: React.CSSProperties = {
    position: 'absolute',
    top: rem(0.125),
    left: rem(0.125),
    width: rem(0.75),
    height: rem(0.75),
    borderRadius: '50%',
    transform: 'translateX(0)',
    transition: 'transform var(--presource-motion-fast, 120ms) var(--presource-ease-standard, cubic-bezier(0.4, 0, 0.2, 1))'
};
const KNOB_CHECKED: React.CSSProperties = { transform: `translateX(${rem(1)})` };

// The token-derived skin: track fill from the accent when checked (onAccent picks the legible
// knob color for the fill) or the base surface pair when not; the knob circle composes from the
// track's derived surface so an untokened theme paints nothing.
const switchTrackStyle = (theme: ThemeConfig, checked: boolean): React.CSSProperties => {
    const accent = theme.accentColor ?? theme.colors?.primary;
    if (!checked) {
        const base = theme.background;
        return base !== undefined ? { background: base } : {};
    }
    if (accent === undefined) return {};
    return { background: accent };
};

const switchKnobStyle = (theme: ThemeConfig, checked: boolean): React.CSSProperties => {
    if (!checked) return theme.color !== undefined ? { background: theme.color } : {};
    const accent = theme.accentColor ?? theme.colors?.primary;
    if (accent === undefined) return theme.color !== undefined ? { background: theme.color } : {};
    return { background: onAccentOf(theme, accent) };
};

// Contrast pick for the knob on the accent fill (themeUtils' onAccent logic, local to keep the
// cycle-free import surface minimal): white on a dark fill, near-black on a light one.
const onAccentOf = (theme: ThemeConfig, fill: string): string => {
    const fillIsDark = isDarkFill(fill);
    const text = theme.color;
    if (text !== undefined && isDarkFill(text) !== fillIsDark) return text;
    return fillIsDark ? '#ffffff' : '#111827';
};

const isDarkFill = (fill: string): boolean => {
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(fill.trim());
    if (hex === null) return false;
    const digits = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    const r = parseInt(digits.slice(0, 2), 16);
    const g = parseInt(digits.slice(2, 4), 16);
    const b = parseInt(digits.slice(4, 6), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5;
};

export const Switch = React.memo((props: SwitchProps) => {
    const { label, style, className, checked, onChange, onClick, children, ...rest } = props;

    const theme = useTheme();
    // Merge order (family rule): structural geometry < token-derived skin < consumer style.
    const trackStyle = { ...TRACK, ...switchTrackStyle(theme, checked), ...style };
    const knobStyle = { ...KNOB, ...(checked && KNOB_CHECKED), ...switchKnobStyle(theme, checked) };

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
            style={{ display: 'inline-flex', alignItems: 'center', gap: rem(0.5), ...accentStyle(theme) }}
            role="switch"
            aria-checked={checked}
            aria-label={label}
            data-checked={String(checked)}
            onClick={handleClick}
        >
            {/* The track + knob pair is the switch's SHAPE (structural, above). aria-hidden keeps
                the pair out of AT — the button's accessible name is the label. */}
            <span aria-hidden="true" data-switch-track style={trackStyle}>
                <span data-switch-knob style={knobStyle} />
            </span>
            {label !== undefined && <span>{label}</span>}
            {children}
        </button>
    );
});
