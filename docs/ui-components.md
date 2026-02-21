# UI Components and Theme Guide

## Purpose

This project uses shadcn components with a custom Askew theme. Use this guide for any UI changes so components stay consistent and theme-safe.

## Source of Truth

- Shadcn config: `components.json`
- Shared UI primitives: `src/components/ui/*`
- Theme tokens and CSS variables: `src/styles.css`
- Button API and variants: `src/components/ui/button.tsx`

---

## Rules

- Use shadcn primitives before creating custom HTML elements.
- Do not use raw `<button>` in feature components. Always use `<Button>` from `src/components/ui/button.tsx`.
- Do not hardcode hex values. Use only tokens defined in `src/styles.css`.
- Do not use raw Tailwind color scales (`rose-*`, `red-*`, `blue-*`, etc.) in feature components. Map them to Askew palette tokens or shadcn semantic variables first (see Color Tokens below).
- Use `cn()` from `@/lib/utils` for all class composition.
- If a style pattern appears in 2+ places, it belongs in a component variant or a shared primitive — not repeated `className` strings.
- Keep feature components focused on layout and state. Visual contracts live in primitives.
- Do not override core button colors/borders/background for an existing `variant` via per-instance `className`. If a button needs different styling, add or update a `button.tsx` variant and use that variant at callsites.

---

## Shadcn Primitives in Use

All primitives live in `src/components/ui/`. Install new ones with:

```bash
npx shadcn@latest add <component-name>
```

| Primitive      | Key exports used                                                          |
| -------------- | ------------------------------------------------------------------------- |
| `button.tsx`   | `Button`, `buttonVariants`                                                |
| `card.tsx`     | `Card`, `CardContent`                                                     |
| `input.tsx`    | `Input`                                                                   |
| `label.tsx`    | `Label`                                                                   |
| `badge.tsx`    | `Badge`                                                                   |
| `skeleton.tsx` | `Skeleton`                                                                |
| `table.tsx`    | `Table`, `TableBody`, `TableCell`, `TableHead`, `TableHeader`, `TableRow` |

Exports defined in these files but not yet used anywhere: `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardFooter`, `TableFooter`, `TableCaption`, `badgeVariants`.

---

## Button Contract

Always use `Button` from `src/components/ui/button.tsx`. The base class already includes `cursor-pointer` — do not re-add it at callsites.

**Variants in use:**

| Variant        | Purpose                                           | Where used                                        |
| -------------- | ------------------------------------------------- | ------------------------------------------------- |
| `primary`      | Main CTA (pine teal)                              | New Project, Create project, Create first project |
| `outline-dark` | Secondary action on dark panels                   | Cancel in CreateProjectPanel, Open repository     |
| `outline`      | Secondary action (shadcn semantic/light surfaces) | Reserved for semantic/light contexts              |
| `nav`          | Navigation link (inactive)                        | Header nav links                                  |
| `nav-active`   | Navigation link (active route)                    | Header nav links                                  |

**Variants defined but not yet called in feature code:** `default`, `destructive`, `secondary`, `ghost`, `link`, `outline`.

**Sizes in use:** `xs` (header + page-level CTAs), `sm` (form actions). Do not introduce new sizes without updating `button.tsx`.

**`buttonVariants` usage:** Use the `buttonVariants()` helper (not `<Button>`) only when you need to apply button styles to a non-button element (e.g., `<Link>`), as in `Header.tsx`.

**No variant patching at callsites:**

- Avoid: `variant="outline"` + `className="border-... bg-... text-... hover:..."` to replace its visual contract.
- Correct: add a dedicated variant (for example `outline-dark`) in `src/components/ui/button.tsx`, then use `variant="outline-dark"` where needed.

---

## Card Usage

The dark panel card style — `border-dust-grey-800 bg-dust-grey-900/40 shadow-none` — is the standard surface for all content panels. It appears on every `<Card>` in the app. If this becomes a formal `Card` variant, update this doc.

**Current standard pattern:**

```tsx
<Card className="border-dust-grey-800 bg-dust-grey-900/40 shadow-none py-0">
  <CardContent className="p-0">
    {' '}
    {/* or px-6 py-5 for forms */}
    ...
  </CardContent>
</Card>
```

For cards with a distinct header section (icon + title + subtitle), add a `border-b border-dust-grey-800 px-6 py-4` header div before `<CardContent>`, as in `CreateProjectPanel`.

---

## Form Layout Patterns

Forms use vertical rhythm via `space-y-5` on the `<form>` element. Field groups use `space-y-1.5`.

Two-column input grids:

```tsx
<div className="grid gap-4 sm:grid-cols-2">
```

Three-column read-only grids (detected/inferred fields):

```tsx
<div className="grid gap-3 sm:grid-cols-3">
```

Action rows are right-aligned:

```tsx
<div className="flex items-center justify-end gap-2 pt-1">
```

**Label overrides:** When using `<Label>` in a dense form context, apply the field-label style:

```tsx
<Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
```

---

## Table Patterns

Tables are always wrapped: `Card (panel style) > CardContent (p-0) > Table`.

`<TableHead>` labels use: `h-9 px-4 text-xs font-medium text-dust-grey-600 uppercase tracking-wider`

`<TableCell>` base padding: `px-4 py-3.5`

Optional columns use responsive hiding:

```tsx
className = 'hidden sm:table-cell px-4 py-3.5 w-40'; // stack column
className = 'hidden md:table-cell px-4 py-3.5 w-72'; // repo column
className = 'hidden lg:table-cell px-4 py-3.5 w-36'; // dev service column
```

Monospace secondary text in cells:

```tsx
className = 'text-xs text-dust-grey-500 font-mono truncate block';
```

---

## Presentational Sub-components

### `DetectedField` (`src/components/CreateProjectPanel.tsx`)

A file-local component for displaying auto-detected read-only metadata fields (stack, dev service, agent). Use this pattern — not a raw `<Input readOnly>` — for any field the user cannot edit.

```tsx
function DetectedField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500">
        {label}
      </p>
      <p className="truncate font-mono text-xs text-dust-grey-200">
        {value || '—'}
      </p>
    </div>
  );
}
```

### `StatusBadge` (`src/components/StatusBadge.tsx`)

Shared component for project/stack status display. Wraps `<Badge variant="outline">` with a color-keyed config for statuses: `ready`, `provisioning`, `stopped`, `failed`. Includes an animated pulse dot. Not yet wired to any view — add it to table rows and detail views as status data becomes available.

---

## Icon Usage

Icons come from `lucide-react`. Prefer these established sizes:

| Size    | Context                                              |
| ------- | ---------------------------------------------------- |
| `13`    | Inline with text (buttons, banners, status messages) |
| `14`    | Table row disclosure arrows                          |
| `16`    | Structural icons in card headers                     |
| `18–20` | Decorative / empty-state icons                       |

Icons currently in use: `AlertCircle`, `CheckCircle2`, `ChevronRight`, `Circle`, `Github`, `Layers`, `LoaderCircle`, `Plus`.

Loading spinners use `<LoaderCircle size={13} className="animate-spin" />`.

---

## Color Tokens

The Askew palette is defined in `src/styles.css` under the first `@theme inline` block. Shadcn semantic variables are in `:root` / `.dark`. Always use these — never hardcode hex values or use raw Tailwind color scales in feature components.

### `dust-grey` — surfaces, text, and borders

| Token                  | Use                                       |
| ---------------------- | ----------------------------------------- |
| `dust-grey-100`        | Primary body text and headings            |
| `dust-grey-200`        | Monospace detected/secondary values       |
| `dust-grey-300`        | Form labels, muted text                   |
| `dust-grey-400`        | Loading state text, empty state body      |
| `dust-grey-500`        | Sub-labels, secondary metadata            |
| `dust-grey-600`        | Table headers, input placeholder text     |
| `dust-grey-700`        | Tertiary text (counts, icons at rest)     |
| `dust-grey-800`        | Card borders, row dividers, header border |
| `dust-grey-900/30–/40` | Card fills, panel backgrounds             |
| `dust-grey-900/80`     | Row hover background                      |
| `dust-grey-950`        | Page root background, header background   |

### `pine-teal` — primary brand accent

| Token                             | Use                                                |
| --------------------------------- | -------------------------------------------------- |
| `pine-teal-300`                   | Monospace text inside inspection result            |
| `pine-teal-400`                   | Success icons, logo mark, status tint              |
| `pine-teal-500`                   | Spinner tint during inspection                     |
| `pine-teal-700` / `pine-teal-600` | Button `primary` base / hover (in `button.tsx`)    |
| `pine-teal-800/60`                | Detected-section card border (inspected state)     |
| `pine-teal-900/60`                | Panel header icon well background                  |
| `pine-teal-950/40`                | Detected-section card background (inspected state) |

### `fern` — "ready" status (in `StatusBadge`)

`fern-400` (dot + text), `fern-700/60` (border), `fern-900/20` (bg)

### `dry-sage` — "provisioning" status (in `StatusBadge`)

`dry-sage-400` (dot + text), `dry-sage-700/60` (border), `dry-sage-900/20` (bg)

### `hunter-green`

Defined in `styles.css` but not yet used in any component. Reserved for future status or accent use.

### Destructive / error colors

`rose-*` and `red-*` are currently used directly in `CreateProjectPanel.tsx` (error banners) and `StatusBadge.tsx` (failed state). **This is a known violation of the no-raw-Tailwind-colors rule.** The correct fix is to either:

1. Add an Askew `rose` ramp to `styles.css` and replace the raw tokens, or
2. Wire error states through shadcn's `--destructive` / `--destructive-foreground` semantic variables.

Until that is done, keep error styling consistent with the existing pattern:

```tsx
// Error banner — current interim pattern
<div className="flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300">
  <AlertCircle size={13} className="shrink-0" />
  {message}
</div>
```

---

## Page Shell

```tsx
// Full-height dark root
<div className="min-h-screen bg-dust-grey-950 text-dust-grey-100">
  // Centered content column
  <main className="max-w-5xl mx-auto px-6 py-10">
```

Header: `h-14 px-6 flex items-center justify-between border-b border-dust-grey-800 bg-dust-grey-950`

Page title row: `flex items-center justify-between mb-8`

---

## Verification Checklist

After any UI change, run:

```bash
pnpm eslint src
pnpm exec tsc --noEmit
pnpm build
```

### Quick Audits

Find raw `<button>` elements outside shadcn primitives:

```bash
rg -n "<button\b" src --glob '!src/components/ui/*'
```

Find raw Tailwind color scales that should use Askew tokens:

```bash
rg -n "text-red-|bg-red-|border-red-|text-rose-|bg-rose-|border-rose-|text-blue-|bg-blue-" src --glob '!src/components/ui/*'
```

Find repeated CTA color classes that should be variants:

```bash
rg -n "bg-pine-teal|text-pine-teal|hover:bg-pine-teal" src --glob '!src/components/ui/*'
```
