// Parameters mirrored from the monorepo root .storybook/preview.ts so the
// standalone Storybook behaves identically (action-arg regex, docs arg-type
// extraction, control matchers).

// Opt-in token sheet (motion :root defaults + hover/focus-visible rules on the components'
// ARIA/data hooks + panel-enter keyframes). Components never import it — they read the tokens
// via inline var() fallbacks — but stories need it so the sample themes show their interaction
// states. See src/styles/presource.css for the full contract.
import '../src/styles/presource.css';
export const parameters = {
    actions: { argTypesRegex: '^on[A-Z].*' },
    docs: {
        extractArgTypes: () => ({})
    },
    controls: {
        matchers: {
            color: /(background|color)$/i,
            date: /Date$/
        }
    }
};
