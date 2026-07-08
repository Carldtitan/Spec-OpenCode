# Spec OpenCode

Spec OpenCode is a fork/workspace for adding a Kiro-style spec workflow to
OpenCode, the open source AI coding agent. The goal is to make planning a
first-class part of the desktop coding experience: turn an idea into reviewed
requirements, a technical design, a backlog, and then implementation tickets.

## What this project is solving

AI coding tools often jump directly from a prompt to code. This project explores
a more controlled workflow inside the OpenCode desktop app:

1. Start a spec from a prompt or an existing PRD.
2. Review and edit generated requirements.
3. Generate and accept a design from those requirements.
4. Generate a backlog of concrete tickets.
5. Run implementation from a selected ticket with the accepted spec as context.

The intended output is not just chat history. Specs should be saved as normal
project files under `.opencode/specs/<spec-slug>/`, including `requirements.md`
or `PRD.md`, `Design.md`, `Backlog.md`, and `spec.json`.

## Repository layout

- `src/opencode/` - The OpenCode source tree and the main implementation area.
- `src/opencode/SPEC_MODE_IMPLEMENTATION_PROMPT.md` - Product and technical
  direction for the spec-mode workflow.
- `src/opencode/CONTEXT.md` - Notes on OpenCode session/runtime terminology and
  architecture.
- `docs/` - Human-facing or generated documentation for this workspace.
- `ideas/` - Early notes and work-in-progress ideation.
- `sessions/` - LLM prompts and session history.
- `artifacts/` - Non-code artifacts such as documents, pages, or media.

## OpenCode package map

The forked application is a Bun monorepo. Important packages include:

- `packages/desktop` - Electron desktop shell.
- `packages/app` - Shared SolidJS app UI used by the desktop app.
- `packages/opencode` - CLI/runtime entry points and core app orchestration.
- `packages/server` - HTTP handlers and server integration.
- `packages/protocol` - API group definitions and shared protocol contracts.
- `packages/sdk/js` and `packages/client` - Generated/public client surfaces.
- `packages/tui` - Terminal UI.
- `packages/web` - Documentation and web app.

## Getting started

From the OpenCode source directory:

```bash
cd src/opencode
bun install
```

Common development commands:

```bash
bun run dev          # Run the OpenCode CLI/runtime in development
bun run dev:desktop  # Run the Electron desktop app
bun run dev:web      # Run the web app
bun run typecheck    # Run monorepo type checks
```

The root OpenCode `test` script intentionally exits with an error. Run targeted
package tests instead when working on a specific package.

## Current focus

The primary project direction is documented in
`src/opencode/SPEC_MODE_IMPLEMENTATION_PROMPT.md`. The next useful milestone is
a visible Spec Mode in the desktop app that can create, edit, accept, and use
real markdown spec documents before coding begins.

## License

This workspace keeps the original template license at the repository root. The
forked OpenCode source under `src/opencode/` includes its own MIT license.
