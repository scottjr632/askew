# Follow-ups

## Stack Provisioning State Should Survive Page Refresh

### Problem

If a user refreshes while stack creation is running, the client-side progress UI resets.  
Today the stack DB record is inserted near the end of creation (`persist_stack`), so there may be no durable record to rebuild in-progress state from.

### Why It Matters

- Users can lose visibility into ongoing provisioning work.
- Users may retry creation and trigger duplicate deployments.
- Support/debugging is harder without a durable operation record.

### Options

1. Persist stack early in Postgres (recommended baseline)
- Insert a stack row immediately after environment resolution.
- Add lifecycle state fields (for example: `provisioning | ready | failed`, `lastError`, timestamps).
- Update status through each step and expose it in route loader polling.

2. Add Redis-backed job/progress state (recommended if we need stronger orchestration)
- Store operation progress in Redis keyed by operation ID.
- Keep step-level state, heartbeat, lock/idempotency keys, and short-lived event history.
- Use Redis to support resumable workers, cross-instance coordination, and cancellation/retry controls.
- Mirror final durable result into Postgres.

3. Hybrid model (preferred long-term)
- Postgres remains source of truth for durable stack/entity state.
- Redis handles transient orchestration state and progress events.
- UI reads durable state + latest transient progress.

### Recommendation

Use the hybrid model:
- Start with early Postgres persistence to close the refresh-gap quickly.
- Introduce Redis for operation orchestration once we need robust retry/resume/lock semantics across instances.

### Acceptance Criteria

- Refreshing during provisioning still shows an in-progress stack.
- User can see latest known step and per-service/container runtime status after refresh.
- Duplicate create requests for the same stack operation are rejected or coalesced.
- Failed operations expose a durable error message and terminal state.
