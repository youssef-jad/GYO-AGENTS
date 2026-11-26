---
name: local-verify
description: Run or verify a worktree locally, proving the checkout, runtime, focused tests and relevant browser behavior.
---

# Local verify

Use this for local verification in the user's scope. A request to run and verify a worktree covers necessary local starts; do not ask for that scope again. Keep runtime start, target identity, app readiness, loaded code, and behavior as separate claims. A missing earlier claim blocks later claims.

## 1. Establish the target

Read the target checkout's `AGENTS.md`, test commands, package scripts and browser instructions. Resolve the exact Git root and record HEAD and dirty status. Use the repository's current commands. Inspect setup, build and test hooks for remote uploads or data writes first.

Resolve the Start path from an explicit entry when given. Otherwise read `git -C <checkout> rev-parse --path-format=absolute --git-common-dir`. For `<main-checkout>/.git`, check the main checkout's direct sibling `Start`. For other Git layouts, use `git worktree list --porcelain` or an explicit Start path. Verify its `Makefile` and Compose file. Do not search arbitrary ancestors or use a worktree parent as Start. For a host-only run, mark Start not applicable unless its command or topology is needed.

When Start applies, read its available instructions, `README.md`, `Makefile`, active Compose files and `diagnose.sh` without printing env or secret values.

Done when the checkout, service, process mode, Start applicability, command, and expected behavior check are explicit.

## 2. Prepare the owned runtime

Before any Docker daemon action, resolve the effective Docker endpoint: `DOCKER_CONTEXT` takes precedence over `DOCKER_HOST`; otherwise use the selected context. Read its endpoint with `docker context inspect --format '{{json .Endpoints.docker.Host}}' <context>`. Require a local Unix socket. For subsequent commands, clear `DOCKER_CONTEXT` and `DOCKER_HOST` in that command's environment and pass `docker --host <checked-socket> ...`. Keep the user's global Docker context unchanged. Remote Docker, database or service targets block local startup and tests.

For a container, identify the exact existing container ID or name and inspect its Compose project and port owner before any start or rebind. If it is stopped or absent, start only the named service and needed owned dependencies within the authorized local run. Use a task-owned temporary Compose override with the absolute worktree bind. Preserve the active Compose files, overrides, project and port settings. Record `already_running`, `started`, `blocked` or `not_applicable`, with the command and exit code.

Record which services were already running, started, created or rebound, and the previous state needed to restore them. Check each affected service's database and external-service destinations privately before startup. Use local test credentials, synthetic data and disabled external side effects.

If a foreign owner or listener would be recreated, displaced or rebound, stop and report blocked. Keep the override outside the repository. Never kill a foreign listener, create a generic lock, or start an automatic multi-stack.

For a host process, prove the exact PID, command, working directory and listening TCP port with native process tools. Start a missing owned process from the exact checkout within scope. Do not add a container gate.

Done when the runtime start outcome is explicit and only a task-owned runtime can be changed.

## 3. Prove target identity

For a container, provide the exact checkout root, container root, optional published host TCP port, changed relative file and each known nested dependency/data mount. The helper validates the running state, checks health when present, selects the longest-prefix mount, requires a bind to the resolved checkout, rejects hidden or other-checkout mounts, and compares optional file hashes inside the container.

Treat a passing identity check as target identity evidence only. It does not prove a build, readiness, route, behavior or loaded compiled bundle. A blocked result stops the later checks. For a host process, use the native identity evidence from step 2 instead.

Done when the running process is tied to the requested source and port, or the identity gap is recorded as blocked.

## 4. Prove readiness and loaded code

After identity passes, run the Start or service health probe against the actual source. Use `docker exec` with the container source root, or the exact checkout as the host working directory. If a proxy fronts the service, check the direct service path and proxy path separately. A `200` response alone does not prove the route or the loaded worktree code.

For a backend service (Node, Python, Java, PHP, etc.), report pending migrations read-only with the appropriate tool (`npm run migrate:status`, `python manage.py showmigrations --plan`, `artisan migrate:status --pending`, etc.) inside the target container or process. A pending migration explains missing tables or columns before any behavior check.

Use named local migration, seed or token commands only when the user explicitly authorized the required local setup and the current repository needs them. Keep databases and data local and synthetic. Load credentials from the existing private source; keep values out of output, receipts and committed files. Do not use blanket setup, reset, down or prune targets.

For a running server, prove loaded code through its build/source identity or a decisive request to that server. A unit test loading local source cannot prove what a separate server or compiled browser bundle loaded. For a test-only run, identify the source loaded by the test process. Mark the applicable claim blocked when no proof exists. Record each command, expected result, observed result and exit code.

Done when app readiness and loaded-code evidence each have a separate outcome.

## 5. Verify behavior

Run the relevant focused tests from the actual source checkout. For a bug, run the focused check before and after when the pre-change checkout can run safely. Otherwise record the missing baseline: regression proof remains incomplete, while the post-change result is reported separately. Do not claim a failing baseline that was never checked.

For a UI change, use the real consuming browser, exercise the positive path and the negative path when relevant, and record what the browser observed. Do not replace a consumer check with a mock. Keep health, tests and browser outcomes as passed, failed, blocked or not applicable.

Done when behavior has evidence after the readiness and loaded-code gates, or the remaining gap is explicit.

## 6. Clean up and reuse evidence

Use the saved starting state for cleanup on success, failure or interruption. Leave reused running services unchanged. Stop services this task started; remove only those it created; restore prior mounts and start state after a rebind. Follow an explicit request to leave the new runtime running instead. Remove temporary overrides after restoration; retain and identify any override still needed by a runtime the user wants left running. Recheck HEAD and dirty status after the run. Do not change shared Start files or use a blanket cleanup command.

Reuse the task's existing output. Create or update a receipt only when another task needs durable evidence. Include runtime start, identity, readiness, loaded code, behavior, negative path, baseline gaps, cleanup and remaining gaps. Keep credentials, auth headers and sensitive data out of it.

Done when cleanup and evidence show what ran, what passed, and which claims remain open.
