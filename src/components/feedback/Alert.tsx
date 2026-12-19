import React from 'react';
import { useTheme } from '../config';

// Alert tone union — same five values as ToastTone/BadgeTone, distinct export name so
// feedback/index.ts's `export *` never collides.
export type AlertTone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

export type AlertProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type, see Button.tsx's note):
    // className/style plus the `alert` key of the nearest <Theme> ancestor, merged under `style`
    // — consumer style wins.
    className?: string;
    style?: React.CSSProperties;
    tone?: AlertTone;
    // 'status' is the polite default (renders for any content change); 'alert' is the assertive
    // role for interruptions.
    role?: 'alert' | 'status';
    // When given, a dismiss button renders inside the alert and calls this on click.
    onDismiss?: () => void;
};

// Headless Alert replaces the hand-rolled NoticeStrip/Banner/GenerateStatus strips across the
// monorepo: no CSS, no classes — role + data-tone are the styling hooks, and the `alert` theme key
// supplies the visuals when a <Theme> ancestor exists (Button.tsx merge pattern, consumer wins).
export const Alert = React.memo((props: AlertProps) => {
    const { tone = 'neutral', role = 'status', onDismiss, children, style, ...rest } = props;

    const themedStyle = useTheme().alert;
    const mergedStyle = themedStyle ? { ...themedStyle, ...style } : style;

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