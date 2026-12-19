// Ambient declaration so `import '...presource.css'` typechecks anywhere in src (the
// tsconfig has no other ambient modules; Vite/Storybook resolve the real file at bundle time).
// Only the .storybook/preview.ts import ships today — components reference tokens via inline
// var() fallbacks and never import the sheet, so the package stays import-graph clean.
declare module '*.css';