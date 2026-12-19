import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The badge skin derives from the theme PRIMITIVES via badgeStyle (no `badge` key, R1).
import { badgeStyle, useTheme } from '../config';

// Badge tone union — same five values as ToastTone/AlertTone, distinct export name so
// feedback/index.ts's `export *` never collides.
export type BadgeTone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

export type BadgeProps = React.ComponentPropsWithoutRef<'span'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the derived badge surface (badgeStyle over the theme primitives), merged under `style` —
    // consumer wins.
    className?: string;
    style?: React.CSSProperties;
    tone?: BadgeTone;
    // dot renders the badge as an EMPTY marker (children dropped): the unstyled contract leaves the
    // dot's visuals to the derived badge surface (size/shape), and data-tone stays the consumer's
    // styling hook either way.
    dot?: boolean;
};

// Badge replaces the hand-rolled chips (story-generator Badge, nexus StateChip, tone
// modifiers): a span carrying data-tone, skinned through badgeStyle's derivation.
export const Badge = React.memo((props: BadgeProps) => {
    const { tone = 'neutral', dot = false, children, style, ...rest } = props;

    const mergedStyle = { ...badgeStyle(useTheme()), ...style };

    return (
        <span {...rest} data-tone={tone} style={mergedStyle}>
            {dot ? null : children}
        </span>
    );
});