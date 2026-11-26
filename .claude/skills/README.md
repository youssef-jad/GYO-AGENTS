# GYO-AGENTS Claude Code Skills

This directory contains reusable skills for Claude Code agents working with GYO-AGENTS.

## Available Skills

### `/local-verify` - Local Verification
Run and verify a worktree locally with separated claims for runtime, identity, readiness, loaded code, and behavior.

**Use when:** You need to prove a checkout runs correctly, verify tests pass, or validate browser behavior.

**Key features:**
- Docker/container identity verification
- Health probe and readiness checks  
- Migration status detection
- Cleanup and evidence recording

### `/implement-and-publish` - Full Implementation Workflow
Implement features or fixes with multi-stage review (Standards, Spec, Complexity) before commit and PR publication.

**Use when:** Implementing a feature or bug fix that needs thorough review and verification.

**Key features:**
- Helper agent routing (implementation + delivery)
- Uncommitted diff review before commit
- Atomic commits with baseline preservation
- PR publication with CI verification

### `/diagnose-incident` - Incident Diagnosis
Route incident diagnosis, investigation, resolution with decisive evidence loops.

**Use when:** Investigating production issues, debugging incidents, or verifying releases.

**Key features:**
- Read-only diagnosis vs code repair scoping
- Decisive evidence collection
- Production change gates
- Release verification chains

## Usage

In Claude Code, invoke a skill with:
```
/local-verify this checkout
```

or reference it in a task:
```
Use /implement-and-publish to add pagination to the users endpoint
```

## Skill Invocation

These skills are automatically available in Claude Code sessions when this repository is active. The `.claude/skills/` directory is scanned on session start.
