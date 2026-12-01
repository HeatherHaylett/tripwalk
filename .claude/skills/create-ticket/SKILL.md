---
name: create-ticket
description: Use when the user wants to create, draft, or file a GitHub issue/ticket for Tripwalk, or asks to turn an idea, bug, or review follow-up into trackable work. Runs the scope checks from CLAUDE.md (PRD, architecture §10, milestone order) before writing the issue.
---

# Create a Tripwalk ticket

Tickets live in GitHub Issues, grouped into ordered milestones. This skill drafts the issue, runs the pre-checks from `CLAUDE.md`, and files it only after the user confirms.

## 1. Pre-checks (do these before drafting)

1. **PRD.** Read the relevant part of `PRD.md`. Is the work in scope, a listed non-goal, or a "future idea"? If it's a non-goal, stop and confirm with the user before drafting.
2. **Rejected approaches.** Check `architecture.md` §10. If the idea resembles server-side reconciliation, per-item sync calls, generic idempotency keys, local/server ID pairs, or file-based attachment storage, say so and ask whether to proceed.
3. **Invariants.** If the work touches the write path, sync, or attachments, re-read the relevant `architecture.md` section in full and note which of the 7 invariants in `CLAUDE.md` it must respect. Put that in the ticket's Scope.
4. **Open questions.** If it depends on auth method, discovery/search UX, or the trip-detail UI (`PRD.md` §7), don't assume an answer. Flag it in the ticket as a dependency or question.
5. **Duplicates.** Run `gh issue list --state all --search "<keywords>"`. If something overlaps, link it or suggest extending it instead.

## 2. Pick the milestone

Run `gh api repos/:owner/:repo/milestones --jq '.[] | "\(.number) \(.title): \(.description)"'` and pick the matching one. Milestones are ordered, and each description records its dependencies. Current order:

1. View All Trips
2. Edit & Delete Trips
3. Itinerary Items
4. Sync & Offline
5. Accounts & Auth
6. Publish
7. Browse & Discovery
8. Bookmarks

If the ticket belongs to a later milestone than the one in progress, say so. Don't start it, only file it.

## 3. Draft the body

Use these sections, in this order:

```markdown
## Why
Context and motivation. Link the PR, review comment, or ticket this came from.

## Scope
- Concrete, checkable bullets naming files, functions, or fields.
- Include "Tests first" for new logic (use cases, repository methods, sync/outbox): which tests, against what (real in-memory WatermelonDB for repositories; a fake repository for use cases).
- Name any invariants from CLAUDE.md the change must respect.

## Out of scope
- Adjacent things deliberately left for other tickets (link them if they exist).

## Done when
- Observable, verifiable outcomes. Include "tests that were seen failing first" for new logic.
```

Rules:
- One ticket per branch and PR, so keep it small enough to finish in one. Split if it isn't.
- Title in sentence case, describing the outcome (e.g. "My Trips: loading, empty, and error states"), not the activity.
- Don't put status in the ticket body. GitHub tracks status.

## 4. Confirm, then file

Show the user the title, milestone, and body. Wait for a clear yes. Then:

```bash
gh issue create --title "<title>" --milestone "<milestone title>" --body-file <path>
```

Write the body to a temp file in the scratchpad for `--body-file`. Report the issue number and URL.

## 5. After filing

Remind the user that work starts on a branch named `<issue number>-<short-kebab-slug>` and never on `master`. Before closing, they can run the `ReviewAgent` against the ticket's "Done when" criteria.
