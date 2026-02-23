# askew.stack.toml Guide

This document defines the preferred `askew.stack.toml` format for Askew.
Use this as the source of truth when authoring or updating stack configs so agents can parse them reliably.

## Goals

- Keep files explicit and predictable.
- Keep one clear way to express each concept.
- Prefer in-service relationship definitions over a separate relationship section.

## Minimal Example

```toml
name = "my-stack"

[[services]]
name = "dev"
kind = "container"
language = "node"
image = "ghcr.io/acme/dev-server:latest"
dev.path = "."
dev.install_command = "pnpm install"

[[services]]
name = "api"
kind = "container"
image = "ghcr.io/acme/api:latest"
relationship.DATABASE_URL = "postgres.DATABASE_URL"
relationship.REDIS_URL = "redis"

[[services]]
name = "postgres"
kind = "managed"
template_id = "postgres"
```

## Top-Level Keys

- `name` (required): Human-friendly stack name.

## `[[services]]` Entries

Each service is one `[[services]]` block.

Common keys:

- `name` (recommended): Logical service name.
- `kind` (optional): `container` or `managed`.
- `language` (optional): Runtime/language hint (for example `node`, `python`, `go`).
- `dev.path` (optional): Working directory relative to repo root.
- `dev.install_command` (optional): Command to install dependencies.
- `dev.start_dev_command` (optional): Command to start your app dev server (for example `npm start` or `pnpm dev`).
- `dev.preview_port` (optional): Port for your app dev server public preview URL. If omitted and `dev.start_dev_command` is set, Askew defaults to `3000`.
- `dev.agent` (optional, legacy): If set, it must be `opencode`.

`kind = "container"`:

- `image` or `dockerfile`/`dockerfile_path`.
- Prefer exactly one of `image` or `dockerfile`.
- `root_directory` (optional): Build context path relative to repo root. If omitted and `dockerfile` includes a subdirectory path, Askew infers context from that directory.

Dev source rule:

- For regular services, define `image` or `dockerfile`.
- For the selected dev service, `image`/`dockerfile` is optional. If omitted, Askew uses repo-based build for that service.

`kind = "managed"`:

- `template_id` (required).

Dev-run mode rule:

- If a service is intended to run as the active dev service, all `dev.*` runtime keys are required:
  - `dev.path`
  - `dev.install_command`
  - `dev.start_dev_command` (optional app process; Askew still runs OpenCode even when omitted)
- If multiple services are dev-capable (have dev runtime metadata), the stack creation UI lets you choose which one to use as the dev service.
- Askew applies `dev.install_command` as the Railway build command.
- Askew sets the Railway start command to a process supervisor that runs:
  - `opencode serve --hostname 0.0.0.0 --port $PORT`
  - and, when configured, your app command from `dev.start_dev_command` on `dev.preview_port` (default `3000`)
- Only `dev.agent = "opencode"` is supported.
- Askew bootstraps OpenCode automatically during build (`curl -fsSL https://opencode.ai/install | bash -s -- --no-modify-path`).
- Askew sets `OPENCODE_HOST=0.0.0.0` and `OPENCODE_PUBLIC_URL` on the dev service for remote/local connectivity.

Node + OpenCode Dockerfile example:

```dockerfile
FROM node:22-bookworm-slim

WORKDIR /workspace

# Install OpenCode
RUN curl -fsSL https://opencode.ai/install | bash -s -- --no-modify-path

# Optional: install repo deps during image build
# COPY package.json pnpm-lock.yaml ./
# RUN corepack enable && pnpm install --frozen-lockfile

CMD ["bash", "-lc", "opencode --version && node -v"]
```

Repository template:

- `/Users/scottrichardson/workspace/github.com/scottjr632/askew/docker/dev-server-node-opencode.Dockerfile`

Connecting From Local

1. Configure your selected dev service:
   - `dev.start_dev_command` for your app process (optional)
   - `dev.preview_port` for app preview URL target port (optional; defaults to `3000` when app command exists)
2. Deploy the stack and select that dev service in the stack form.
3. Use the OpenCode URL to attach your local OpenCode app/CLI.
4. If `dev.start_dev_command` is configured, use the Preview URL to open the app in your browser.

## Relationships (Preferred: Inline)

Define relationships directly in the service that consumes the variable.

Pattern:

- `relationship.<TARGET_ENV_VAR> = "<referenceService>"`
- `relationship.<TARGET_ENV_VAR> = "<referenceService>.<REFERENCE_VAR>"`

Examples:

```toml
[[services]]
name = "api"
kind = "container"
dockerfile = "services/api/Dockerfile"
relationship.DATABASE_URL = "postgres.DATABASE_URL"
relationship.REDIS_URL = "redis"
```

Resolution behavior:

- `postgres.DATABASE_URL` resolves to `${{postgres.DATABASE_URL}}` style Railway reference.
- `redis` with no variable suffix defaults to `RAILWAY_PRIVATE_DOMAIN`.

You may also use `relationships.<TARGET_ENV_VAR> = "..."`.
Both `relationship.` and `relationships.` prefixes are supported.

## Supported but Legacy Relationship Format

This older format is still accepted for backward compatibility:

```toml
[relationships.api]
DATABASE_URL = "postgres.DATABASE_URL"
REDIS_URL = "redis"
```

Prefer inline relationships in new files.

## Agent-Friendly Authoring Rules

- Always set explicit `name` on every `[[services]]` entry.
- Do not rely on autogenerated names.
- Keep service names stable across commits.
- You can define `dev.*` runtime metadata on multiple services when you want multiple dev-service options.
- Use uppercase snake case for env var targets.
- Use one relationship line per env var.
- Avoid comments inside relationship expressions.
- Prefer `dockerfile` over `dockerfile_path` in new files.
- Prefer `root_directory` over `rootDirectory` in new files.
- Prefer `template_id` over `templateId` in new files.

## Validation Checklist

Before committing a TOML change, verify:

1. `name` exists at top level.
2. At least one container service has dev runtime metadata (`dev.path`, `dev.install_command`, `dev.start_dev_command`, `dev.preview_port`, or `language`).
3. The selected dev service may optionally define `dev.start_dev_command` (Askew auto-configures a default when omitted).
4. If dev-run mode is intended, `dev.path` and `dev.install_command` are present.
5. Every container service has `image` or `dockerfile`.
6. If a container uses a nested `dockerfile`, set `root_directory` (or verify Askew inference matches your desired build context).
7. Every managed service has `template_id`.
8. Every inline relationship target var is non-empty.
9. Every relationship reference points to an existing logical service name.

## Full Example (Dockerfile-first)

```toml
name = "acme-platform"

[[services]]
name = "dev"
kind = "container"
language = "node"
dockerfile = "docker/dev-server-node-opencode.Dockerfile"
dev.path = "."
dev.install_command = "pnpm install"
dev.start_dev_command = "pnpm dev"
dev.preview_port = 3000

[[services]]
name = "web"
kind = "container"
dockerfile = "apps/web/Dockerfile"
relationship.API_URL = "api.RAILWAY_PRIVATE_DOMAIN"

[[services]]
name = "api"
kind = "container"
dockerfile = "apps/api/Dockerfile"
relationship.DATABASE_URL = "postgres.DATABASE_URL"
relationship.REDIS_HOST = "redis"

[[services]]
name = "postgres"
kind = "managed"
template_id = "postgres"

[[services]]
name = "redis"
kind = "managed"
template_id = "redis"
```
