import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Validates that every Dn rule in docs/decisions.md is unique and references resolve. */
function checkDecisionNumbers(markdown: string): void {
  const lines = markdown.split(/\r?\n/);
  const definitions = new Map<string, number[]>();

  for (const [index, line] of lines.entries()) {
    const match = line.match(/^- \*\*((?:D\d+(?:,\s*)?)+)\./);
    if (!match?.[1]) continue;
    for (const id of match[1].match(/D\d+/g) ?? []) {
      const existing = definitions.get(id) ?? [];
      existing.push(index + 1);
      definitions.set(id, existing);
    }
  }

  for (const [id, lineNumbers] of definitions) {
    if (lineNumbers.length > 1) {
      throw new Error(
        `Duplicate decision number ${id} in docs/decisions.md (lines ${lineNumbers.join(", ")}).`,
      );
    }
  }

  for (const [index, line] of lines.entries()) {
    for (const match of line.matchAll(/\b(D\d+)\b/g)) {
      const id = match[1];
      if (id && !definitions.has(id)) {
        throw new Error(
          `Unresolved decision reference ${id} in docs/decisions.md (line ${index + 1}).`,
        );
      }
    }
  }
}

describe("docs/decisions.md", () => {
  it("defines each Dn number once and resolves every Dn reference", () => {
    const decisions = readFileSync("docs/decisions.md", "utf8");
    expect(() => checkDecisionNumbers(decisions)).not.toThrow();
  });

  it("reports duplicate Dn numbers with line numbers", () => {
    const duplicate = ["- **D51. First.**", "- **D51. Second.**"].join("\n");
    expect(() => checkDecisionNumbers(duplicate)).toThrow(
      "Duplicate decision number D51 in docs/decisions.md (lines 1, 2).",
    );
  });

  it("reports unresolved Dn references with the line number", () => {
    const unresolved = ["- **D1. Rule.**", "See D99."].join("\n");
    expect(() => checkDecisionNumbers(unresolved)).toThrow(
      "Unresolved decision reference D99 in docs/decisions.md (line 2).",
    );
  });
});
