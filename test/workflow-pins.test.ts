import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const PINNED_USES_RE = /^uses:\s*([^@\s]+)@([0-9a-f]{40})\s+#\s*(v\d+\.\d+\.\d+)\s*$/;
const ANY_USES_RE = /^\s*(?:-\s*)?uses:\s*(.+)$/;
const PIPE_TO_SHELL_RE = /(?:curl|wget)[^\n|]*\|\s*(?:ba)?sh\b|bash\s+<\(\s*(?:curl|wget)\b/;

/** Recursively collects YAML files under .github/workflows and .github/actions. */
function collectWorkflowFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectWorkflowFiles(fullPath));
    } else if (entry.endsWith(".yml") || entry.endsWith(".yaml")) {
      results.push(fullPath);
    }
  }
  return results;
}

/** Validates SHA pinning, tag comments, and download safety in one workflow YAML file. */
export function checkWorkflowPins(content: string, filePath: string): void {
  const lines = content.split(/\r?\n/);

  for (const [index, line] of lines.entries()) {
    const trimmed = line.trim();
    if (trimmed.startsWith("#")) continue;

    const usesMatch = line.match(ANY_USES_RE);
    if (usesMatch?.[1]) {
      const target = usesMatch[1].trim();
      if (!target.startsWith("./")) {
        const normalized = `uses: ${target}`;
        if (!PINNED_USES_RE.test(normalized)) {
          throw new Error(
            `${filePath}:${index + 1} uses unpinned or untagged action "${target}"; pin to a 40-hex commit SHA with "# vX.Y.Z".`,
          );
        }
      }
    }

    if (PIPE_TO_SHELL_RE.test(line)) {
      throw new Error(
        `${filePath}:${index + 1} pipes a remote download to a shell; download a pinned release archive and verify its SHA-256 instead.`,
      );
    }
  }
}

describe("workflow supply-chain pins (D59)", () => {
  const workflowFiles = collectWorkflowFiles(join(repoRoot, ".github", "workflows"));
  const actionFiles = collectWorkflowFiles(join(repoRoot, ".github", "actions"));

  it("pins every external action in workflows and composite actions by full commit SHA with a tag comment", () => {
    for (const file of [...workflowFiles, ...actionFiles]) {
      const rel = relative(repoRoot, file).replaceAll("\\", "/");
      const content = readFileSync(file, "utf8");
      expect(() => checkWorkflowPins(content, rel)).not.toThrow();
    }
  });

  it("documents the pin-update cadence in every workflow file", () => {
    for (const file of workflowFiles) {
      const rel = relative(repoRoot, file).replaceAll("\\", "/");
      const content = readFileSync(file, "utf8");
      expect(content, `${rel} must document the quarterly pin-update cadence`).toMatch(
        /quarterly/i,
      );
    }
  });

  it("installs actionlint from a pinned release tarball verified by sha256sum", () => {
    const ci = readFileSync(join(repoRoot, ".github", "workflows", "ci.yml"), "utf8");
    expect(ci).toMatch(
      /https:\/\/github\.com\/rhysd\/actionlint\/releases\/download\/v\d+\.\d+\.\d+\/actionlint_/,
    );
    expect(ci).toMatch(/[0-9a-f]{64}\s+\/tmp\/actionlint\.tar\.gz/);
    expect(ci).toContain("sha256sum -c -");
  });

  it("rejects major-tag pins with file, line, and target", () => {
    expect(() => checkWorkflowPins("      - uses: actions/checkout@v7\n", "ci.yml")).toThrow(
      'ci.yml:1 uses unpinned or untagged action "actions/checkout@v7"; pin to a 40-hex commit SHA with "# vX.Y.Z".',
    );
  });

  it("rejects remote curl pipes to shell with file and line", () => {
    expect(() =>
      checkWorkflowPins("          bash <(curl https://example.com/install.sh)\n", "ci.yml"),
    ).toThrow(
      "ci.yml:1 pipes a remote download to a shell; download a pinned release archive and verify its SHA-256 instead.",
    );
  });
});
