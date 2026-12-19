import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// The message skin derives from the theme PRIMITIVES via messageStyle (no `message` key, R1); the
// two layouts below are STRUCTURAL defaults, so `rem` comes along for the gap (R4).
import { messageStyle, rem, useTheme } from '../config';

// Message variant union — the component's OWN vocabulary (Badge/Toast keep the five-value
// `tone` set), a distinct export name so feedback/index.ts's `export *` never collides.
export type MessageVariant = 'neutral' | 'info' | 'success' | 'warning' | 'error';

// Component-owned STRUCTURAL defaults (the Tabs/Accordion carve-out) — merged FIRST so the
// token-derived surface overrides them and the consumer `style` wins over everything
// (default < derived < consumer). With zero theme tokens these are what make a dismissible
// <Message> read as a message: a row whose dismiss marker sits on the TRAILING edge. The gap is a
// rem number (0.5 = 8px, R4) so the layout shares the theme's rem contract.
const MESSAGE_DEFAULT: React.CSSProperties = {
    display: 'flex',
    alignItems: 'flex-start',
    gap: rem(0.5)
};

// The × marker's reset: it must read as a bare glyph under EVERY theme, with nothing for the
// theme or the consumer to add. `appearance: 'none'` drops the native control painting and
// `borderWidth: 0` drops its edge — appearance alone is not enough (Blink/Gecko keep painting the
// UA border at the declared width). R5 still holds: the reset names a WIDTH, never a `border`
// shorthand or a 'none' string, and it composes no edge — the opposite, it removes the one the UA
// supplied. No theme key reaches this node, so no theme can reintroduce an edge; anyone who wants
// one targets [data-message-dismiss]. `color: 'inherit'` makes the glyph take whatever text color
// the surface carries, so a theme retints it through colors.<variant> and sizes it through
// fontSize (font: inherit).
const DISMISS_DEFAULT: React.CSSProperties = {
    marginLeft: 'auto',
    appearance: 'none',
    background: 'none',
    borderWidth: rem(0),
    cursor: 'pointer',
    font: 'inherit',
    color: 'inherit'
};

export type MessageProps = React.ComponentPropsWithoutRef<'div'> & {
    // Restated styling channels (identical declarations to the base type, see Button.tsx's note):
    // className/style plus the derived surface (structural default < messageStyle over the theme
    // primitives), merged under `style` — consumer style wins.
    className?: string;
    style?: React.CSSProperties;
    // The theme supplies the surface (background/color/border/radius/padding/fontSize/shadow);
    // the variant adds the semantic tint on top, composed from the colors family
    // (colors.info / .success / .warning / .error). 'neutral' is the untinted surface.
    variant?: MessageVariant;
    // 'status' is the polite default (renders for any content change); 'alert' is the assertive
    // role for interruptions. The ARIA role keeps its own name — it is not the component's.
    role?: 'alert' | 'status';
    // When given, a × dismiss marker renders on the message's trailing edge and calls this on
    // click. Its accessible name stays 'Dismiss Message' (the glyph carries none of its own).
    onDismiss?: () => void;
};

// Message replaces the hand-rolled NoticeStrip/Banner/GenerateStatus strips across the
// monorepo: no CSS, no classes — role + data-variant are the styling hooks, and the derived skin
// (messageStyle: the theme's surface plus the variant tint) supplies the visuals when a <Theme>
// ancestor carries tokens (Button.tsx merge pattern, consumer wins). data-message-dismiss is the
// marker's hook for anyone who wants to skin the × itself.
export const Message = React.memo((props: MessageProps) => {
    const { variant = 'neutral', role = 'status', onDismiss, children, style, ...rest } = props;

    const mergedStyle = { ...MESSAGE_DEFAULT, ...messageStyle(useTheme(), variant), ...style };

    return (
        <div {...rest} role={role} data-variant={variant} style={mergedStyle}>
            {children}
            {onDismiss && (
                <button
                    type="button"
                    data-message-dismiss
                    aria-label="Dismiss Message"
                    style={DISMISS_DEFAULT}
                    onClick={onDismiss}
                >
                    {'\u00d7'}
                </button>
            )}
        </div>
    );
});
