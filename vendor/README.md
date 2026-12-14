# Render adapter provenance

The tarball contains `src/` and the MIT license from the [merged TanStack adapter](https://github.com/TanStack/ai/tree/da1c59aeca7a4e2304e4f953b934b859caa50187/packages/ai-sandbox-render). Its runtime is those three source files bundled with `bun build src/index.ts --packages external --target node --outfile dist/index.js`. The package manifest points TypeScript at the original sources and replaces the monorepo workspace peer with the version range used here. The npm lockfile checks the tarball integrity.

On December 14, 2026, the public npm registry returned 404 for `@tanstack/ai-sandbox-render`. The PR preview contained an earlier implementation. Switch to a published release after it passes the example on both harnesses.
