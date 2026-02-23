# Agent Instructions

## UI Work

- For any task touching UI, styles, or components, read `docs/ui-components.md` first.
- Treat `docs/ui-components.md` as the project source of truth for shadcn usage, theme rules, button variants, and verification commands.

## Railway GraphQL Work

- For Railway GraphQL calls, always use Relay operations and generated Relay types.
- Do not hand-roll Railway GraphQL query strings and response interfaces in server functions.
- Use `makeRailwayGraphQLRequest` for Railway operations.
- After adding or changing Railway GraphQL operations, run `pnpm relay` and use the generated files in `src/server/server-fns/__generated__/`.
- When importing `graphql` from `relay-runtime` in server code, use default import + destructuring (`import RelayRuntime from 'relay-runtime'; const { graphql } = RelayRuntime;`) to avoid CommonJS named-export issues in Vite.

## When writing React code

- don't use `as` to cast types. Always try to use the actual type instead. Use `satisfies` instead of `as` where applicable to help narrow the type. One caveat to this is that `as const` is prefered for constant or literal types.
- don't set state in a `useEffect`
- don't add JSX section marker comments in TSX files (for example `{/* Header */}` or `{/* --- Stacks --- */}`).

## File Organization Learnings

- Keep presentational UI in `src/client/components/**`.
- Keep project details feature-specific client code in `src/client/project-details/**` (components, state, constants, helpers, and types).
- Keep page/workflow state modules (reducers, action unions, init state) in `src/client/**` (not `src/client/components/**`).
- Do not place non-route support modules in `src/routes/**`, because files there are route entries in this project.
- Move broadly reusable helpers (for example error/string/shell helpers) to `src/lib/utils/**` instead of feature-local component folders.
