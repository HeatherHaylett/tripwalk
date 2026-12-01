---
name: ship-ticket
description: Use when the user runs /ship-ticket <issue-number>, or asks to open the PR / ship / send off a Tripwalk ticket for review. Pushes the ticket branch, opens (or reuses) a draft PR containing `Closes #N`, runs ReviewAgent against the ticket's "Done when" criteria, and posts the review as a PR comment. Never marks the PR ready, merges, or closes the issue.
---

# Ship a Tripwalk ticket

Collapses "open the PR" and "run the adversarial review" into one step, so a ticket can't reach merge without having been reviewed. The review lands on the PR as a comment; the ticket closes only when the PR is merged (via `Closes #N`).

Argument: the issue number (`/ship-ticket 7`). If it's missing, ask for it.

## Hard limits

- **Never** run `gh issue close`, `gh pr ready`, or `gh pr merge`. Marking ready and merging are human actions; the draft state is the friction that makes the user read the review first.
- **Never** open a second PR for a branch that already has one.
- If any check below fails, stop and say why. Don't guess or work around it.

## 1. Check the branch

1. `git branch --show-current`.
2. It must not be `master`, and its name must start with `<issue-number>-` (per `CLAUDE.md`: `<issue number>-<short-kebab-slug>`). If it's `master` or the number doesn't match, **stop and ask** which branch is meant. Don't switch branches or rename anything yourself.
3. The working tree should be clean (`git status --porcelain`). If there are uncommitted changes, tell the user and ask whether to continue. The review only sees committed work (`master...HEAD`), so uncommitted changes would go unreviewed.
4. `git log master..HEAD --oneline` must be non-empty. If there are no commits ahead of `master`, stop: there is nothing to review.

## 2. Fetch the ticket

```bash
gh issue view <N> --json number,title,body,state
```

- If the issue is not `OPEN`, stop and ask.
- Extract the **"Done when"** section (the `## Done when` heading to the next `##` heading or end of body). If there is no such section, stop and say so rather than reviewing against generic quality bars. `ReviewAgent` is explicitly told not to do that either.

## 3. Push and open or reuse the draft PR

1. `git push -u origin HEAD`.
2. Look for an existing PR for the branch: `gh pr list --head "$(git branch --show-current)" --state open --json number,url,isDraft`.
   - **Exists:** reuse it. Don't edit its title or body. (If it lacks `Closes #<N>` in the body, tell the user instead of silently rewriting their description.)
   - **Doesn't exist:** create one:
     ```bash
     gh pr create --draft --base master --title "<ticket title>" --body-file <scratchpad file>
     ```
     Write the body to a file in the scratchpad directory, not inline. Get the diff with `git diff master...HEAD` and `git log master..HEAD`, and use this format:

     ```markdown
     ## What
     One sentence on what this PR does.

     ## Why
     Brief context on why the change is needed. Reference the ticket.

     ## Changes
     - Specific changes, grouped by area
     - Mention any files deleted or renamed

     Closes #<N>
     ```

     Use the repo's commit attribution trailer for PR descriptions if the session provides one.

## 4. Run the adversarial review

Invoke the `ReviewAgent` subagent (Agent tool, `subagent_type: "ReviewAgent"`). Pass it, explicitly:

- the ticket number and title,
- the branch and the diff range `master...HEAD`,
- the ticket's **"Done when"** text, quoted in full,
- an instruction to check the diff against those criteria in addition to the `CLAUDE.md` invariants, `architecture.md` §10, and layering rules (the agent's own checklist).

It has read-only tools and will not edit anything. Its final message is the report.

## 5. Post the report to the PR

Write the report to a file in the scratchpad directory and post it. Don't use inline shell quoting:

```bash
gh pr comment <PR number> --body-file <scratchpad file>
```

Prefix the comment with a heading so repeated runs are distinguishable, e.g.:

```markdown
## Adversarial review: <short commit sha> (<date>)

Reviewed `master...<sha>` against ticket #<N>'s "Done when" criteria.

<agent report, verbatim>
```

Always add a **new** comment. Don't edit or delete earlier review comments; the history of findings and fixes is part of the record.

The command doesn't need to print the findings or ask for confirmation before posting. Findings are read on the PR.

## 6. Finish

Reply with just: the PR URL, that it is a **draft**, and that the review comment is posted. Remind the user that the next steps are theirs: read the review, fix what's real (then re-run `/ship-ticket <N>`, which pushes the new commits and adds a new review comment to the same PR), then mark the PR ready and merge. The ticket closes on merge.

## Recommended path

This is a convenience and discipline aid, **not a hard gate**. Closing a ticket by hand is still possible. The recommended path in this repo is: `/ship-ticket <N>` → read the review → mark the PR ready → merge.
