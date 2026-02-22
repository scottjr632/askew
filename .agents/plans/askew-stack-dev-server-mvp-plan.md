## Askew Stack + Dev Server MVP Design (UI-Only + DB Tracking)

### Summary

Build a file-driven stack system (`askew.stack.toml`) that provisions Railway resources for development, with exactly one dev server per stack and optional supporting services. All user interactions happen through the Askew UI (no CLI in MVP). The system stores stack definitions and runtime associations in Askew's database, including links to Railway project/environment/service/domain resources.

MVP supports remote Codex/OpenCode endpoints, optional public Railway URLs, and managed add-ons via raw Railway template IDs.

### Public APIs / Interfaces / Types

1. Stack config file format:
   - `askew.stack.toml` checked into the target repo

2. UI actions (server-side handlers invoked by UI):
   - `Create Stack` (register stack metadata + config source)
   - `Install Stack` (provision Railway resources + bootstrap dev server)
   - `Start Dev Server` (start app process + ensure exposure)
   - `Stop Dev Server` (stop/suspend service instance)
   - `Refresh Status` (sync DB state from Railway)

3. Core stack schema (TOML -> typed config):
   - `version`
   - `name`
   - `[repo]` with `url`, `branch`, `path`
   - `[dev_server]` with `agent`, `image`, `workspace_dir`, `install`, `dev_start`, `app_port`, `agent_port`
   - `[expose]` with `app` and `codex` (both opt-in booleans)
   - `[[services]]` with `kind = "container" | "managed"`
   - managed service: `template_id` (raw Railway template ID)
   - container service: `image` and optional command/port fields
   - optional `ttl` field stored but not enforced in MVP

4. Orchestration module (shared by server actions):
   - `installStack(stackId, context)`
   - `startStack(stackId, context)`
   - `stopStack(stackId, context)`
   - `syncStackState(stackId, context)`

5. Database model additions:
   - `stacks`
     - `id`, `name`, `repo_url`, `repo_branch`, `repo_path`, `config_path`, `config_hash`, `created_by`, `created_at`, `updated_at`
   - `stack_environments`
     - `id`, `stack_id`, `railway_project_id`, `railway_project_name`, `railway_environment_id`, `status`, `last_synced_at`
   - `stack_services`
     - `id`, `stack_id`, `service_key`, `kind` (`dev_server|container|managed`), `railway_service_id`, `railway_service_instance_id`, `template_id`, `status`, `metadata_json`
   - `stack_endpoints`
     - `id`, `stack_id`, `endpoint_type` (`app|codex`), `railway_domain_id`, `url`, `target_port`, `is_public`, `status`
   - `stack_operations`
     - `id`, `stack_id`, `operation_type` (`install|start|stop|sync`), `status`, `started_at`, `finished_at`, `error_message`

### Behavioral Contract

1. `Create Stack` (UI)
   - User provides repo reference + config file path (default `askew.stack.toml`).
   - Server reads and validates TOML.
   - Server stores stack record + normalized config snapshot/hash in DB.
   - No Railway provisioning yet.

2. `Install Stack` (UI)
   - Parse + validate current stack config.
   - Resolve/create dedicated Railway project for this stack.
   - Persist `railway_project_id` and `railway_environment_id` in DB.
   - Provision managed services from `template_id`; persist mappings.
   - Provision container services; persist mappings.
   - Provision dev server service + persistent workspace volume; persist mappings.
   - Clone repo onto dev server workspace via GitHub PAT.
   - Run `dev_server.install` once (idempotent marker file on workspace volume).
   - Do not run `dev_server.dev_start`.
   - Create Railway domains only for enabled exposures (`expose.app`, `expose.codex`), and persist endpoint mappings.

3. `Start Dev Server` (UI)
   - Validate stack exists and is installed; if not installed, run install flow first.
   - Redeploy/start dev server service instance.
   - Run `dev_server.dev_start` every start.
   - Ensure enabled exposures exist and are active.
   - Return status payload with app URL and optional codex URL.
   - Persist operation result + updated service/endpoint status in DB.

4. `Stop Dev Server` (UI)
   - Stop/suspend dev server deployment.
   - Keep provisioned resources and DB mappings intact.
   - Update DB status to stopped.

5. Dev server runtime
   - Agent configurable per stack: `codex` or `opencode`.
   - Codex endpoint uses remote HTTP mode.
   - Codex endpoint exposure is explicit opt-in (`expose.codex = true`).
   - App preview exposure uses Railway random URL when `expose.app = true`.
   - Public endpoints are unprotected random Railway URLs in MVP.

### Implementation Plan (Decision Complete)

1. Define stack schema + parser.
   - Add TOML parser + Zod validation module.
   - Enforce exactly one dev server definition.
   - Enforce command fields as single strings (`install`, `dev_start`).
   - Enforce managed services require `template_id`.

2. Add persistence layer for stacks and Railway associations.
   - Implement DB schema/migrations for `stacks`, `stack_environments`, `stack_services`, `stack_endpoints`, `stack_operations`.
   - Add repository/data-access methods for CRUD + status transitions.

3. Consolidate Railway client surface.
   - Keep one GraphQL client implementation and remove duplication.
   - Add typed operations for:
     - project lookup/create
     - service create/update/deploy
     - managed template deploy
     - domain create/list
     - environment/service discovery

4. Implement install orchestrator (DB-backed).
   - Create operation record (`install`, in-progress).
   - Ensure project/environment and persist IDs.
   - Create/update services and persist per-service mappings.
   - Run clone/install bootstrap with idempotency marker.
   - Create enabled domains and persist endpoint mappings.
   - Mark operation success/failure with error details.

5. Implement start/stop/sync orchestrators.
   - `startStack`: auto-install if required, run `dev_start`, refresh URL/status, persist updates.
   - `stopStack`: stop dev server deployment, persist stopped status.
   - `syncStackState`: query Railway and reconcile DB status drift.

6. Build UI workflows on top of server actions.
   - Replace mock stack list with DB-backed list.
   - Add stack detail view with Install/Start/Stop/Refresh controls.
   - Show operation timeline from `stack_operations`.
   - Show linked Railway resource IDs/URLs in UI.

7. Add status polling and optimistic UX.
   - Poll operation status while install/start is running.
   - Display granular provisioning phases and errors.
   - Refresh stack cards/details from DB projections.

### Failure Modes and Handling

1. Repo clone auth fails.
   - Error stored in `stack_operations.error_message`.
   - Install marked failed.
   - Stack remains registered in DB with partial resource mappings.

2. Managed template deploy yields unexpected shape.
   - Operation fails with actionable template compatibility error.
   - Preserve partial mappings for debugging/retry.

3. Domain creation/exposure failure.
   - Install/start can still complete with degraded endpoint status.
   - Endpoint row marked failed/degraded with status detail in metadata.

4. DB and Railway drift.
   - `Refresh Status` performs reconciliation and updates DB to Railway truth.

### Test Cases and Scenarios

1. Schema validation.
   - Valid TOML parses.
   - Missing required fields fail with specific messages.
   - Invalid `services` shape per `kind` fails correctly.

2. DB persistence integrity.
   - Creating a stack writes `stacks` row.
   - Install writes project/environment/service/endpoint mappings.
   - Operation rows capture lifecycle transitions and errors.

3. UI install flow.
   - Install action provisions resources and updates UI status without page reload.
   - Failed install surfaces exact error and preserves retry path.

4. UI start flow.
   - Start action on non-installed stack triggers install then start.
   - Re-start does not rerun `install`; does rerun `dev_start`.

5. Exposure flags.
   - `expose.app=false` => no app endpoint row/domain.
   - `expose.codex=false` => no codex endpoint row/domain.
   - Enabling flags creates endpoint rows with Railway URL mappings.

6. Sync/reconciliation.
   - Manual Railway-side changes are corrected by `Refresh Status`.

### Assumptions and Defaults

1. No CLI in MVP; all actions are initiated from the Askew UI.
2. TTL automation is out of scope for MVP; schema may carry TTL only.
3. One stack config file per repo root (`askew.stack.toml`).
4. GitHub clone auth is HTTPS + PAT.
5. Managed add-ons are provided as raw Railway template IDs.
6. Railway random URL generation is used for public exposure.
7. Future phase can add staging/prod DB attachment workflows (out of scope now).
