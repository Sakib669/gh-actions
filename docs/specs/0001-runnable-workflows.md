# 0001. Make the GitHub Actions workflows runnable

**Date**: 2026-12-15
**Status**: Accepted

## Summary

This decision makes the six existing workflow examples run as GitHub Actions workflows and gives their test commands a small project to verify. The repository will start on a local `main` branch, with a separate commit for each focused correction. No production deployment service will be configured.

## Context

The project contains six YAML workflow files, but they are at the repository root, where GitHub Actions will not discover them. Several files also have invalid job structure, action references, runner labels, or branch conditions. Their test commands expect a pnpm project and Vitest, but no package manifest, lockfile, or test exists.

The user wants the existing workflows fixed, moved into GitHub's workflow directory, and committed individually on `main`. The requested deployment jobs currently print a message and have no provider or credentials configured.

## Requirements

**User stories**:
- As a maintainer, I want GitHub to discover and run the workflow examples so that their checks are usable in this repository.
- As a maintainer, I want each focused correction committed separately on `main` so that the project history is easy to review.

**Acceptance criteria**:
- **AC-1**: The repository is initialized with `main` as its current branch, and the final project files are committed.
- **AC-2**: All six workflow files are located under `.github/workflows/` and pass a GitHub Actions workflow syntax check.
- **AC-3**: Each workflow keeps its existing trigger scope and purpose, with valid action identifiers and inputs, `ubuntu-latest` runners, valid job structure, and correct branch references.
- **AC-4**: The pnpm install and Vitest commands have the required manifest, lockfile, and a small compatibility test; the test passes on Node.js 20 and 22.
- **AC-5**: Deployment remains a placeholder, runs only after successful tests on a push to `main`, and requires no production credentials.
- **AC-6**: Focused corrections are committed separately on local `main`; no remote push is required or possible without a configured remote.

## Options considered

### Option 1: Repair the existing workflows in place

Move and repair the six workflow examples, keeping their individual roles and current test and deployment intent.

**Pros**:
- Preserves the project's existing examples and names.
- Keeps the work narrow and reviewable.

**Cons**:
- The examples remain six overlapping workflows.
- Each workflow needs its own setup and validation.

### Option 2: Replace them with one consolidated workflow

Combine the CI, cache, matrix, conditions, pipeline, and deploy examples into one workflow.

**Pros**:
- Avoids repeated setup and test jobs.
- Reduces the number of workflow files to maintain.

**Cons**:
- Removes the distinct examples the project currently contains.
- Changes the requested scope and makes individual workflow lessons harder to see.

## Decision

**Chosen option**: Option 1: Repair the existing workflows in place.

Move all six workflows into `.github/workflows/`, correct their individual issues, add the smallest pnpm and Vitest scaffold needed for the existing test commands, and commit focused corrections separately on local `main`. Use the existing Git identity without changing global configuration; if no identity is set, stop and ask before committing. Keep deployment as an echo placeholder and do not push.

## Rationale

The project consists of separate workflow examples, so preserving each file is more faithful than consolidating them. Moving them to GitHub's recognized directory and adding a minimal test scaffold makes their existing commands executable without inventing an application or production deployment.

## Feature design

**Data model sketch**: Not applicable. This project has no application data.

**State transitions**: The pipeline's build step completes before tests, and deployment runs only after tests pass on a push to `main`.

**API surface**: Not applicable. These are repository workflows, not an application API.

**Value sourcing**:

| Action | Value produced or displayed | Source |
|---|---|---|
| `ci.yml` | CI result | Push and pull request to `main`, Node.js 22, Vitest test |
| `ci-caching.yml` | CI result | Push and pull request to any branch, Node.js 22, lockfile cache, Vitest test |
| `conditions.yml` | Conditional step output | Push or pull request event, `refs/heads/main` |
| `deploy.yml` | Test and placeholder deployment result | Push and pull request to `main`; deploy requires its local test job, push event, and `refs/heads/main` |
| `matrix.yml` | Test result for each runtime | Push and pull request to `main`, Node.js matrix `[20, 22]` |
| `pipeline.yml` | Build, test, and placeholder deployment result | Push to `main`; deploy requires its local test job and `refs/heads/main` |
| pnpm and Vitest setup | Dependency install and test result | `pnpm@10.34.10`, `vitest@4.1.12`, committed `pnpm-lock.yaml`, and `pnpm exec vitest run` |

**Key invariants**:
- Workflow files remain separate and keep their current purpose.
- Workflow actions use `actions/checkout@v4`, `actions/setup-node@v4`, and `pnpm/action-setup@v4`.
- All pnpm workflows select pnpm `10.34.10`; Vitest is pinned to `4.1.12`, which supports both Node.js 20 and 22.
- Only `matrix.yml` uses the Node.js 20 and 22 matrix.
- Set up pnpm before configuring pnpm caching, and key the cache from `pnpm-lock.yaml`.
- The six workflows keep these triggers: `ci.yml`, `deploy.yml`, and `matrix.yml` run on pushes and pull requests to `main`; `ci-caching.yml` and `conditions.yml` run on pushes and pull requests; `pipeline.yml` runs on pushes to `main`.
- Test failures prevent dependent deployment jobs from running.
- No workflow performs a real deployment or requires deployment secrets.
- Workflow permissions are limited to repository contents read access where required.
- Do not change global Git identity settings or push to a remote.

**Security model**: Workflows run in GitHub Actions. Grant only `contents: read` to workflows that check out the repository. No production credentials are introduced.

**Configuration required**: None outside the committed package manifest and lockfile.

**Critical test scenarios**:
- Install dependencies and run the compatibility test on Node.js 20 and 22, verifies **AC-4**.
- Parse every workflow with `actionlint`, verifies **AC-2** and **AC-3**.
- Confirm deploy is gated by successful tests and a push to `main`, verifies **AC-5**.

## Build plan

1. Initialize Git on `main`, confirm an existing Git identity is available, and commit the existing files plus this approved spec as the baseline, satisfies **AC-1**.
2. Move all six workflows into `.github/workflows/` as one focused correction, satisfies **AC-2**.
3. Correct workflow structure, action identifiers and inputs, runner labels, and branch conditions in separate focused commits, satisfies **AC-2** and **AC-3**.
4. Add the pnpm manifest with pnpm `10.34.10` and Vitest `4.1.12`, generate the lockfile, and add one Node.js compatibility test, satisfies **AC-4**.
5. Verify every workflow with `actionlint`, run the test on Node.js 20 and 22, and confirm the final commit history on local `main`, satisfies **AC-1**, **AC-2**, **AC-4**, **AC-5**, and **AC-6**.

## Consequences

**Positive**:
- GitHub can discover the workflows.
- CI has a lockfile and test instead of failing because the project scaffold is absent.
- Each correction is independently reviewable.

**Negative / tradeoffs**:
- Six workflows repeat setup and test work, which uses more Actions minutes than a consolidated workflow.
- The compatibility test checks the runtime floor, not application behavior.
- The initial baseline commit records the original workflows before the repair commits.

**Neutral**:
- The deploy job remains an example only until a deployment provider and credentials are explicitly chosen.
- A remote is not configured, so commits will exist only in this local checkout.

## Follow-up

- [ ] Add a Git remote and push `main` if the project should be published to a hosted repository.
