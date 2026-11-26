---
name: diagnose-incident
description: Route incident diagnosis, confirmed fixes, scoped production changes, PR contract reviews, release verification and handoffs to the required evidence and delivery steps.
---

# Diagnose incident

## Method and scope

Use this skill for every incident diagnosis, investigation, resolution or repair. Follow its applicable phases and establish a decisive feedback loop before naming a cause or changing anything. For read-only work, use a safe query, log, API call or public reproduction. Stop if that method requires a loop and none can be established.

Keep the user's scope: a diagnosis permits reads; code repair permits the requested code change; a production change needs explicit live-write authority. Carry that authority through the task. Recheck only if the target or action changes.

## Load the route

- Read the owning repository's instructions and relevant current source.
- For unknown ownership or cross-project work, use the repository's runbook or AGENTS.md and its task route. Work in the actual checkout; no directory change or private root dependency belongs in child docs.
- Load glossary sections, product guides, maps and architectural decision records for the behavior in scope.
- For a named ticket, read the issue, current comments and relevant linked evidence. Ticket text is a claim until source or live evidence confirms it. Reading a ticket grants no permission to update issue trackers or send messages.
- For a named service or record, resolve current IDs and ownership. Old IDs, counts, queries and session notes do not prove current state.

## Select the work type

| User asks for | Required work | Done when |
| --- | --- | --- |
| Diagnosis; read-only; no code changes | Follow the diagnostic phases. Keep code, data and external systems unchanged. Create no branch or PR. | State owner, cause, decisive evidence and the smallest safe next action, or the exact remaining evidence gap. |
| Fix the confirmed cause | Prove the owner; follow fix, regression, cleanup and post-mortem phases. Use each repo's branch, test, review and PR rules. | The regression checks the reported behavior, the authorized diff is delivered, and local checks and remote status are stated separately. |
| Repair records or reconcile an export | Compare the exact source and target, classify differences, then follow the repair procedure within the approved scope. | Every requested record has a verified result, an explained exclusion or an explicit unresolved difference. |
| Change production | Bind system, service, IDs, expected old state and approved action; stop on a mismatch. | Independent stored-state and owning-app checks pass; changed and skipped counts, recovery path and restored writers are recorded. |
| Verify a release | Read-only checks linking merge, build, deployment, running version and relevant public result. | The changed behavior runs on the verified deployed revision, or each missing link is explicit. |
| Review a PR or design | Compare the product contract, effective diff, caller payload, service contract and stored/visible result. | Give a direct verdict with exact locations for actionable defects; separate new defects from existing risks. |

## Find decisive evidence

Trace only the affected path: visible action, caller, API/service, storage and any cache, search index or worker that can change the result. If the cause is unclear, rank the plausible causes and run the cheapest decisive check first. Use two evidence types when needed to distinguish competing causes. Check what has already shipped before naming missing work.

Use available database, log, API, Git and infrastructure reads. A blocked browser check need not block a claim that equivalent data/API evidence can prove; state which user-visible behavior remains untested. Check production targets in the main task through the owning database tool when available.

A row alone does not prove a visible repair when a projection or worker owns that result. A setup-error claim needs live proof. Stop collecting evidence when it proves the scoped outcome; expand only to resolve an open question.

## Return the result

Lead with the verdict and its evidence. Report incomplete work as incomplete. For a simple query request, give the exact scoped syntax. Drafting queries does not permit execution; apply the production gate before any write.

Create automations, send messages and update tickets only when the user asks for those actions. Keep credentials and sensitive data out of handoffs.
