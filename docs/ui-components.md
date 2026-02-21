# UI Components and Theme Guide

## Purpose
This project uses shadcn components with a custom Askew theme. Use this guide for any UI changes so components stay consistent and theme-safe.

## Source of Truth
- Shadcn config: `components.json`
- Shared UI primitives: `src/components/ui/*`
- Theme tokens and CSS variables: `src/styles.css`
- Button API and variants: `src/components/ui/button.tsx`

## Required Rules
- Use shadcn primitives before creating custom HTML elements.
- Keep repeated styling in component variants, not per-instance `className` strings.
- Do not create raw `<button>` usage in app components. Use `<Button />` from `src/components/ui/button.tsx`.
- Preserve theme tokens in `src/styles.css`; do not replace with ad-hoc hex values in feature components.
- Use `@/lib/utils` `cn()` for class composition.

## Current Button Contract
- Always use `Button` from `src/components/ui/button.tsx`.
- Base button class includes `cursor-pointer`; do not re-add it in callsites.
- Existing variants:
- `default`
- `primary` (Askew CTA: pine teal)
- `destructive`
- `outline`
- `secondary`
- `nav`
- `nav-active`
- `ghost`
- `link`
- Existing sizes:
- `xs`, `sm`, `default`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`

## How to Add New UI Components
1. Check if a shadcn primitive already exists in `src/components/ui`.
2. If missing, add it with shadcn CLI:
```bash
npx shadcn@latest add @shadcn/<component-name>
```
3. Keep generated primitive in `src/components/ui`.
4. If the project needs repeated visual styling, extend variant APIs in the primitive file (example: `button.tsx`) instead of adding duplicate class strings across pages.
5. Use the primitive from route/feature components.

## Theme Rules
- The custom palette (`dust-grey`, `dry-sage`, `fern`, `hunter-green`, `pine-teal`) is defined in `src/styles.css` under `@theme inline`.
- Shadcn semantic variables are defined in `:root` and `.dark` in `src/styles.css`.
- Tailwind semantic color mappings (`--color-background`, etc.) are also defined in `src/styles.css`; keep them intact.
- When adding a new brand color:
1. Add token(s) in the first `@theme inline` block.
2. If needed semantically, wire them through shadcn variable mappings.
3. Prefer using semantic utilities or shared variants over repeating raw color classes.

## Verification Checklist
- Run scoped lint for source files:
```bash
pnpm eslint src
```
- Run typecheck:
```bash
pnpm exec tsc --noEmit
```
- Run production build:
```bash
pnpm build
```

## Quick Audits
- Find raw buttons outside shadcn primitives:
```bash
rg -n "<button\\b" src --glob '!src/components/ui/*'
```
- Find repeated CTA color classes that should become variants:
```bash
rg -n "bg-pine-teal|text-pine-teal|hover:bg-pine-teal" src
```

## Practical Standard for Future Changes
- If a style appears in 2+ places, add or update a variant.
- If a feature component requires many utility classes to mimic an existing UI primitive, stop and update the primitive API instead.
- Keep feature components focused on layout and state, not duplicative visual contracts.
