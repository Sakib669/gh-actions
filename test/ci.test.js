import { expect, test } from "vitest";

test("the project supports Node.js 20 and newer", () => {
  const majorVersion = Number(process.versions.node.split(".")[0]);

  expect(majorVersion).toBeGreaterThanOrEqual(20);
});
