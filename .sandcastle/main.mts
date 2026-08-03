// Parallel Planner with Review — AFK integration loop
//
// Phase 1: plans the currently eligible GitHub issues.
// Phase 2: implements and reviews each unblocked issue in an isolated sandbox.
// Phase 3: integrates successful branches into one pushed branch for Paperclip QA.

import * as sandcastle from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";
import { execFileSync } from "node:child_process";
import { z } from "zod";

const planSchema = z.object({
  issues: z.array(
    z.object({ id: z.string(), title: z.string(), branch: z.string() }),
  ),
});

// One dispatch creates one reviewable integration branch. Rework is scheduled
// by a later Paperclip dispatch after QA feedback.
const MAX_ITERATIONS = 1;
const model = sandcastle.sandcastleEnv("SANDCASTLE_MODEL", "gpt-5.5");
// The host dependency tree is copied into task worktrees. Do not run npm install
// in each sandbox: this project uses a local file: Sandcastle dependency, and
// installs can both rewrite the shared lockfile and exceed the hook timeout.
const hooks = {};
const copyToWorktree = ["node_modules"];
const targetBranch = process.env.AFK_BASE_BRANCH ?? "develop";
const issueKey =
  process.env.PAPERCLIP_ISSUE_ID?.slice(0, 8) ?? Date.now().toString();
const integrationBranch = `sandcastle/run-${issueKey}`;

const branchHasCommitsBeyondTarget = (branch: string): boolean =>
  Number.parseInt(
    execFileSync("git", ["rev-list", "--count", `${targetBranch}..${branch}`], {
      encoding: "utf8",
    }).trim(),
    10,
  ) > 0;

const remoteBranchExists = (branch: string): boolean => {
  try {
    return execFileSync("git", ["ls-remote", "--heads", "origin", branch], {
      encoding: "utf8",
    }).trim().length > 0;
  } catch {
    return false;
  }
};

const sandbox = () =>
  docker({
    network: "playwright-mcp_default",
    mounts: [
      {
        hostPath: "~/.pi/agent",
        sandboxPath: "/home/agent/.pi/agent",
      },
    ],
  });

for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
  console.log(`\n=== Iteration ${iteration}/${MAX_ITERATIONS} ===\n`);

  const plan = await sandcastle.run({
    hooks,
    sandbox: sandbox(),
    name: "planner",
    maxIterations: 1,
    agent: sandcastle.pi(model),
    promptFile: "./.sandcastle/plan-prompt.md",
    output: sandcastle.Output.object({ tag: "plan", schema: planSchema }),
  });

  const issues = plan.output.issues;
  if (issues.length === 0) {
    console.log("No unblocked AFK work. Exiting.");
    console.log('PAPERCLIP_RESULT_JSON={"status":"no_work","issues":[]}');
    break;
  }

  console.log(
    `Planning complete. ${issues.length} issue(s) to work in parallel:`,
  );
  for (const issue of issues) {
    console.log(`  ${issue.id}: ${issue.title} → ${issue.branch}`);
  }

  const settled = await Promise.allSettled(
    issues.map(async (issue) => {
      const taskSandbox = await sandcastle.createSandbox({
        branch: issue.branch,
        sandbox: sandbox(),
        hooks,
        copyToWorktree,
      });

      try {
        const implement = await taskSandbox.run({
          name: "implementer",
          maxIterations: 100,
          agent: sandcastle.pi(model),
          promptFile: "./.sandcastle/implement-prompt.md",
          promptArgs: {
            TASK_ID: issue.id,
            ISSUE_TITLE: issue.title,
            BRANCH: issue.branch,
          },
        });

        // Sandcastle can sync a committed task branch while returning an empty
        // commits array. The Git branch is the integration authority.
        if (!branchHasCommitsBeyondTarget(issue.branch)) {
          return { hasCommits: false };
        }

        await taskSandbox.run({
          name: "reviewer",
          maxIterations: 1,
          agent: sandcastle.pi(model),
          promptFile: "./.sandcastle/review-prompt.md",
          promptArgs: {
            BRANCH: issue.branch,
          },
        });

        return { hasCommits: branchHasCommitsBeyondTarget(issue.branch) };
      } finally {
        await taskSandbox.close();
      }
    }),
  );

  for (const [index, outcome] of settled.entries()) {
    if (outcome.status === "rejected") {
      console.error(
        `  ✗ ${issues[index]!.id} (${issues[index]!.branch}) failed: ${outcome.reason}`,
      );
    }
  }

  const completedIssues = settled
    .map((outcome, index) => ({ outcome, issue: issues[index]! }))
    .filter(
      (entry) =>
        entry.outcome.status === "fulfilled" && entry.outcome.value.hasCommits,
    )
    .map((entry) => entry.issue);

  const completedBranches = completedIssues.map((issue) => issue.branch);
  if (completedBranches.length === 0) {
    console.log("No commits produced. Nothing to integrate.");
    console.log('PAPERCLIP_RESULT_JSON={"status":"no_work","issues":[]}');
    continue;
  }

  const integrationResult = await sandcastle.run({
    hooks,
    sandbox: sandbox(),
    copyToWorktree,
    name: "integrator",
    branchStrategy: { type: "branch", branch: integrationBranch },
    maxIterations: 1,
    agent: sandcastle.pi(model),
    promptFile: "./.sandcastle/merge-prompt.md",
    promptArgs: {
      BRANCHES: completedBranches.map((branch) => `- ${branch}`).join("\n"),
      ISSUES: completedIssues
        .map((issue) => `- ${issue.id}: ${issue.title}`)
        .join("\n"),
      INTEGRATION_BRANCH: integrationBranch,
    },
  });

  if (
    !integrationResult.completionSignal?.includes("COMPLETE") ||
    !remoteBranchExists(integrationBranch)
  ) {
    throw new Error(
      `Integration did not complete and push ${integrationBranch} (completion signal: ${integrationResult.completionSignal ?? "none"}).`,
    );
  }

  console.log("Integration branch pushed for QA.");
  console.log(
    `PAPERCLIP_RESULT_JSON=${JSON.stringify({
      status: "review_ready",
      integrationBranch,
      targetBranch,
      issues: completedIssues.map(({ id, title, branch }) => ({
        id,
        title,
        branch,
      })),
    })}`,
  );
}

console.log("\nAll done.");
