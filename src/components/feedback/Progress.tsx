import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The track and fill derive from the theme primitives via progressStyle/progressFillStyle (no
// `progress` key, R1): the track is a muted well, the fill the accent band whose width is the
// value fraction.
import { progressFillStyle, progressStyle, useTheme } from '../config';

export type ProgressProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type): className/style plus
    // the derived track surface (progressStyle over the theme primitives), merged under `style` —
    // consumer wins.
    className?: string;
    style?: React.CSSProperties;
    // 0-100 scale against `max`; OMITTED means indeterminate (no aria-valuenow, data-indeterminate
    // present) — e.g. an upload whose total is unknown.
    value?: number;
    max?: number;
};

// Structural defaults (the Tabs/Message carve-out): a progress bar IS a rounded well with a band
// inside it — the track hosts the fill via relative positioning and clips the fill to the track's
// own radius (overflow hidden). These hold under every theme including 'none'.
const TRACK_BASE: React.CSSProperties = {
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center'
};

// The fill band: absolutely anchored to the leading edge, full height, so the width fraction
// paints from the start. The themed skin (progressFillStyle) colors and sizes it.
const FILL_BASE: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0
};

// Progress replaces the hand-rolled range/progressbar reads (userfiction registry):
// role="progressbar" with the aria value contract, data-indeterminate as the styling hook for the
// indeterminate state, skinned through progressStyle's derivation. The component keeps the
// structural well+band anatomy so a themed bar shows an actual FILLED fraction, and the
// indeterminate spell publishes its hook for the consumer/stylesheet to animate.
export const Progress = React.memo((props: ProgressProps) => {
    const { value, max = 100, style, children, ...rest } = props;

    // Indeterminate is exactly "value omitted" — 0 is a determinate value and keeps aria-valuenow.
    const indeterminate = value === undefined;
    // The width fraction: clamped into 0..1 so an out-of-range value cannot overflow the track.
    const fraction = indeterminate ? undefined : Math.max(0, Math.min(1, value / max));

    const theme = useTheme();
    const mergedStyle = { ...TRACK_BASE, ...progressStyle(theme), ...style };

    return (
        <div
            {...rest}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={indeterminate ? undefined : value}
            data-indeterminate={indeterminate ? '' : undefined}
            style={mergedStyle}
        >
            {/* The fill band: width from the clamped fraction, accent-colored by the derivation.
                `children` renders INSIDE the well above the band (a label), preserving the base
                type's passthrough. The indeterminate band spans the track at a fixed partial
                width; the shipped stylesheet animates it via the data-indeterminate hook. */}
            <div style={{ ...FILL_BASE, ...progressFillStyle(theme, fraction) }} />
            {children}
        </div>
    );
});
