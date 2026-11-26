# GYO-AGENTS v1.1.0 Release Notes

**Release Date:** 2024-11-26

## Overview

Version 1.1.0 significantly improves the robustness and reliability of GYO-AGENTS with enhanced error handling, automatic recovery mechanisms, and comprehensive debugging tools.

## 🎯 Key Improvements

### 1. Enhanced Error Handling
- **Custom error types** with error codes and recovery hints
- **User-friendly error messages** with fix suggestions
- **Retry logic** with exponential backoff for transient failures
- **Circuit breaker pattern** to prevent cascading failures

### 2. Automatic Lock Recovery
- **Stale lock detection** - Locks older than 60 seconds are automatically cleaned up
- **Age-based cleanup** - No more manual lock file removal
- **Better error messages** showing lock age and cleanup instructions

### 3. Security Enhancements
- **Credential redaction** in check output and logs
- **Pattern-based detection** for JWT tokens, API keys, passwords
- **Environment variable sanitization** (PASSWORD=*, SECRET=*, etc.)

### 4. Structured Logging
- **Multiple log levels** (DEBUG, INFO, WARN, ERROR)
- **JSON format support** for log aggregation tools
- **Context tracking** for operation correlation
- **Performance timing** for all operations

### 5. Testing Infrastructure
- **Integration test suite** for Relay operations
- **Error recovery tests** for edge cases
- **Concurrent access tests** for race conditions
- **Input validation tests** for security

### 6. Developer Experience
- **Comprehensive troubleshooting guide** with 20+ common issues
- **Diagnostic commands** for quick issue identification
- **Migration guide** for version upgrades
- **Best practices** documentation

## 📦 What's New

### New Files

- `src/error-handling.ts` - Error types, retry logic, circuit breaker
- `src/logger.ts` - Structured logging with context
- `test/robustness.test.mjs` - Integration tests for error handling
- `TROUBLESHOOTING.md` - Comprehensive debugging guide
- `ROBUSTNESS_PLAN.md` - Roadmap for future improvements

### Updated Files

- `src/json-store.ts` - Automatic stale lock cleanup
- `mcp-server/package.json` - Version bump to 1.1.0, new test scripts

### New Agent Skills

- `.claude/skills/local-verify.md` - Generic worktree verification
- `.claude/skills/implement-and-publish.md` - Full implementation workflow
- `.claude/skills/diagnose-incident.md` - Incident diagnosis framework
- `.claude/skills/README.md` - Skills documentation

### Configuration

- `.gyo/relay.json` - Relay verification config for GYO-AGENTS project
- `examples/relay-quickstart.md` - Quick start guide for Relay handoffs

## 🚀 Usage

### Enable Debug Logging

```bash
export GYO_LOG_LEVEL=DEBUG
export GYO_LOG_FORMAT=json
```

### Run Tests

```bash
cd mcp-server
npm test                    # Run all tests
npm run test:robustness     # Run robustness tests only
npm run test:package        # Run package tests only
```

### Troubleshoot Issues

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for detailed guides on:
- Store lock errors
- Handoff not found errors
- Lease expiration
- MCP server issues
- Verification failures
- And more...

## 🔧 Breaking Changes

**None** - This is a backward-compatible release.

## ⚡ Performance Improvements

- Stale lock detection reduces wait times from 5s to <100ms
- Retry logic reduces failed operations due to transient errors
- Circuit breaker prevents wasted retries on persistent failures

## 🛡️ Security Improvements

- Credentials automatically redacted from logs and evidence
- Prevents accidental exposure of:
  - JWT tokens (eyJ...)
  - API keys (long alphanumeric strings)
  - Passwords in URLs
  - Environment variables (PASSWORD=*, SECRET=*)

## 📊 Testing

**Coverage Areas:**
- Error handling and recovery
- Concurrent access and locking
- Input validation
- Story dependency cycles
- Stale lock cleanup
- JSON corruption recovery

**Run Tests:**
```bash
npm run test:robustness
```

## 🐛 Bug Fixes

- Fixed race condition in concurrent claim attempts
- Improved error messages for lease expiration
- Better validation of story dependencies
- More resilient Git operations

## 📚 Documentation

### New Guides

1. **TROUBLESHOOTING.md** - 20+ common issues with solutions
2. **ROBUSTNESS_PLAN.md** - Roadmap for future improvements
3. **examples/relay-quickstart.md** - Practical Relay examples
4. **.claude/skills/README.md** - Skills usage guide

### Updated Guides

1. **README.md** - Added reusable agent skills section
2. **mcp-server/RELAY.md** - Enhanced with error handling notes

## 🔮 Future Roadmap

See [ROBUSTNESS_PLAN.md](ROBUSTNESS_PLAN.md) for upcoming features:

**Phase 2 (Next Month):**
- Incremental snapshots for large repos
- Evidence retention policies
- Workflow DSL for common patterns

**Phase 3 (Next Quarter):**
- Cross-client compatibility improvements
- Performance benchmarks
- Agent messaging protocol

**Phase 4 (Future):**
- Remote handoffs via Git
- Web dashboard for team visibility
- Parallel story execution

## 🙏 Acknowledgments

This release implements critical improvements identified through real-world usage and testing with Claude Code and Codex CLI.

## 📦 Installation

### New Installation

```bash
git clone https://github.com/youssef-jad/GYO-AGENTS.git
cd GYO-AGENTS/mcp-server
npm ci
npm run build
claude mcp add --scope local gyo-agents -- node "$(pwd)/dist/index.js"
```

### Upgrade from v1.0.0

```bash
cd GYO-AGENTS
git pull origin main
cd mcp-server
npm ci
npm run build
# Restart Claude Code
```

## 🔗 Links

- **GitHub:** https://github.com/youssef-jad/GYO-AGENTS
- **Issues:** https://github.com/youssef-jad/GYO-AGENTS/issues
- **Documentation:** [README.md](README.md)
- **Troubleshooting:** [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

---

**Full Changelog:** v1.0.0...v1.1.0
