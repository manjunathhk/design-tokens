# AGENTS.md: contract for any coding agent in this repository

This repository publishes @manjunathhk/design-tokens: design tokens and a small
base stylesheet shared by all of Manjunath's websites. CI enforces this
contract. A change that breaks it does not merge.

## Scope is fixed
- Tokens, base.css, fonts.css, controls.js (D54), tests, specimen page,
  dev-only playground (docs/playground.html, never shipped), docs. Nothing else.
- Never add UI components, utility-class frameworks, CSS-in-JS or palette
  switchers to the published package, and no runtime JavaScript other than
  controls.js (D54). Its light/dark/system theme switch is not a palette
  switcher. If a request needs one, stop and say so. The specimen page may
  show token-in-use examples with copy-paste snippets under the limits of
  D53; they are never shipped.

## Tokens
- Source of truth is tokens/**/*.json in DTCG format ($value, $type,
  $description). Never hand-edit dist/.
- Two tiers: primitive (raw values, never emitted to CSS) and semantic
  (emitted, references resolved). Consumers only ever see semantic tokens.
- Every emitted CSS custom property starts with --mk- and is kebab-case.
- Never invent colour values. Colours come from the palette recorded in
  docs/decisions.md (D47) or from an approved PR description. Every colour change must keep the contrast tests passing.
- Every semantic colour has both a light and a dark value.

## Compatibility
- Removing or renaming an emitted token is a breaking change and requires a
  MAJOR version bump. The API-diff test enforces this.
- Adding a token or changing a value is MINOR. Build or doc fixes are PATCH.
- Font url() paths are relative to the CSS file that declares them.

## Code
- TypeScript for build scripts and tests, strict mode, no unused symbols.
- Prettier formatting; ESLint and stylelint clean.
- No speculative abstractions, no configuration options nobody asked for.
- Precise error messages: name the token, the mode and the failing value.

## CI is the reviewer
Every PR must pass: build, contrast contract, naming contract, snapshot,
API diff, Playwright consumption smoke test, lint and format.

## Releases and the CDN
- Only a human pushes release tags. Agents never run npm publish, never
  upload to or delete from R2, never create tags, and never edit the
  publishing steps of release.yml, promote.yml or
  .github/actions/promote-alias without being asked.
- Pinned CDN versions (/vX.Y.Z/) are immutable: nothing may overwrite or
  delete them. Only the alias prefix (/vMAJOR/) is ever rewritten, and only by
  release.yml or promote.yml.
- Agents never ask for, handle, print or commit Cloudflare or npm credentials.
  Account setup is done by a human from docs/cdn.md.
- Every file uploaded to R2 carries an explicit Content-Type and
  Cache-Control header.

## Workflow
- Read docs/decisions.md before starting. It holds the rules in force behind
  this contract. A PR that changes or adds a rule edits it there in the same
  PR.
- GitHub Flow: short-lived branches off main, merged into main by PR. One
  GitHub issue per unit of work; its PR closes it.
- A release is a tag on a main commit, pushed by a human (see Releases).
- To implement an issue, follow docs/workflow/implement-issue.md.
- For the release checklist, see docs/workflow/release.md.

## When unsure
Stop and ask. Say what is ambiguous and propose an option. Do not guess.