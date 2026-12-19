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
    it('hover tints (tab + accordion header) carry !important so they beat inline background:none', () => {
        const css = readCss();
        // Exactly two hover rules share the tint declaration: [role=tab]:hover (scoped
        // :not([data-selected])) and [data-open] > button:hover. Counting pins both — a
        // toContain would pass with one.
        const tints = css.match(/background: var\(--presource-hover\) !important;/g) ?? [];
        expect(tints.length).toBe(2);
    });

    it('reduced-motion overrides carry !important so they beat inline animation/transition', () => {
        const css = readCss();
        expect(css).toContain('animation: none !important;');
        expect(css).toContain('transition: none !important;');
    });
});