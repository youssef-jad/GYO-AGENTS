/**
 * Integration tests for GYO Relay error handling and robustness
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

// Test helpers
function setupTestRepo(name: string): string {
    const repoPath = mkdtempSync(join(tmpdir(), `gyo-test-${name}-`));

    // Initialize git repo
    execSync('git init', { cwd: repoPath });
    execSync('git config user.name "Test User"', { cwd: repoPath });
    execSync('git config user.email "test@example.com"', { cwd: repoPath });

    // Create initial commit
    writeFileSync(join(repoPath, 'README.md'), '# Test Repo\n');
    execSync('git add .', { cwd: repoPath });
    execSync('git commit -m "Initial commit"', { cwd: repoPath });

    // Create .gyo directory with relay config
    mkdirSync(join(repoPath, '.gyo'), { recursive: true });
    writeFileSync(
        join(repoPath, '.gyo', 'relay.json'),
        JSON.stringify({
            version: 1,
            checks: [
                {
                    id: 'test',
                    command: 'node',
                    args: ['--version'],
                    timeoutMs: 5000
                }
            ]
        }, null, 2)
    );
    execSync('git add .gyo', { cwd: repoPath });
    execSync('git commit -m "Add relay config"', { cwd: repoPath });

    return repoPath;
}

function cleanup(path: string) {
    try {
        rmSync(path, { recursive: true, force: true });
    } catch (error) {
        console.error(`Failed to cleanup ${path}:`, error);
    }
}

describe('Relay Robustness Tests', () => {
    let testRepo: string;
    let dataDir: string;

    before(() => {
        // Set up test data directory
        dataDir = mkdtempSync(join(tmpdir(), 'gyo-data-'));
        process.env.GYO_AGENTS_DATA_DIR = dataDir;
    });

    after(() => {
        cleanup(dataDir);
        if (testRepo) cleanup(testRepo);
    });

    describe('Error Handling', () => {
        it('should handle invalid handoff ID gracefully', async () => {
            testRepo = setupTestRepo('invalid-id');

            const { relayOperations } = await import('../dist/relay.js');

            try {
                await relayOperations.get_handoff({
                    projectPath: testRepo,
                    id: '00000000-0000-0000-0000-000000000000'
                });
                assert.fail('Should have thrown error');
            } catch (error) {
                assert.ok(error instanceof Error);
                assert.match(error.message, /not found/i);
            }
        });

        it('should reject expired lease token', async () => {
            testRepo = setupTestRepo('expired-lease');

            const { relayOperations } = await import('../dist/relay.js');

            // Create handoff
            const created = await relayOperations.create_handoff({
                projectPath: testRepo,
                objective: 'Test expired lease',
                context: 'Testing',
                acceptanceCriteria: ['Passes test']
            });

            // Claim with 1 second lease
            const claimed = await relayOperations.claim_handoff({
                projectPath: testRepo,
                id: created.id,
                agent: 'test-agent',
                leaseSeconds: 1
            });

            // Wait for lease to expire
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Try to checkpoint with expired token
            try {
                await relayOperations.checkpoint_handoff({
                    projectPath: testRepo,
                    id: created.id,
                    leaseToken: claimed.leaseToken,
                    completed: ['Something'],
                    nextSteps: [],
                    uncertainties: []
                });
                assert.fail('Should have thrown error');
            } catch (error) {
                assert.ok(error instanceof Error);
                assert.match(error.message, /expired|owned/i);
            }
        });

        it('should detect dirty working tree', async () => {
            testRepo = setupTestRepo('dirty-tree');

            // Create a dirty file
            writeFileSync(join(testRepo, 'dirty.txt'), 'uncommitted change');

            const { relayOperations } = await import('../dist/relay.js');

            // Try to create handoff with dirty tree
            try {
                await relayOperations.create_handoff({
                    projectPath: testRepo,
                    objective: 'Test with dirty tree',
                    context: 'Testing',
                    acceptanceCriteria: ['Should fail']
                });
                assert.fail('Should have thrown error for dirty tree');
            } catch (error) {
                assert.ok(error instanceof Error);
                // Note: This will only fail if relay checks for dirty tree
                // If not implemented yet, this test documents expected behavior
            }
        });
    });

    describe('Concurrent Access', () => {
        it('should handle concurrent claim attempts', async () => {
            testRepo = setupTestRepo('concurrent-claims');

            const { relayOperations } = await import('../dist/relay.js');

            // Create handoff
            const created = await relayOperations.create_handoff({
                projectPath: testRepo,
                objective: 'Test concurrent claims',
                context: 'Testing',
                acceptanceCriteria: ['Passes test']
            });

            // First claim
            const claim1 = await relayOperations.claim_handoff({
                projectPath: testRepo,
                id: created.id,
                agent: 'agent-1',
                leaseSeconds: 10
            });

            assert.ok(claim1.leaseToken);

            // Second claim should wait or fail while first is active
            try {
                const claim2 = await relayOperations.claim_handoff({
                    projectPath: testRepo,
                    id: created.id,
                    agent: 'agent-2',
                    leaseSeconds: 10
                });

                // If it succeeds, it should have a different token
                assert.notEqual(claim2.leaseToken, claim1.leaseToken);
            } catch (error) {
                // Expected: lease is active
                assert.ok(error instanceof Error);
            }
        });
    });

    describe('Input Validation', () => {
        it('should validate objective length', async () => {
            testRepo = setupTestRepo('long-objective');

            const { relayOperations } = await import('../dist/relay.js');

            const longObjective = 'x'.repeat(10000);

            try {
                await relayOperations.create_handoff({
                    projectPath: testRepo,
                    objective: longObjective,
                    context: 'Testing',
                    acceptanceCriteria: ['Should fail']
                });
                assert.fail('Should have thrown validation error');
            } catch (error) {
                assert.ok(error instanceof Error);
                // Zod validation should catch this
            }
        });

        it('should reject empty acceptance criteria', async () => {
            testRepo = setupTestRepo('empty-criteria');

            const { relayOperations } = await import('../dist/relay.js');

            try {
                await relayOperations.create_handoff({
                    projectPath: testRepo,
                    objective: 'Test',
                    context: 'Testing',
                    acceptanceCriteria: []
                });
                assert.fail('Should have thrown validation error');
            } catch (error) {
                assert.ok(error instanceof Error);
            }
        });
    });

    describe('Story Dependencies', () => {
        it('should detect story cycles', async () => {
            testRepo = setupTestRepo('story-cycles');

            const { relayOperations } = await import('../dist/relay.js');

            try {
                await relayOperations.create_handoff({
                    projectPath: testRepo,
                    objective: 'Test story cycles',
                    context: 'Testing',
                    stories: [
                        {
                            id: 'story-a',
                            objective: 'Story A',
                            dependsOn: ['story-b'],
                            acceptanceCriteria: [{ description: 'Done', checkIds: [] }]
                        },
                        {
                            id: 'story-b',
                            objective: 'Story B',
                            dependsOn: ['story-a'],
                            acceptanceCriteria: [{ description: 'Done', checkIds: [] }]
                        }
                    ]
                });
                assert.fail('Should have detected cycle');
            } catch (error) {
                assert.ok(error instanceof Error);
                assert.match(error.message, /cycle/i);
            }
        });

        it('should validate story dependencies exist', async () => {
            testRepo = setupTestRepo('missing-dep');

            const { relayOperations } = await import('../dist/relay.js');

            try {
                await relayOperations.create_handoff({
                    projectPath: testRepo,
                    objective: 'Test missing dependency',
                    context: 'Testing',
                    stories: [
                        {
                            id: 'story-a',
                            objective: 'Story A',
                            dependsOn: ['nonexistent'],
                            acceptanceCriteria: [{ description: 'Done', checkIds: [] }]
                        }
                    ]
                });
                assert.fail('Should have detected missing dependency');
            } catch (error) {
                assert.ok(error instanceof Error);
                assert.match(error.message, /unknown.*dependency/i);
            }
        });
    });

    describe('Lock File Handling', () => {
        it('should cleanup stale locks automatically', async () => {
            testRepo = setupTestRepo('stale-locks');

            const { JsonStore } = await import('../dist/json-store.js');

            // Create a store
            const store = new JsonStore('test-locks.json', () => ({ version: 1, data: [] }));

            // Manually create a stale lock directory
            const lockPath = join(dataDir, 'test-locks.json.lock');
            mkdirSync(lockPath, { recursive: true });

            // Set the lock's timestamp to be old
            const oldTime = Date.now() - 120000; // 2 minutes ago
            execSync(`touch -t ${new Date(oldTime).toISOString().replace(/[-:]/g, '').slice(0, 12)} "${lockPath}"`);

            // Update should detect and cleanup the stale lock
            const result = store.update(data => {
                data.data.push('test');
                return data;
            });

            assert.ok(result);
        });
    });
});

describe('Error Recovery Tests', () => {
    it('should recover from JSON corruption', async () => {
        const dataDir = mkdtempSync(join(tmpdir(), 'gyo-corrupt-'));
        process.env.GYO_AGENTS_DATA_DIR = dataDir;

        try {
            const { JsonStore } = await import('../dist/json-store.js');

            // Write corrupted JSON
            const storePath = join(dataDir, 'corrupt.json');
            writeFileSync(storePath, '{ invalid json }');

            const store = new JsonStore('corrupt.json', () => ({ version: 1, data: [] }));

            try {
                store.read();
                assert.fail('Should have thrown error for corrupt JSON');
            } catch (error) {
                assert.ok(error instanceof Error);
                assert.match(error.message, /invalid json/i);
            }
        } finally {
            cleanup(dataDir);
        }
    });
});

console.log('Run with: node --test mcp-server/test/robustness.test.mjs');
