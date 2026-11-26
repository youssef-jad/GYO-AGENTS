---
name: implement-and-publish
description: Implement scoped work, review the uncommitted changes for correctness and excess complexity, then commit and publish the branch and PR.
disable-model-invocation: true
---

# Implement and publish

Use ultra-level reasoning for the requested fix, feature or specification. Keep every explicit requirement, security check and useful behavior test. This skill authorizes the implementation and PR flow below when the user invokes it; an explicit narrower request still controls scope.

## Own the workflow and route the work

This skill routes its own work. It does not require another orchestration skill. The main thread keeps its user-selected model and effort. It owns scope, architecture, review decisions, integration, verification and acceptance.

Route steps 1, 3 and 5 to one implementation helper. Resume that helper between steps when the harness supports it. Route steps 6 and 7 to one delivery helper. These steps run in order. The main thread accepts each result before the next dependent step starts. Helpers do not approve their own changes.

Route reviews differently from execution:

- The **Standards** and **Spec** reviewers in step 2 must use the main thread's model and effort. Do not apply the execution-helper model to them.
- Run the code-review in the main thread in step 4. It therefore uses the main thread's model and effort. If a harness runs it through a reviewer helper, that helper must use the main thread's model and effort.
- The main thread reads the complete final diff and makes the acceptance decision. Reviewer findings support that decision; they do not replace it.

Give each helper a bounded assignment: objective, owned files or operation, repository rules, starting state, relevant interfaces, acceptance check and evidence to return. Tell helpers sharing a workspace to preserve other agents' edits and not to revert work they do not own.

Helpers must message the main thread when a blocker or unexpected change needs a decision, then pause the dependent action and wait for direction. The main thread diagnoses the issue, removes an environment blocker or sends a focused correction back to the helper. If the harness cannot support messaging between them, the helper returns a blocked result and the main thread resumes the work through the supported mechanism. A blocker does not silently authorize the next step.

Keep a compact private handoff record of scope, baseline, task-owned paths, checks, findings and accepted content. Keep snapshots and handoffs out of commits and public output.

## Establish the work

Read the request, named ticket or review comment, repository rules and current source. Use the confirmed investigation or specification as the starting scope. Trace the affected callers and consumers before editing.

Record the requested result, test seam, repository, current branch, HEAD, upstream and existing PR. Inspect staged, unstaged and untracked files. Mark pre-existing work so reviews and commits include only this task's changes. Before changing a file that already has edits, save its starting bytes and staged/unstaged diffs in the task's private working area. Preserve untracked file ownership too. Keep those snapshots out of commits and public output. For an existing task branch, continue there. For new work, follow the repo's branch rules; isolate unrelated work without discarding or committing it. Resolve the actual remote and base branch; never assume `main` or `master`.

Done when the scope, baseline and behavior check are explicit. Use the current request as the review specification; ask only for a missing decision that changes scope, target, implementation, verification or delivery. The known HEAD and starting snapshot supply the review baseline without another permission question.

## 1. Implement — execution helper

Assign the scoped implementation to the implementation helper. Use the smallest change at the owner shared by the affected callers. Reuse existing code and installed dependencies. Keep working until the requested behavior is complete, including relevant failure and access-control paths.

For a bug, run a check that fails on the original defect and passes with the fix. Use the actual consumer or generated output when that is where it fails. Do not add tautological tests: copied constants, mocks that supply the desired answer, and assertions that repeat the implementation do not prove behavior. Keep real regression coverage. Explain a missing test seam instead of adding a test that cannot detect the defect.

Run focused checks during the change and required repo checks before delivery. Use `local-verify` when a runtime, browser or worktree needs verification. Do not run a full build for a text-only change unless the repository requires it.

The helper returns changed paths, the task diff, check commands and results, and blockers. The main thread inspects the actual changes and source evidence. It repeats a check when content changed or the returned evidence cannot establish the result.

If a required check is blocked, the helper messages the main thread and pauses the dependent work. The main thread unblocks it or directs the helper's fix. The helper reruns the check before the workflow advances.

Done when the requested behavior is implemented and relevant checks pass, or a specific blocker has been handed to the main thread for resolution.

## 2. Review the uncommitted changes — main thread and inherited-model reviewers

Apply independent **Standards** and **Spec** reviews to the current uncommitted task diff, before committing anything. The main thread examines their evidence and owns the review decision.

Use `git diff HEAD -- <task-paths>` for tracked staged and unstaged changes. Include the complete content of task-owned untracked files; Git diff omits them. Where the task started with edits in the same file, compare with the saved starting bytes and show surrounding context. Include committed branch context when it affects the new changes.

The review must cover the full task diff and return findings or an explicit no-findings result. Record an unavailable axis as incomplete.

Done when both axes inspected the full task diff and returned findings or an explicit no-findings result.

## 3. Fix code-review findings — execution helper

The main thread validates each finding against the source and request. Send actual defects and their evidence to the implementation helper. Explain any rejected finding with evidence. The helper fixes accepted findings, reruns affected checks and returns its changed diff and check output.

The main thread inspects that result and re-reviews changed behavior when needed to close a finding. Use the same inherited-model reviewer routing for any repeated review.

If a required check is blocked, the helper messages the main thread and pauses. The main thread unblocks it or directs the correction; the helper reruns the check.

Done when each finding is fixed or rejected with evidence and its affected checks pass.

## 4. Run the complexity review — main thread

Review the new uncommitted task diff, including untracked files, after the code-review fixes. Let it identify code to remove or simplify. It does not replace correctness, security or specification review.

Done when the complexity review covers the post-fix diff and gives its result.

## 5. Fix complexity findings and check the final diff — execution helper and main thread

The main thread selects useful cuts and sends them to the implementation helper. The helper applies them while preserving the requested behavior, reruns affected checks and returns the complete resulting diff.

The main thread inspects the final file list, complete diff and check output. It runs relevant final checks when changed content or insufficient evidence requires them. If the diff changed since the completed code-review, review the final diff again on both axes.

Resolve or reject every finding with evidence. If a required check cannot run, the helper messages the main thread and pauses. The main thread works to unblock it; the helper reruns it. Record any unresolved gap, but do not advance to commit or publish while a required check remains blocked unless the user explicitly accepts that specific exception.

Record the accepted final content and task-owned paths for the delivery helper. No unreviewed code may enter the accepted commit.

Done when the final task diff is reviewed, findings are resolved or rejected with evidence, and required checks pass or a specific exception was accepted.

## 6. Commit atomically — delivery helper

Give the delivery helper the accepted content, task-owned paths, starting snapshots and commit rules. It stages only task-owned files or hunks. If the index contains unrelated staged work, use an isolated index or task checkout and retain the saved original index.

The main thread compares the candidate commit tree with the accepted final content and baseline before accepting the commit. It must contain only reviewed task changes. For a mixed file, compare task hunks with its saved starting bytes; `git diff HEAD` alone cannot establish ownership.

If overlapping edits or dependencies cannot be separated and checked, the helper messages the main thread and pauses the commit. Resolve ownership before publication; never commit the whole mixed index or guess which edits to drop.

Run hooks against the candidate content. If a hook changes files or staged content, the helper messages the main thread and pauses. Review that delta and run affected checks before including it in an accepted commit. If a hook unexpectedly creates a commit containing changed content, treat that commit as unaccepted and withhold publication until the main thread has reviewed and checked the change.

Commit each cohesive change under the repository's commit rules. Fix hook failures without bypassing them. If no task diff remains, skip an empty commit and report the actual outcome.

The delivery helper returns commit SHAs and evidence that the committed tree matches the reviewed content and saved snapshots. The main thread verifies the resulting commits contain the reviewed work and preserve unrelated staged, unstaged and untracked changes.

Done when the commits match the reviewed content and unrelated work is preserved, checked against the snapshots.

## 7. Publish or continue the existing PR — delivery helper

After the main thread accepts the commits, the delivery helper inspects the remote and PR for the exact head repository and branch. Push to the same branch and update its open PR when continuing that work. Create a PR only when none exists for that work. A closed or merged PR is not an open PR; inspect its result and create a new task branch only for new remaining work.

Handle divergence with normal Git; preserve others' commits and avoid force pushes unless explicitly authorized. If divergence, conflict resolution or another operation changes accepted content or the commit sequence, the helper messages the main thread **before pushing** and pauses. The main thread revalidates affected content and checks, then accepts the resulting commits and tells the same helper to continue. If only a SHA changes and equivalent content is demonstrated, unchanged checks need not run again.

Use the available repository API and the repo's PR template. Avoid defaulting to generic tools. Keep verification details in the task unless the template asks for them. Follow local-only repository rules when there is no remote or PR flow. Publication does not authorize merging, deployment or production changes.

The helper fetches the exact remote task branch and confirms its tip equals the final local SHA. It reads the PR after publication: head repository, branch and SHA must match, and state must be open. It reads CI for that exact SHA and reports passed, failed, pending or no matching workflow separately from local checks.

The main thread independently checks the remote tip, PR identity and current CI state before accepting delivery. Follow an explicit wait/monitor request with the harness's supported task tools. Never substitute CI from an earlier push or call an open PR deployed.

Done when the correct open PR contains the reviewed commits and its current CI state is known, or the repository's local-only delivery rule is satisfied.

## Return the result

Give the behavior change, PR or local commit, check outcome and material gaps. Keep the answer inline and proportionate to the task.
