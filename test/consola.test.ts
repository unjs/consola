import { describe, test, expect } from "vitest";
import { ConsolaReporter, LogLevels, LogObject, createConsola } from "../src";
import { BasicReporter } from "../src/reporters/basic";
import { FancyReporter } from "../src/reporters/fancy";
import { parseStack } from "../src/utils/error";

describe("consola", () => {
  test("can set level", () => {
    const consola = createConsola();
    expect(consola.level).toBe(1);

    for (let i = 0; i <= 5; i++) {
      consola.level = i;
      expect(consola.level).toBe(i);
    }
  });

  test("silent log level does't print logs", async () => {
    const logs: LogObject[] = [];
    const TestReporter: ConsolaReporter = {
      log(logObj) {
        logs.push(logObj);
      },
    };

    const consola = createConsola({
      throttle: 100,
      level: LogLevels.silent,
      reporters: [TestReporter],
    });

    for (let i = 0; i < 10; i++) {
      consola.log("SPAM");
    }

    await wait(200);
    expect(logs.length).toBe(0);
  });

  test("can see spams without ending log", async () => {
    const logs: LogObject[] = [];
    const TestReporter: ConsolaReporter = {
      log(logObj) {
        logs.push(logObj);
      },
    };

    const consola = createConsola({
      throttle: 100,
      level: LogLevels.info,
      reporters: [TestReporter],
    });
    for (let i = 0; i < 10; i++) {
      consola.log("SPAM");
    }
    await wait(300);
    expect(logs.length).toBe(7);
    // 6 + Last one indicating it repeated 4

    expect(logs.at(-1)!.args).toEqual(["SPAM", "(repeated 4 times)"]);
  });

  test("preserves captured stack frames when error message is enriched with extra lines", () => {
    const basic = new BasicReporter();
    const fancy = new FancyReporter();

    const error = new Error("failed");
    const stackBefore = error.stack || "";
    const framesBefore = parseStack(stackBefore, error.message);

    error.message += "\nrequest context\nendpoint: /v1/users";

    expect(parseStack(stackBefore, error.message)).toEqual(framesBefore);
    expect(basic.formatError(error, {})).toContain(framesBefore[0]);
    expect(
      fancy
        .formatError(error, {})
        .split("\n")
        .filter((line) => line.includes("at ")).length,
    ).toBe(framesBefore.filter((l) => l.startsWith("at ")).length);
  });

  test("strips all multiline error header lines including fake frame prefixes in original message", () => {
    const fakeFrameErr = new Error("first line\n    at detail");
    const parsed = parseStack(fakeFrameErr.stack || "", fakeFrameErr.message);
    expect(parsed[0]).not.toBe("at detail");
    expect(parsed.some((line) => line.startsWith("at "))).toBe(true);
  });
});

function wait(delay) {
  return new Promise((resolve) => {
    setTimeout(resolve, delay);
  });
}
