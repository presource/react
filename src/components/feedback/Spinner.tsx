import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The spinner's fontSize derives from the theme primitives via spinnerStyle (no `spinner` key, R1).
import { rem, spinnerStyle, useTheme } from '../config';

// ANATOMY (the Switch/Progress structural carve-out): a spinner IS a ring — a circular glyph that
// rotates beside its status text. The ring is a span (aria-hidden: the button of AT is the
// role="status" root and its label, not the glyph) carrying pure STRUCTURE: size 1em (scales with
// the themed fontSize), a currentColor edge with the top arc transparent (the classic ring), and
// the presource-spin animation. currentColor means every theme paints it with the status text's
// color — no derivation needed, and under 'none' it still renders (the browser default color).
// The animation NAME references the shipped @keyframes; without the opt-in sheet import it
// resolves to nothing (a static ring, no error).
const RING: React.CSSProperties = {
    display: 'inline-block',
    width: '1em',
    height: '1em',
    flexShrink: 0,
    verticalAlign: '-0.125em',
    borderWidth: rem(0.125),
    borderStyle: 'solid',
    borderColor: 'currentColor',
    borderTopColor: 'transparent',
    borderRadius: '50%',
    animation: 'presource-spin var(--presource-motion-normal, 200ms) linear infinite'
};

export type SpinnerProps = React.ComponentPropsWithoutRef<'span'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the derived fontSize (spinnerStyle over the theme primitives), merged under `style` —
    // consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // Accessible name AND fallback text content. The ring glyph is aria-hidden decoration; the
    // text (children when given, else the label) is both the visible status and — via aria-label —
    // the accessible name, so `label` wins as the name even when children override the visible
    // text.
    label?: string;
};

// Spinner: role="status" with aria-label from `label`, a rotating ring glyph, and the status text
// beside it. The ring is structural (see RING above) so it reads as a spinner under every theme
// including 'none'; the theme sizes it through the fontSize token (spinnerStyle, on the root so
// the 1em ring and the text scale together).
export const Spinner = React.memo((props: SpinnerProps) => {
    const { label, children, style, ...rest } = props;

    const mergedStyle = { ...spinnerStyle(useTheme()), ...style };

    return (
        <span {...rest} role="status" aria-label={label} style={mergedStyle}>
            <span aria-hidden="true" data-spinner-ring style={RING} />
            {children ?? label}
        </span>
    );
});
