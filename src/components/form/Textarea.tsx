import React from 'react';
// Relative, not '@presource/react': a self-referencing barrel import would close an import cycle.
// controlStyle derives the field visuals from the theme primitives (same derivation as Input.tsx) —
// no `textarea` key (R1).
import { controlStyle, useTheme } from '../config';

// Textarea: native textarea passthrough per the family contract (Input.tsx); visuals derive from
// the theme primitives via controlStyle, consumer style wins. The addition is `autoGrow`: height math on
// every input — collapse to 'auto' so scrollHeight reflects the true content height, then write
// that height back (the comfy AutoGrowTextarea concept, minus its emotion chrome and clipboard
// paste). `maxRows` clamps the grown height to maxRows * lineHeight so a long value scrolls
// internally instead of swallowing the viewport; the line height is read inline-first
// (el.style.lineHeight — what the consumer set through the style prop), then computed style,
// then a 1.2 * fontSize fallback, because an unstyled component may not assume a stylesheet.
// Refits also run on mount and on controlled `value` changes (external updates), so the field
// is never left at a stale height. `data-autosize` marks the mode ("true" when autoGrow).
// A given `label` wraps the textarea (implicit association, family-consistent with Input.tsx).
export type TextareaProps = React.ComponentPropsWithoutRef<'textarea'> & {
    // The styling-in channels, restated so the contract is readable without opening the base type.
    className?: string;
    style?: React.CSSProperties;
    label?: string;
    autoGrow?: boolean;
    maxRows?: number;
};

// One line-height in px for the clamp math; 'auto'/unparseable values fall through the chain.
const lineHeightPx = (el: HTMLTextAreaElement): number => {
    const inline = parseFloat(el.style.lineHeight);
    if (Number.isFinite(inline)) return inline;

    const computed = window.getComputedStyle(el);
    const computedLine = parseFloat(computed.lineHeight);
    if (Number.isFinite(computedLine)) return computedLine;

    const fontSize = parseFloat(computed.fontSize);
    return Number.isFinite(fontSize) ? fontSize * 1.2 : 19.2;
};

export const Textarea = React.memo((props: TextareaProps) => {
    const { label, style, className, autoGrow, maxRows, onChange, ...rest } = props;

    const mergedStyle = { ...controlStyle(useTheme()), ...style };

    const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

    const resize = React.useCallback(() => {
        const el = textareaRef.current;
        if (!el || !autoGrow) return;

        // Collapse first so scrollHeight reflects the true content height — this is what makes
        // the field shrink back down when text is removed, not just grow (AutoGrowTextarea rule).
        el.style.height = 'auto';
        let height = el.scrollHeight;
        if (maxRows) {
            height = Math.min(height, lineHeightPx(el) * maxRows);
        }
        el.style.height = `${height}px`;
    }, [autoGrow, maxRows]);

    // Mount + controlled-value refits: an externally set value must resize without an input event.
    React.useLayoutEffect(() => {
        resize();
    }, [props.value, resize]);

    // The consumer's onChange still fires (rest carries it through the wrapper); the refit runs
    // after it so a consumer re-render lands on the already-correct height.
    const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        onChange?.(event);
        resize();
    };

    const textarea = (
        <textarea
            {...rest}
            ref={textareaRef}
            className={className}
            style={mergedStyle}
            data-autosize={autoGrow ? 'true' : undefined}
            onChange={handleChange}
        />
    );

    return label !== undefined ? <label>{label}{textarea}</label> : textarea;
});