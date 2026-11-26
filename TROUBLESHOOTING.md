# GYO-AGENTS Troubleshooting Guide

This guide helps you diagnose and fix common issues with GYO-AGENTS.

## Quick Diagnostics

### Check Installation

```bash
# Verify MCP server is built
node /path/to/GYO-AGENTS/mcp-server/dist/index.js --version

# Check data directory
echo $GYO_AGENTS_DATA_DIR  # Should show path or be empty (uses ~/.gyo-agents)
ls -la ~/.gyo-agents/      # Should exist with relay.json, corrections.json, etc.

# Test MCP connection
claude mcp list  # Should show gyo-agents in the list
```

---

## Common Issues

### 1. "Store is locked" Error

**Symptom:** 
```
Error: Store is locked: /Users/you/.gyo-agents/relay.json.lock
```

**Cause:** A previous operation was interrupted while writing to the store.

**Fix:**
```bash
# Check if any GYO processes are running
ps aux | grep gyo-agents

# If none running, check lock age
ls -lh ~/.gyo-agents/*.lock

# If lock is old (>1 minute) and no processes running, remove it
rm -rf ~/.gyo-agents/relay.json.lock
```

**Prevention:** 
- As of v1.1.0, stale locks (>60s) are automatically cleaned up
- If this keeps happening, check for zombie processes

---

### 2. "Handoff not found" Error

**Symptom:**
```
Error: Handoff not found in this project.
```

**Causes:**
1. Using wrong `projectPath` (must be absolute and match exactly)
2. Handoff was created in a different checkout
3. Data directory mismatch between sessions

**Fix:**
```bash
# Check your current project path
pwd

# List all handoffs
node /path/to/mcp-server/dist/index.js relay list_handoffs < '{"projectPath": "/absolute/path/to/project"}'

# Verify data directory is consistent
echo $GYO_AGENTS_DATA_DIR

# Check if handoff exists in relay.json
cat ~/.gyo-agents/relay.json | jq '.handoffs[] | {id, projectPath, objective}'
```

---

### 3. "Lease expired or owned by another claimant"

**Symptom:**
```
Error: Lease expired or owned by another claimant. Claim the handoff again.
```

**Causes:**
1. Lease expired (default 15 minutes)
2. Another agent claimed the handoff
3. Clock skew between sessions

**Fix:**
```bash
# Check current lease status
node /path/to/mcp-server/dist/index.js relay get_handoff < '{"projectPath": "/path", "id": "HANDOFF_UUID"}'

# Wait for lease to expire, then claim again
# Or release the lease from the current owner first
```

**Prevention:**
- Checkpoint regularly during long operations
- Use longer `leaseSeconds` for complex tasks
- Release lease when done: `release: true` in checkpoint

---

### 4. MCP Server Not Responding

**Symptom:** Agent says tools are unavailable or times out.

**Diagnosis:**
```bash
# Check if server can start
node /path/to/mcp-server/dist/index.js --help

# Test with MCP inspector
cd mcp-server
npm run inspect
# Open http://localhost:5173 and try calling a tool

# Check Claude Code connection
cat ~/.claude.json | jq '.mcpServers'
```

**Fix:**
1. **Rebuild the server:**
   ```bash
   cd mcp-server
   npm run build
   ```

2. **Restart Claude Code:**
   ```bash
   # Quit and relaunch Claude Code
   # Or use /mcp reload if available
   ```

3. **Check logs (if available):**
   ```bash
   # Enable debug logging
   export GYO_LOG_LEVEL=DEBUG
   export GYO_LOG_FORMAT=json
   ```

---

### 5. Verification Keeps Failing

**Symptom:** `verify_result` always returns `verified: false`.

**Diagnosis:**
```bash
# Check relay config
cat .gyo/relay.json

# Test checks manually
npm test  # or whatever your check command is

# Check Guardrails
node /path/to/mcp-server/dist/index.js guardrail check --working-tree

# View detailed evidence
node /path/to/mcp-server/dist/index.js relay get_handoff < '{"projectPath": ".", "id": "UUID"}' | jq '.evidence'
```

**Common Causes:**
1. **Check command fails:** Test commands manually
2. **Wrong working directory:** Checks run from project root
3. **Timeout too short:** Increase `timeoutMs` in `.gyo/relay.json`
4. **Guardrails violations:** Check `git diff HEAD` for forbidden patterns
5. **Fingerprint mismatch:** Code changed since last verification

**Fix:**
```bash
# If checks pass manually but fail in relay, check:
# 1. Paths in .gyo/relay.json are correct
# 2. Required env vars are set
# 3. Check output for clues

# View full check output
node /path/to/mcp-server/dist/index.js relay get_handoff < '{"projectPath": ".", "id": "UUID"}' | \
  jq '.evidence[0].checks[] | {id, exitCode, output}'
```

---

### 6. Git Errors During Snapshot

**Symptom:**
```
Error: fatal: not a git repository
```

**Causes:**
1. Not in a Git repository
2. Corrupted Git directory
3. Insufficient permissions

**Fix:**
```bash
# Verify Git setup
git status

# Check .git directory
ls -la .git

# Reinitialize if corrupted
git init
git add .
git commit -m "Reinitialize repository"

# Check permissions
ls -ld .git
chmod 755 .git
```

---

### 7. Story Dependencies Not Working

**Symptom:** `get_next_story` returns no ready stories.

**Diagnosis:**
```bash
# Check story status
node /path/to/mcp-server/dist/index.js relay get_handoff < '{"projectPath": ".", "id": "UUID"}' | \
  jq '.stories[] | {id, status, dependsOn}'

# View blocking dependencies
# A story is ready when all its dependsOn stories are "submitted" and have passing verification
```

**Fix:**
1. Complete prerequisite stories first
2. Verify blocked stories have passing checks
3. Check for circular dependencies (error on creation)

---

### 8. Credential Leaks in Output

**Symptom:** Sensitive data visible in check output or evidence.

**Fix (v1.1.0+):**
```bash
# Automatic redaction is enabled by default
# Patterns redacted:
# - JWT tokens (eyJ...)
# - API keys (long alphanumeric strings)
# - Passwords in URLs (https://user:pass@host)
# - Environment variables (PASSWORD=secret)

# To verify redaction works:
export GYO_LOG_LEVEL=DEBUG
# Credentials should appear as [REDACTED_*]
```

**Prevention:**
- Keep credentials in `.env` files (gitignored)
- Use credential managers, not hardcoded values
- Review check output before committing evidence

---

## Performance Issues

### Slow Verification

**Symptoms:**
- Verification takes >60 seconds
- Timeouts on large repositories

**Solutions:**

1. **Optimize check commands:**
   ```json
   {
     "checks": [
       {"id": "quick-test", "command": "npm", "args": ["test", "--", "--grep", "critical"]},
       {"id": "lint", "command": "npm", "args": ["run", "lint", "--", "--quiet"]}
     ]
   }
   ```

2. **Increase timeout:**
   ```json
   {"id": "slow-test", "timeoutMs": 120000}
   ```

3. **Reduce snapshot size:**
   - Add large files/directories to `.gitignore`
   - Limit to 10,000 files and 64 MiB (documented limit)

4. **Use `.gyo/relay.json` in subdirectories** for monorepos

---

### High Memory Usage

**Symptom:** Node.js process using excessive memory.

**Fix:**
```bash
# Limit evidence retention
# Edit relay.json to keep only last 20 verification records (default)

# Prune old handoffs
node /path/to/mcp-server/dist/index.js relay list_handoffs | \
  jq '.handoffs[] | select(.status == "submitted") | .id'
# Manually remove completed handoffs from relay.json if needed

# Increase Node.js memory limit
NODE_OPTIONS=--max-old-space-size=4096 node /path/to/mcp-server/dist/index.js
```

---

## Debugging Tips

### Enable Debug Logging

```bash
export GYO_LOG_LEVEL=DEBUG
export GYO_LOG_FORMAT=json  # Structured logs for parsing

# Start Claude Code or run MCP server
# Logs will show detailed operation traces
```

### Inspect Store Contents

```bash
# Pretty-print relay state
cat ~/.gyo-agents/relay.json | jq '.'

# Check specific handoff
cat ~/.gyo-agents/relay.json | jq '.handoffs[] | select(.id == "UUID")'

# View evidence history
cat ~/.gyo-agents/relay.json | jq '.handoffs[0].evidence[] | {at, passed, checks: .checks[].id}'

# Check Guardrails
cat ~/.gyo-agents/corrections.json | jq '.corrections[] | {id, lesson, scope}'
node /path/to/mcp-server/dist/index.js guardrail list
```

### Test MCP Tools Directly

```bash
# Test create_handoff
echo '{"projectPath": "/path/to/project", "objective": "Test", "context": "Debug", "acceptanceCriteria": ["Works"]}' | \
  node /path/to/mcp-server/dist/index.js relay create_handoff

# Test claim
echo '{"projectPath": "/path/to/project", "id": "UUID", "agent": "debug-agent"}' | \
  node /path/to/mcp-server/dist/index.js relay claim_handoff
```

---

## Getting Help

### Before Opening an Issue

1. **Check versions:**
   ```bash
   node --version  # Should be >=18.0.0
   git --version
   npm --version
   ```

2. **Collect diagnostics:**
   ```bash
   # System info
   uname -a
   
   # GYO state
   ls -lah ~/.gyo-agents/
   cat ~/.gyo-agents/relay.json | jq '.version'
   
   # MCP config
   cat ~/.claude.json | jq '.mcpServers.["gyo-agents"]'
   ```

3. **Try minimal reproduction:**
   - Create a fresh test repository
   - Run the failing operation in isolation
   - Capture full error output

### Where to Get Help

- **GitHub Issues:** https://github.com/youssef-jad/GYO-AGENTS/issues
- **Documentation:** [README.md](../README.md), [RELAY.md](../mcp-server/RELAY.md)
- **Examples:** [Quick Start](../examples/relay-quickstart.md)

### When Reporting Issues

Include:
- Exact error message
- Steps to reproduce
- GYO-AGENTS version/commit
- Node.js version
- Operating system
- Relevant logs (with credentials redacted)

---

## Preventive Measures

### Best Practices

1. **Keep data directory outside repo:**
   ```bash
   export GYO_AGENTS_DATA_DIR="$HOME/.gyo-agents"
   ```

2. **Commit `.gyo/relay.json`** so team shares check config

3. **Use absolute paths** for `projectPath`

4. **Checkpoint regularly** during long tasks

5. **Release leases** when done:
   ```javascript
   checkpoint_handoff({..., release: true})
   ```

6. **Test checks manually** before adding to `.gyo/relay.json`

7. **Keep credentials in `.env`**, not in code

8. **Review Guardrails** before approving:
   ```bash
   node /path/to/mcp-server/dist/index.js guardrail list
   ```

---

## Migration Guide

### Upgrading from v1.0 to v1.1

**Breaking Changes:** None

**New Features:**
- Automatic stale lock cleanup (>60s)
- Enhanced error messages with fix suggestions
- Structured logging
- Credential redaction in check output

**Action Required:**
```bash
# Rebuild MCP server
cd mcp-server
npm ci
npm run build

# Restart all Claude Code instances
```

**Optional:**
```bash
# Enable debug logging to see new log format
export GYO_LOG_LEVEL=DEBUG

# Use JSON logs for tooling
export GYO_LOG_FORMAT=json
```

---

*Last updated: 2024-11-26 | GYO-AGENTS v1.1.0*
