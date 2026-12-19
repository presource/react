import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The alert skin derives from the theme PRIMITIVES via surfaceStyle (no `alert` key, R1).
import { surfaceStyle, useTheme } from '../config';

// Alert tone union — same five values as ToastTone/BadgeTone, distinct export name so
// feedback/index.ts's `export *` never collides.
export type AlertTone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

export type AlertProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type, see Button.tsx's note):
    // className/style plus the derived surface (surfaceStyle over the theme primitives), merged
    // under `style` — consumer style wins.
    className?: string;
    style?: React.CSSProperties;
    tone?: AlertTone;
    // 'status' is the polite default (renders for any content change); 'alert' is the assertive
    // role for interruptions.
    role?: 'alert' | 'status';
    // When given, a dismiss button renders inside the alert and calls this on click.
    onDismiss?: () => void;
};

// Alert replaces the hand-rolled NoticeStrip/Banner/GenerateStatus strips across the
// monorepo: no CSS, no classes — role + data-tone are the styling hooks, and the derived surface
// (surfaceStyle over the primitives) supplies the visuals when a <Theme> ancestor carries tokens
// (Button.tsx merge pattern, consumer wins).
export const Alert = React.memo((props: AlertProps) => {
    const { tone = 'neutral', role = 'status', onDismiss, children, style, ...rest } = props;

    const mergedStyle = { ...surfaceStyle(useTheme()), ...style };

    return (
        <div {...rest} role={role} data-tone={tone} style={mergedStyle}>
            {children}
            {onDismiss && (
                <button type="button" aria-label="Dismiss Alert" onClick={onDismiss}>
                    Dismiss
                </button>
            )}
        </div>
    );
});