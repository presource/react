// Cascade guard for src/styles/presource.css (D1 regression pin). Vitest never loads the sheet
// (CSS imports are no-ops in this package's config, and .storybook/preview.ts is outside the
// vitest graph), so nothing else exercises the cascade. The rules below fight component-owned
// INLINE defaults (TAB_BUTTON_DEFAULT/HEADER_DEFAULT background:'none'; PANEL_DEFAULT
// animation; regionWrapperStyle transition) — an inline style beats any author-stylesheet
// declaration WITHOUT !important, so dropping the flag here would silently dead-code the sheet.
// This test pins the intent textually: every contested declaration must carry !important.
//
// Path note: the file is located via expect.getState().testPath (this test's absolute path,
// vitest globals:true) because happy-dom's global URL shim rejects relative resolution against
// a file: import.meta.url — `new URL('./presource.css', import.meta.url)` throws
// "The URL must be of scheme file" under this package's vitest environment.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const readCss = (): string =>
    readFileSync(resolve(dirname(expect.getState().testPath as string), 'presource.css'), 'utf-8');

describe('presource.css interaction cascade guard', () => {
    it('hover tints (tab + accordion header + option rows + generic button) carry the right importance split', () => {
        const css = readCss();
        // Exactly four rules paint the hover token with !important (they fight inline
        // background:'none' defaults): [role=tab]:hover (scoped :not([data-selected])),
        // [data-open] > button:hover, and the two option rules. The generic button hover is
        // deliberately NOT !important (nothing inline fights it; weak specificity is the contract)
        // — counting pins both facts.
        const tints = css.match(/background: var\(--presource-hover\) !important;/g) ?? [];
        expect(tints.length).toBe(4);
        const weakTints = css.match(/background: var\(--presource-hover\);/g) ?? [];
        expect(weakTints.length).toBe(1);
    });

    it('reduced-motion overrides carry !important so they beat inline animation/transition', () => {
        const css = readCss();
        expect(css).toContain('animation: none !important;');
        expect(css).toContain('transition: none !important;');
    });

    it('the pointer cursor rule covers enabled buttons and leaves [disabled] alone', () => {
        const css = readCss();
        // Button owns no class/data hook and must keep an empty derivation when no theme tokens
        // exist (config/theme.stories.tsx pins the bare Button's missing style attribute), so the
        // hand cursor can only come from this sheet, keyed on the native element. Exactly one such
        // rule, scoped :not([disabled]) — a plain `button {` would also make disabled buttons
        // look clickable.
        const cursors = css.match(/(^|\n)button:not\(\[disabled\]\)\s*\{\s*cursor: pointer;/g) ?? [];
        expect(cursors.length).toBe(1);
        expect(css).not.toMatch(/(^|\n)button\s*\{/);
    });

    it('ships the spin + indeterminate keyframes the derivations reference by name', () => {
        const css = readCss();
        // spinnerStyle's animation and the indeterminate band both reference shipped keyframes;
        // a renamed or missing block animates nothing, so pin both names.
        expect(css).toContain('@keyframes presource-spin');
        expect(css).toContain('@keyframes presource-indeterminate');
        expect(css).toContain('@keyframes presource-panel-enter');
    });
});
