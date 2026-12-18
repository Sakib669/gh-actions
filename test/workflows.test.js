import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { parse } from "yaml";

const workflowsDirectory = new URL("../.github/workflows/", import.meta.url);

function readWorkflow(fileName) {
  const filePath = fileURLToPath(new URL(fileName, workflowsDirectory));
  return parse(readFileSync(filePath, "utf8"));
}

test("the reusable workflow exposes a configurable Node.js version", () => {
  const workflow = readWorkflow("workflow_call.yml");
  const nodeVersionInput = workflow.on.workflow_call.inputs["node-version"];

  expect(nodeVersionInput).toMatchObject({
    default: "22",
    required: false,
    type: "string",
  });
});

test("the reusable workflow installs dependencies and runs the test suite", () => {
  const workflow = readWorkflow("workflow_call.yml");
  const steps = workflow.jobs.test.steps;

  expect(workflow.jobs.test["runs-on"]).toBe("ubuntu-latest");
  expect(steps).toContainEqual(
    expect.objectContaining({ uses: "actions/checkout@v4" }),
  );
  expect(steps).toContainEqual(
    expect.objectContaining({
      uses: "pnpm/action-setup@v4",
      with: { version: 10 },
    }),
  );
  expect(steps).toContainEqual(
    expect.objectContaining({
      uses: "actions/setup-node@v4",
      with: {
        "node-version": "${{ inputs.node-version }}",
        cache: "pnpm",
      },
    }),
  );
  expect(steps.map(({ run }) => run).filter(Boolean)).toEqual([
    "pnpm install --frozen-lockfile",
    "pnpm exec vitest run",
  ]);
});

test("the CI workflow calls the local reusable workflow for main branch changes", () => {
  const workflow = readWorkflow("ci_call.yml");

  expect(workflow.on).toMatchObject({
    push: { branches: ["main"] },
    pull_request: { branches: ["main"] },
  });
  expect(workflow.jobs["run-tests"]).toEqual({
    uses: "./.github/workflows/workflow_call.yml",
    with: { "node-version": "22" },
  });
});
