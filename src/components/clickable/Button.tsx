import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle
// (src/index.ts -> components -> clickable -> Button.tsx -> src/index.ts).
import { prototypeComponent } from '../../builder';
// Sibling barrel: config/theme.tsx reaches ../../context, which never reaches back into components.
import { useTheme } from '../config';

// Headless Button replaces packages/react/headless/components/clickable/button.tsx (@reloaded/headless)
// inside this package. The delta is the styling contract: that reference is equally unstyled, but the
// headless family here keeps the consumer owning every visual — this file imports neither
// @emotion/react nor @emotion/styled nor styledComponent, emits no CSS, no class string. Visuals
// arrive through the className/style props below (or any other DOM prop), plus one context channel:
// a <Theme> ancestor (../config/theme) may supply CSSProperties under the `button` key, which this
// component merges under its own `style` prop — the consumer's style wins. With no Theme ancestor
// above it the store read yields {} and the button renders exactly as the unstyled reference does.
export type HeadlessButtonProps = React.ComponentPropsWithoutRef<'button'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'button'>; the declarations are identical.
    // A third channel exists outside the props: the `button` key of the nearest <Theme> ancestor
    // (../config/theme), merged under `style` — see HeadlessButton below.
    className?: string;
    style?: React.CSSProperties;
    // The reference's convention: `label` is the node's content instead of children. Optional here
    // (the reference requires it) because the raw component is usable without a bound default —
    // headlessButton below binds 'Headless Button' the way the reference does.
    label?: string;
};

export const HeadlessButton = React.memo((props: HeadlessButtonProps) => {
    const { label, children, style, ...rest } = props;

    // Theme is grabbed from local context, so a <Theme theme={{ button: {...} }}> ancestor styles
    // every button beneath it without prop passing. Theme styles merge under the consumer's `style`
    // (consumer wins); with no Theme ancestor the read yields {} and style passes through untouched.
    const themedStyle = useTheme().button;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    // Label wins when given; explicit children still render when there is no label, so a consumer
    // nesting an icon/span never has content silently dropped by the spread.
    return <button {...rest} style={mergedStyle}>{label ?? children}</button>;
});

// Prototype-bound variant, mirroring the reference's `headlessButton` factory so @reloaded/headless
// consumers have a drop-in name. prototypeComponent (../../builder/prototype) merges the bound props
// under any override props and resolves `use`-prefixed keys at render time.
export const headlessButton = prototypeComponent(HeadlessButton, {
    label: 'Headless Button'
});
