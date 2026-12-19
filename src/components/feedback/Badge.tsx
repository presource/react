import React from 'react';
import { useTheme } from '../config';

// Badge tone union — same five values as ToastTone/AlertTone, distinct export name so
// feedback/index.ts's `export *` never collides.
export type BadgeTone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

export type BadgeProps = React.ComponentPropsWithoutRef<'span'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the `badge` key of the nearest <Theme> ancestor, merged under `style` — consumer wins.
    className?: string;
    style?: React.CSSProperties;
    tone?: BadgeTone;
    // dot renders the badge as an EMPTY marker (children dropped): the unstyled contract leaves the
    // dot's visuals to the theme's `badge` key (size/shape), and data-tone stays the consumer's
    // styling hook either way.
    dot?: boolean;
};

// Headless Badge replaces the hand-rolled chips (story-generator Badge, nexus StateChip, tone
// modifiers): a span carrying data-tone, themed through the `badge` key.
export const Badge = React.memo((props: BadgeProps) => {
    const { tone = 'neutral', dot = false, children, style, ...rest } = props;

    const themedStyle = useTheme().badge;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

    return (
        <span {...rest} data-tone={tone} style={mergedStyle}>
            {dot ? null : children}
        </span>
    );
});