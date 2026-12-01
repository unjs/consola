import { sep } from "node:path";

const STACK_FRAME_RE = /^\s*at\s+/;

/**
 * Parses a stack trace string and normalises its paths by removing the current working directory and the "file://" protocol.
 * @param {string} stack - The stack trace string.
 * @returns {string[]} An array of stack trace lines with normalised paths.
 */
export function parseStack(stack: string, message: string) {
  const cwd = process.cwd() + sep;
  const rawLines = stack.split("\n");
  const messageLines = message.split("\n");

  let headerLines = 0;
  if (rawLines.length > 0 && !STACK_FRAME_RE.test(rawLines[0] ?? "")) {
    headerLines = 1;
    while (
      headerLines < messageLines.length &&
      headerLines < rawLines.length &&
      (rawLines[headerLines] === messageLines[headerLines] ||
        !STACK_FRAME_RE.test(rawLines[headerLines] ?? ""))
    ) {
      headerLines++;
    }
  }

  const lines = rawLines
    .slice(headerLines)
    .map((l) => l.trim().replace("file://", "").replace(cwd, ""));

  return lines;
}
