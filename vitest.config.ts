// Vitest config for @presource/react — the same shape packages/godspace/core/vitest.config.ts
// uses (itself a mirror of packages/presource/core/vitest.config.ts), so coverage reports and test
// globs stay consistent across the sibling packages. Two differences are deliberate: this package
// renders React DOM, so it needs a DOM environment (happy-dom, matching the root config; core stays on
// happy-dom because it has no DOM code), and it has no `typecheck` block because it ships no
// `*.test-d.ts` type suite.
// Why this file exists: the package's `test` script runs `vitest run --coverage`. Without a
// package-local config that run inherits the ROOT vitest.config.ts, so the root settings that
// matter here (happy-dom + globals + include + passWithNoTests) are repeated below before coverage is
// added. Root's `exclude` is deliberately NOT repeated — leaving `exclude` unset keeps vitest's own
// defaults (node_modules + .git) in force inside the package. The original trigger for this file, a
// hoisted coverage provider whose version did not match the hoisted vitest (vitest refuses that
// with "Running mixed versions is not supported"), is history rather than current state: the
// `@vitest/coverage-v8` devDependency and the hoisted vitest resolve to the same version
// (both 4.1.12 when this note was written).
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    // The stories import this package under its own name ('@presource/react'). In the monorepo
    // that specifier resolves via the Yarn workspace symlink in the root node_modules; in the
    // standalone presource/react repo (package at depth 0) a plain `npm install` creates no
    // self-link and package.json has no `exports` map, so Node/Vite self-reference cannot kick
    // in and every story-loading suite dies at vite:import-analysis with
    // "Failed to resolve import \"@presource/react\"". Alias the exact name to this package's
    // own source barrel — the same target the workspace symlink points at, so the monorepo run
    // is unaffected — leaving '@presource/core' / '@presource/test' untouched.
    resolve: {
        alias: {
            '@presource/react': fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        },
    },
    test: {
        // Depth-independent: `./` resolves next to this config, so the file works
        // both in the monorepo (package 3 levels deep) and in the standalone
        // presource/react repo (package at depth 0), where `../../../` would
        // overshoot the repo root entirely.
        setupFiles: [fileURLToPath(new URL('./vitest.setup.ts', import.meta.url))],
        environment: 'happy-dom',
        globals: true,
        include: ['**/*.{test,spec}.{ts,tsx,js,jsx}'],
        passWithNoTests: true,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            // Unlike its TS-only siblings, this package ships `.tsx` sources, so the instrumented
            // set must cover both extensions.
            include: ['src/**/*.{ts,tsx}'],
            // Tests, ambient declarations, barrel re-exports and Storybook stories carry no
            // runtime logic of their own (stories were previously reported at a vacuous 100%).
            exclude: [
                'src/**/*.test.ts',
                'src/**/*.test.tsx',
                'src/**/*.stories.tsx',
                'src/**/*.d.ts',
                'src/**/index.ts',
                'src/index.ts',
            ],
            reportsDirectory: 'coverage',
        },
    },
});
