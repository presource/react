import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle
// (src/index.ts -> components -> headless -> clickable -> Button.tsx -> src/index.ts).
import { prototypeComponent } from '../../builder';

// Headless Button replaces packages/react/headless/components/clickable/button.tsx (@reloaded/headless)
// inside this package. The delta is the styling contract: that reference is equally unstyled, but the
// headless family here is defined by the consumer owning every visual — this file imports neither
// @emotion/react nor @emotion/styled nor styledComponent, emits no CSS, no class string and reads no
// theme. Visuals arrive only through the className/style props below (or any other DOM prop).
export type HeadlessButtonProps = React.ComponentPropsWithoutRef<'button'> & {
    // The two styling-in channels, restated so the contract is readable without opening the base type.
    // Both are already part of ComponentPropsWithoutRef<'button'>; the declarations are identical.
    className?: string;
    style?: React.CSSProperties;
    // The reference's convention: `label` is the node's content instead of children. Optional here
    // (the reference requires it) because the raw component is usable without a bound default —
    // headlessButton below binds 'Headless Button' the way the reference does.
    label?: string;
};

export const HeadlessButton = React.memo((props: HeadlessButtonProps) => {
    const { label, children, ...rest } = props;

    // Label wins when given; explicit children still render when there is no label, so a consumer
    // nesting an icon/span never has content silently dropped by the spread.
    return <button {...rest}>{label ?? children}</button>;
});

// Prototype-bound variant, mirroring the reference's `headlessButton` factory so @reloaded/headless
// consumers have a drop-in name. prototypeComponent (../../builder/prototype) merges the bound props
// under any override props and resolves `use`-prefixed keys at render time.
export const headlessButton = prototypeComponent(HeadlessButton, {
    label: 'Headless Button'
});
