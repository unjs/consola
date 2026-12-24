import { describe, expect, it } from "vitest";
import { BasicReporter } from "../src/reporters/basic";

describe("error stack formatting", () => {
  it("keeps stack frames when the message gains lines after capture", () => {
    function thrower() {
      const error = new Error("failed");
      void error.stack;
      error.message += "\nrequest context";
      return error;
    }

    const reporter = new BasicReporter();
    const output = reporter.formatError(thrower(), {});
    expect(output).toContain("request context");
    expect(output).toContain("at thrower");
  });
});
