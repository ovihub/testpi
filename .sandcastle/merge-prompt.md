# TASK

Integrate the completed task branches into the current integration branch, validate it, and push it for Paperclip QA.

Integration branch: `{{INTEGRATION_BRANCH}}`
Target branch: `{{TARGET_BRANCH}}`

Branches to integrate:

{{BRANCHES}}

# PROCESS

1. Confirm the current branch is `{{INTEGRATION_BRANCH}}` and its merge base is `origin/{{TARGET_BRANCH}}`.
2. For each listed branch, run `git merge <branch> --no-edit`.
3. Resolve merge conflicts by reading both sides and preserving the intended behavior.
4. Run all required validation:
   - `npm run typecheck`
   - `npm test -- --runInBand`
   - `npm run build`
5. If any merge or validation step fails, do not push a partial integration branch. For every affected GitHub Issue, remove every other `afk:*` state label and add only `afk:blocked`, then stop with the concrete failure.
6. Push the completed integration branch:
   ```bash
   git push --set-upstream origin {{INTEGRATION_BRANCH}}
   ```
7. For each integrated issue, update GitHub labels. Keep `Sandcastle`, remove `afk:ready`, `afk:running`, `afk:blocked`, and `afk:done`, then add only `afk:review`.

# GOVERNANCE

- Do not create a pull request.
- Do not merge into `{{TARGET_BRANCH}}`.
- Do not close any GitHub Issue.
- Paperclip QA reviews this pushed branch and creates the pull request after approval.

Integrated issues:

{{ISSUES}}

Once the branch is pushed and labels are updated, output `<promise>COMPLETE</promise>`.
