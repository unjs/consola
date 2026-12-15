import { describe, test, expect, vi } from "vitest";
import { LogTypes, type LogType } from "../src/constants";
import { FancyReporter } from "../src/reporters/fancy";
import type { FormatOptions, LogObject } from "../src/types";

// Color support is decided when src/utils/color.ts loads, so force it before the imports run
vi.hoisted(() => {
  delete process.env.NO_COLOR;
  process.env.FORCE_COLOR = "1";
});

const CODES = { red: 31, green: 32, yellow: 33, magenta: 35, cyan: 36 };

function paint(color: keyof typeof CODES, text: string) {
  return `\u001B[${CODES[color]}m${text}\u001B[39m`;
}

function format(
  type: LogType,
  args: unknown[],
  colorizeMessage?: FormatOptions["colorizeMessage"],
) {
  const logObj = {
    type,
    level: LogTypes[type].level,
    tag: "",
    args,
    date: new Date(0),
  } as LogObject;
  return new FancyReporter().formatLogObj(logObj, {
    columns: 0,
    date: false,
    colorizeMessage,
  });
}

function createError() {
  const cause = new Error("inner");
  cause.stack = "Error: inner\n    at bar (/app/bar.js:3:4)";
  const error = new Error("outer") as Error & { cause?: unknown };
  error.stack = "Error: outer\n    at foo (/app/foo.js:1:2)";
  error.cause = cause;
  return error;
}

describe("FancyReporter colorizeMessage", () => {
  test.each([
    ["info", "cyan"],
    ["success", "green"],
    ["ready", "green"],
    ["start", "magenta"],
    ["fail", "red"],
    ["fatal", "red"],
    ["error", "red"],
    ["warn", "yellow"],
  ] as const)("true colors %s messages %s", (type, color) => {
    expect(format(type, ["hello"], true)).toContain(paint(color, "hello"));
  });

  test("an array colors the listed types", () => {
    const types: LogType[] = ["info", "warn"];
    expect(format("info", ["hello"], types)).toContain(paint("cyan", "hello"));
    expect(format("warn", ["hello"], types)).toContain(
      paint("yellow", "hello"),
    );
  });

  test("an array leaves the other types unchanged", () => {
    expect(format("success", ["hello"], ["info"])).toBe(
      format("success", ["hello"]),
    );
  });

  test.each([undefined, false])("%s leaves the message uncolored", (value) => {
    const line = format("info", ["hello"], value);
    expect(line.endsWith(" hello")).toBe(true);
  });

  test.each(["log", "debug"] as const)(
    "%s has no color of its own and is never colored",
    (type) => {
      const plain = format(type, ["hello"]);
      expect(format(type, ["hello"], true)).toBe(plain);
      expect(format(type, ["hello"], [type])).toBe(plain);
    },
  );

  test("colors every line of a multi-line message", () => {
    const lines = format("info", ["one\ntwo\nthree"], true).split("\n");
    expect(lines[0]).toContain(paint("cyan", "one"));
    expect(lines.slice(1)).toEqual([
      paint("cyan", "two"),
      paint("cyan", "three"),
    ]);
  });

  test("colors error messages but not their stack frames", () => {
    const plain = format("error", [createError()]).split("\n");
    const colored = format("error", [createError()], true).split("\n");
    const frames = (lines: string[]) =>
      lines.filter((line) => /(foo|bar)\.js/.test(line));

    expect(colored.join("\n")).toContain(paint("red", "outer"));
    expect(colored).toContain(paint("red", "  [cause]: inner"));
    expect(frames(plain)).toHaveLength(2);
    expect(frames(colored)).toEqual(frames(plain));
  });

  test("resumes the type color after a backtick highlight", () => {
    expect(format("success", ["run `build` now"], true)).toContain(
      "\u001B[32mrun \u001B[36mbuild\u001B[32m now\u001B[39m",
    );
  });

  test("does not affect boxes", () => {
    const plain = format("box", ["hello"]);
    expect(format("box", ["hello"], true)).toBe(plain);
    expect(format("box", ["hello"], ["box"])).toBe(plain);
  });
});
