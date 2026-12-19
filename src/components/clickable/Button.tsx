import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle
// (src/index.ts -> components -> clickable -> Button.tsx -> src/index.ts).
import { prototypeComponent } from '../../builder';
// Sibling barrel: config/theme.tsx reaches ../../context, which never reaches back into components.
// buttonStyle derives the button visuals from the ThemeConfig PRIMITIVES (R1/R2): base
// background/color, border composed from borderColor+borderSize (R5), base radius/padding/fontSize
// in rem (R3/R4) — no `button` key exists in the theme contract.
import { buttonStyle, useTheme } from '../config';

// Button replaces packages/react/headless/components/clickable/button.tsx (@reloaded/headless)
// inside this package. The delta is the styling contract: that reference is equally unstyled, but the
// family here keeps the consumer owning every visual — this file imports neither
// @emotion/react nor @emotion/styled nor styledComponent, emits no CSS, no class string. Visuals
// arrive through the className/style props below (or any other DOM prop), plus one context channel:
// a <Theme> ancestor (../config/theme) supplies base PRIMITIVES, buttonStyle derives the button's
// style from them, and this component merges the derivation under its own `style` prop — the
// consumer's style wins. With no tokens anywhere the derivation yields {} and the button renders
// exactly as the unstyled reference does.
export type ButtonProps = React.ComponentPropsWithoutRef<'button'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'button'>; the declarations are identical.
    // A third channel exists outside the props: the base tokens of the nearest <Theme> ancestor
    // (../config/theme), derived via buttonStyle and merged under `style` — see Button below.
    className?: string;
    style?: React.CSSProperties;
    // The reference's convention: `label` is the node's content instead of children. Optional here
    // (the reference requires it) because the raw component is usable without a bound default —
    // the `button` factory below binds 'Button' the way the reference binds its label.
    label?: string;
};

export const Button = React.memo((props: ButtonProps) => {
    const { label, children, style, ...rest } = props;

    // Theme is grabbed from local context, so a <Theme theme={{ padding: 1, ... }}> ancestor styles
    // every button beneath it without prop passing: buttonStyle derives from the primitives and the
    // derivation merges under the consumer's `style` (consumer wins). With no tokens the derivation
    // yields {} (React omits its undefined keys) and style passes through untouched.
    const mergedStyle = { ...buttonStyle(useTheme()), ...style };

    // Label wins when given; explicit children still render when there is no label, so a consumer
    // nesting an icon/span never has content silently dropped by the spread.
    return <button {...rest} style={mergedStyle}>{label ?? children}</button>;
});

// Prototype-bound variant, mirroring the reference's `headlessButton` factory so @reloaded/headless
// consumers have a drop-in name. prototypeComponent (../../builder/prototype) merges the bound props
// under any override props and resolves `use`-prefixed keys at render time.
export const button = prototypeComponent(Button, {
    label: 'Button'
});
