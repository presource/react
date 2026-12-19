import { Meta } from '@storybook/react';
import React, { useRef, useState } from 'react';
import { Theme, useStateHook } from '@presource/react';
import { $dom, $screen, $user, asStory, configureStoryControls } from '@presource/test';
import { expect } from 'storybook/test';
// Direct sibling import — the overlay family is not in the package barrel yet (barrels belong to
// another task). Menu is the family's trivial alias of Popover, pinned by the first story.
import { Menu, Popover as PopoverUnit } from './Popover';
import { OverlaySampleThemes } from './overlay.samples';

// The surface lives in the portal (document.body) when anchored, so $dom/$screen (canvas-scoped)
// cannot see it — plain document queries do. The trigger stays in the canvas and IS $dom-reachable.
const popoverSurface = () => document.querySelector('[data-overlay="popover"]') as HTMLElement;

// Anchor pattern shared by the anchored stories: a ref-callback button feeds the `anchor` prop.
const useAnchor = () => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    return { anchorEl, setAnchorEl };
};

// This is configuration
const meta: Meta = {
    title: 'Presource/React/Components/Popover',
    component: React.memo(({ theme, placement }: { theme?: any; placement?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const { anchorEl, setAnchorEl } = useAnchor();
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <div data-outside>Outside area</div>
                <PopoverUnit
                    // Controlled through the story's own hook so every close path (trigger toggle,
                    // outside click, Escape) flows through onOpenChange with an exact assertion.
                    open={open()}
                    onOpenChange={open}
                    placement={placement ?? 'bottom'}
                    anchor={anchorEl}
                    trigger={<button ref={setAnchorEl}>Toggle popover</button>}
                >
                    Popover content
                </PopoverUnit>
            </Theme>
        );
    })
};

configureStoryControls(meta, { theme: OverlaySampleThemes, placement: ['top', 'bottom', 'left', 'right'] } as any);

// The object-map control arm carries no `default` (configure.ts), so the default lands here: the
// 'light' sample styles every default render. No play below pins the bare-control contract, so no
// story needs the 'none' override.
meta.args = { ...meta.args, theme: 'light' };

export default meta;

// Storybook
// Explicit args: the placement control's default is its FIRST option ('top'), and this story pins
// the component default 'bottom' — asStory args override the control default.
export const Popover = asStory({
    args: { placement: 'bottom' },
    play: async () => {
    // Closed at mount: data-state="closed" + hidden; the surface exists through the portal.
    await expect(popoverSurface().getAttribute('data-state')).toBe('closed');

    // Open via the trigger. happy-dom computes no layout — the anchor rect and surface offsets are
    // all zero — so the bottom placement resolves deterministically: top = 0 + gap(8) = '8px',
    // left = 0 + (0 - 0) / 2 = '0px', position fixed.
    await $dom.button('Toggle popover').click();
    await expect(popoverSurface().getAttribute('data-state')).toBe('open');
    await expect(popoverSurface().getAttribute('data-placement')).toBe('bottom');
    await expect(popoverSurface().style.position).toBe('fixed');
    await expect(popoverSurface().style.top).toBe('8px');
    await expect(popoverSurface().style.left).toBe('0px');

    // Click outside (the canvas div) closes.
    const outside = document.querySelector('[data-outside]') as HTMLElement;
    await $user.click(outside);
    await expect(popoverSurface().getAttribute('data-state')).toBe('closed');

    // Reopen, then Escape closes (the shared top-layer stack channel).
    await $dom.button('Toggle popover').click();
    await $user.keyboard('{Escape}');
    await expect(popoverSurface().getAttribute('data-state')).toBe('closed');

    // Menu is the pinned alias of Popover.
    await expect(Menu).toBe(PopoverUnit);
    }
});

// Flip: placement 'right' with the anchor hugging the viewport's right edge does not fit
// (1020 + gap 8 + surface 300 > 1024), so the surface flips to 'left': left = 1000 - 300 - 8 =
// '692px', top centres vertically = 700 + (40 - 100) / 2 = '670px'.
export const PopoverFlip = asStory({
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const { anchorEl, setAnchorEl } = useAnchor();
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <PopoverUnit
                    open={open()}
                    onOpenChange={open}
                    placement="right"
                    anchor={anchorEl}
                    trigger={<button ref={setAnchorEl}>Toggle popover</button>}
                >
                    Flip content
                </PopoverUnit>
            </Theme>
        );
    }),
    play: async () => {
        // Stub the anchor rect and the surface size BEFORE opening (the surface node already exists
        // while closed, and happy-dom exposes zeroed layout otherwise).
        const anchorButton = (await $dom.button('Toggle popover').element()) as HTMLButtonElement;
        anchorButton.getBoundingClientRect = () =>
            ({ top: 700, bottom: 740, left: 1000, right: 1020, width: 20, height: 40 }) as DOMRect;

        const surface = popoverSurface();
        Object.defineProperty(surface, 'offsetWidth', { value: 300, configurable: true });
        Object.defineProperty(surface, 'offsetHeight', { value: 100, configurable: true });

        await $dom.button('Toggle popover').click();
        await expect(surface.getAttribute('data-state')).toBe('open');
        await expect(surface.getAttribute('data-placement')).toBe('left');
        await expect(surface.style.left).toBe('692px');
        await expect(surface.style.top).toBe('670px');
    }
});

// No anchor => the inline fallback: the surface renders in the parent tree (inside the canvas),
// unpositioned — no data-placement, no fixed positioning.
export const InlineFallback = asStory({
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <PopoverUnit open={open()} onOpenChange={open} trigger={<button>Inline toggle</button>}>
                    Inline content
                </PopoverUnit>
            </Theme>
        );
    }),
    play: async () => {
        const surface = popoverSurface();
        await expect(surface.getAttribute('data-state')).toBe('closed');

        await $dom.button('Inline toggle').click();
        await expect(surface.getAttribute('data-state')).toBe('open');

        // Inline means in-tree: the surface sits inside the story canvas (no portal), and the
        // unpositioned surface carries neither data-placement nor a fixed position.
        await expect($screen.contains(surface)).toBe(true);
        await expect(surface.getAttribute('data-placement')).toBe(null);
        await expect(surface.style.position).toBe('');
    }
});

// Primitive derivation: the light sample's base tokens land through surfaceStyle; the consumer's
// style prop wins conflicts.
export const ThemeMerge = asStory({
    args: { theme: 'light' },
    component: React.memo(({ theme }: { theme?: any }) => {
        const selected = typeof theme === 'string' ? OverlaySampleThemes[theme] : theme;
        const { anchorEl, setAnchorEl } = useAnchor();
        const open = useStateHook(false);

        return (
            <Theme theme={selected ?? {}}>
                <PopoverUnit
                    open={open()}
                    onOpenChange={open}
                    anchor={anchorEl}
                    trigger={<button ref={setAnchorEl}>Toggle popover</button>}
                    style={{ borderRadius: 1 }}
                >
                    Themed content
                </PopoverUnit>
            </Theme>
        );
    }),
    play: async () => {
        await $dom.button('Toggle popover').click();

        const surface = popoverSurface();
        // Derived keys land (surfaceStyle: full base padding); the consumer's borderRadius 1 wins
        // over the derived '0.5rem'.
        await expect(surface.style.background).toBe('#ffffff');
        await expect(surface.style.padding).toBe('1rem');
        await expect(surface.style.borderRadius).toBe('1px');
        // The computed position still rides underneath (zero-rect anchor => gap 8 at the origin).
        await expect(surface.style.position).toBe('fixed');
        await expect(surface.style.top).toBe('8px');
    }
});
