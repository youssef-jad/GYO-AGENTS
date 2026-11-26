# GYO Relay Quick Start

This guide shows how to hand off a coding task from one AI agent to another with verification.

## Prerequisites

1. **GYO-AGENTS MCP server connected** to Claude Code:
   ```bash
   claude mcp add --scope local gyo-agents -- node /absolute/path/to/GYO-AGENTS/mcp-server/dist/index.js
   ```

2. **Target project has `.gyo/relay.json`** committed with verification checks.

## Example Workflow

### Agent 1: Create and Start the Task

In Claude Code, say:

```
Use GYO Relay to create this coding task:

Objective: Add rate limiting to the API endpoints

Context: Implement middleware that limits requests to 100 per minute per IP. 
Store counters in memory for now.

Acceptance Criteria:
- Middleware checks request count per IP
- Returns 429 status when limit exceeded
- All tests pass
- Build succeeds

Before stopping, implement the feature, verify it with the checks, 
checkpoint your progress, and release the lease.
```

**What Agent 1 does:**
1. Calls `create_handoff` with the task details
2. Calls `claim_handoff` to get a lease token
3. Implements the rate limiting middleware
4. Calls `verify_result` to run `.gyo/relay.json` checks + Guardrails
5. Calls `checkpoint_handoff` with completed work, next steps, uncertainties
6. Releases the lease with `release: true`

### Agent 2: Continue the Work

Later, in a new Claude Code session:

```
Find and claim the unfinished GYO Relay handoff in this checkout. 
Read the checkpoint to see what's done and what remains. 
Complete any remaining work, run verification, and submit the result.
```

**What Agent 2 does:**
1. Calls `list_handoffs` to find tasks
2. Calls `get_handoff` to inspect the checkpoint and evidence freshness
3. Calls `claim_handoff` with the task ID (waits if lease still active)
4. Reads the checkpoint: completed items, next steps, uncertainties
5. Completes remaining work or fixes issues
6. Calls `verify_result` again to get fresh evidence
7. Calls `submit_result` with a summary

## Evidence Freshness

If code changed between Agent 1 and Agent 2, `get_handoff` shows:

```json
{
  "verified": false,
  "stale": true,
  "changedPaths": ["src/middleware/rate-limit.ts"],
  "headChanged": false,
  "indexChanged": true
}
```

Agent 2 sees this and knows to re-verify after continuing the work.

## Verification

Each `verify_result` call:
- ✅ Runs checks from `.gyo/relay.json` (build, tests, lint)
- ✅ Runs GYO Guardrails (catches bad patterns)
- ✅ Captures Git diff against base commit
- ✅ Snapshots file contents (detects regressions)
- ✅ Records exit codes and output

## Story Graphs (Multi-Step Tasks)

For complex tasks with dependencies:

```
Use GYO Relay to create this task with stories:

Objective: Implement user authentication

Stories:
1. "validate-input" - Validate email/password format
2. "hash-password" - Hash passwords with bcrypt (depends on: validate-input)
3. "jwt-tokens" - Generate JWT tokens (depends on: hash-password)
4. "login-endpoint" - POST /auth/login (depends on: jwt-tokens)

Each story should have acceptance criteria mapped to test checks.
```

Agents work on stories in dependency order. Each story requires verification before the next can start.

## Tips

- **Keep acceptance criteria specific** — Map each criterion to check IDs from `.gyo/relay.json`
- **Checkpoint often** — Save progress before long-running work
- **Check evidence freshness** — `get_handoff` shows if code drifted
- **Use story graphs for complex work** — Break into verifiable steps
- **Share the same profile** — Both agents need the same `GYO_AGENTS_DATA_DIR`

## See Also

- [Full Relay documentation](mcp-server/RELAY.md)
- [Relay verification validation](mcp-server/RELAY.md#real-client-validation--2026-11-09)
- [Builder → Verifier pattern](mcp-server/RELAY.md#builder--verifier)
