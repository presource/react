import React, { createContext, useContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStateHook } from '../../hooks';
// Sibling barrel, same channel as clickable/Button.tsx: theme.tsx reaches ../../context, which
// never reaches back into components — no import cycle. The toast skin derives from the theme
// PRIMITIVES via surfaceStyle + badgeStyle's tone hue (no `toast` key, R1).
import { surfaceStyle, rem, useTheme } from '../config';
import type { ThemeConfig } from '../config';

// Toast tone union — shared vocabulary with Badge (same five values), declared here under a
// distinct export name so feedback/index.ts's `export *` never collides with BadgeTone. (Message
// owns its own `variant` vocabulary.)
export type ToastTone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad';

// The input a consumer hands to show(): message is the only required field. tone defaults to
// 'neutral', durationMs to DEFAULT_DURATION_MS (4000); durationMs 0 means sticky (no auto-dismiss).
// onDismiss fires once, at the START of the close transition (the moment data-state flips to
// 'closed'), not at removal.
export type ToastInput = {
    message: React.ReactNode;
    tone?: ToastTone;
    durationMs?: number;
    onDismiss?: () => void;
};

// A queued toast: the consumer's input plus the resolved fields and lifecycle. state is 'open'
// while shown and 'closed' from dismiss() until the removal timer drops it from the list.
export type ToastItem = ToastInput & {
    id: string;
    tone: ToastTone;
    durationMs: number;
    state: 'open' | 'closed';
};

// The useToast() surface, pinned: show returns the new id, dismiss takes one, list is the live queue.
export type ToastApi = {
    show: (toast: ToastInput) => string;
    dismiss: (id: string) => void;
    list: ToastItem[];
};

// Auto-dismiss default (ms); 0 durationMs opts out (sticky). CLOSE_MS is the exit window: a closed
// toast stays in the queue (data-state="closed") this long before removal, which is what makes the
// 'closed' state observable in tests under fake timers instead of vanishing in one frame.
const DEFAULT_DURATION_MS = 4000;
const CLOSE_MS = 200;

// Ids are module-global (unique across every ToastProvider in the process); each provider owns its
// own timer map via useRef below, so cleanup never reaches across providers.
let toastCounter = 0;

// The toast surface: the themed surface (surfaceStyle) plus the tone's semantic hue as a LEADING
// EDGE when the tone is not neutral — the MUI Snackbar variant pattern (the surface keeps its own
// legible text color; only the edge carries the tone). The edge composes at the base borderSize
// from the tone hue (R5): info/success/warning/error verbatim, 'ok'→success, 'warn'→warning,
// 'bad'→error. An untokened theme yields the plain surface — unstyled contract.
const toastSurface = (theme: ThemeConfig, tone: ToastTone): React.CSSProperties => {
    const surface = surfaceStyle(theme);
    if (tone === 'neutral' || theme.borderSize === undefined) return surface;
    const hue =
        tone === 'info' ? theme.colors?.info
        : tone === 'ok' ? theme.colors?.success
        : tone === 'warn' ? theme.colors?.warning
        : theme.colors?.error;
    return hue === undefined ? surface : { ...surface, borderLeft: `${rem(theme.borderSize * 4)} solid ${hue}` };
};

const ToastContext = createContext<ToastApi | null>(null);

// Wraps the app; every useToast()/ToastViewport below it shares one queue. State lives in
// useStateHook (synchronous writes + re-render) rather than localContextStore on purpose: the
// context store's refresh is a setTimeout macrotask, which would defer every list mutation and
// make fake-timer tests need an extra flush per step. The context value is rebuilt each provider
// render, so any list change re-renders every consumer — fine for a plain queue.
export const ToastProvider = React.memo(({ children }: { children?: React.ReactNode }) => {
    const itemsHook = useStateHook<ToastItem[]>([]);
    const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

    // Unmount clears every pending auto-dismiss/removal timer, so a dead provider never fires
    // setState into a torn-down tree.
    useEffect(() => {
        const timers = timersRef.current;
        return () => {
            timers.forEach(clearTimeout);
            timers.clear();
        };
    }, []);

    // dismiss is two-phase: flip state to 'closed' (consumers see data-state="closed"), fire
    // onDismiss, then drop the item after CLOSE_MS. Guarded against double-dismiss and unknown ids.
    const dismiss = (id: string) => {
        const current = itemsHook();
        const item = current.find((candidate) => candidate.id === id);
        if (!item || item.state === 'closed') return;

        // Clear the pending auto-dismiss timer: the manual dismiss owns the exit now.
        const timer = timersRef.current.get(id);
        if (timer !== undefined) {
            clearTimeout(timer);
            timersRef.current.delete(id);
        }

        item.state = 'closed';
        // New array identity so the useStateHook write re-renders subscribers. (One accessor call:
        // `accessor(next)` writes, `accessor()` reads — no `accessor()(next)` form exists.)
        itemsHook(current.map((candidate) => (candidate.id === id ? item : candidate)));
        item.onDismiss?.();

        timersRef.current.set(
            id,
            setTimeout(() => {
                timersRef.current.delete(id);
                itemsHook(itemsHook().filter((candidate) => candidate.id !== id));
            }, CLOSE_MS)
        );
    };

    // show appends a resolved item and schedules auto-dismiss when durationMs > 0 (0 = sticky).
    // Returns the id synchronously, so callers can dismiss() immediately after show().
    const show = (toast: ToastInput) => {
        const id = `toast-${++toastCounter}`;
        const durationMs = toast.durationMs ?? DEFAULT_DURATION_MS;
        const item: ToastItem = { ...toast, id, tone: toast.tone ?? 'neutral', durationMs, state: 'open' };

        itemsHook([...itemsHook(), item]);

        if (durationMs > 0) {
            timersRef.current.set(
                id,
                setTimeout(() => dismiss(id), durationMs)
            );
        }

        return id;
    };

    return <ToastContext.Provider value={{ show, dismiss, list: itemsHook() }}>{children}</ToastContext.Provider>;
});

// Read the queue. Throws outside a <ToastProvider> — a silent no-op queue would hide the wiring
// mistake at render time instead of failing loudly.
export const useToast = (): ToastApi => {
    const api = useContext(ToastContext);
    if (!api) throw new Error('useToast must be used within a <ToastProvider>');
    return api;
};

// Renders the queue through a portal to document.body, so toasts escape any overflow/stacking
// context of their mount point. The viewport is the STRUCTURAL bottom-right stack (MUI Snackbar
// anchor — component-owned like Modal's fixed layer, so toasts read as toasts under every theme
// including 'none'): fixed, inset from the bottom-right corner, pointer-transparent except on the
// toast nodes themselves, flex column with a small gap so new toasts stack downward. The toast
// skin derives from the theme PRIMITIVES via surfaceStyle + badgeStyle's tone hue (no `toast` key,
// R1); data-tone and data-state are the styling hooks consumers key off. Renders null-ish (an
// empty container) when the queue is empty.
const VIEWPORT_BASE: React.CSSProperties = {
    position: 'fixed',
    bottom: '1rem',
    right: '1rem',
    left: 'auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '0.5rem',
    pointerEvents: 'none',
    zIndex: 1100
};

export const ToastViewport = React.memo(() => {
    const { list } = useToast();
    const theme = useTheme();

    return createPortal(
        <div data-toast-viewport style={VIEWPORT_BASE}>
            {/* The derived surface + tone hue applies verbatim to every toast node (toasts own no
                consumer style prop of their own — per-tone visuals come through the tone-to-hue
                derivation); undefined-valued keys with no tokens keep the style attribute off the
                node. pointerEvents re-enabled per node so the fixed viewport passes clicks
                through. */}
            {list.map((item) => (
                <div
                    key={item.id}
                    data-tone={item.tone}
                    data-state={item.state}
                    style={{ ...toastSurface(theme, item.tone), pointerEvents: 'auto' }}
                >
                    {item.message}
                </div>
            ))}
        </div>,
        document.body
    );
});